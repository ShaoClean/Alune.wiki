// Disposable synthetic settings only. Compare user-visible values, not generated
// IDs, opaque revision tokens, timestamps or storage-backend descriptions.
const fs = require("node:fs"),
  p = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { randomUUID, createHash } = require("node:crypto"),
  { pathToFileURL } = require("node:url"),
  { execFileSync } = require("node:child_process");
const [frozen, report] = process.argv.slice(2),
  cwd = process.cwd(),
  temp = fs.realpathSync.native(
    fs.mkdtempSync(p.join(os.tmpdir(), "alune-settings-p0-")),
  );
let old, child, client, trace;
const rows = [],
  first = new Map(),
  observed = new Map(),
  synthetic = randomUUID();
const hash = (v) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
const get = (v, keys) => Object.fromEntries(keys.map((k) => [k, v[k] ?? null]));
(async () => {
  process.env.ALUNE_DATA_DIR = p.join(temp, "legacy");
  const token = randomUUID();
  old = await require(p.join(frozen, "apps/server/dist/bootstrap")).startServer(
    { port: 0, host: "127.0.0.1", token, webRoot: temp },
  );
  const origin =
    "http://127.0.0.1:" + old.getHttpServer().address().port + "/api";
  const request = async (method, route, body) => {
    const response = await fetch(origin + route, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const raw = await response.text();
    if (!response.ok)
      throw Error(method + " " + route + " HTTP " + response.status);
    return raw ? JSON.parse(raw) : null;
  };
  // Use production workspace roles and IPC framing. Inject only the isolated
  // file secret backend, so this fixture never opens a user's system keychain.
  const { launchUiAgent, AgentClient, frameTransport } = require(
    p.join(cwd, "packages/agent-client/dist/node"),
  );
  const agent = p.join(cwd, "packages/agent/dist"),
    entry = p.join(temp, "test-ui.cjs");
  fs.writeFileSync(
    entry,
    `(async()=>{const dir=process.argv.at(-1);const id=await require(${JSON.stringify(p.join(agent, "adapters/identity"))}).loadIdentity(dir);
 const kernel=await require(${JSON.stringify(p.join(agent, "bootstrap/state-kernel"))}).openStateKernel(dir,id,undefined,{backend:'file'});
 await require(${JSON.stringify(p.join(agent, "bootstrap/ui"))}).serveUi(kernel,id,${JSON.stringify(require(p.join(cwd, "package.json")).version)});})().catch(e=>{console.error(e);process.exitCode=1})`,
  );
  child = await launchUiAgent(process.execPath, entry, p.join(temp, "new"));
  client = new AgentClient(frameTransport(await child.open("workspace")));
  await client.initialize();
  const { installWorkspaceAgent } = await import(
    pathToFileURL(p.join(cwd, "apps/web/src/api/agent-workspace.ts"))
  );
  await installWorkspaceAgent(client);
  const { connectionApi: c, accessTokenApi: t } = await import(
    pathToFileURL(p.join(cwd, "apps/web/src/api/index.ts"))
  );
  const { proxyApi: n } = await import(
      pathToFileURL(p.join(cwd, "apps/web/src/api/proxy.ts"))
    ),
    { aiApi: a } = await import(
      pathToFileURL(p.join(cwd, "apps/web/src/api/ai.ts"))
    ),
    { loggingApi: logs } = await import(
      pathToFileURL(p.join(cwd, "apps/web/src/api/logging.ts"))
    );
  trace = await require("./frozen-method-trace.cjs")(
    frozen,
    process.env.ALUNE_P0_LEDGER,
  );
  for (const side of ["legacy", "candidate"]) {
    const legacy = side === "legacy";
    const take = async (
      label,
      method,
      route,
      body,
      agent,
      project,
      canonical = route,
    ) => {
      if (legacy) await trace.begin();
      const value = legacy ? await request(method, route, body) : await agent();
      if (legacy) observed.set(label, await trace.finish());
      const projection = await project(value);
      assert.ok(
        !JSON.stringify(value ?? null).includes(synthetic),
        "secret returned: " + label,
      );
      if (legacy) first.set(label, projection);
      else {
        const ok = require("node:util").isDeepStrictEqual(
          first.get(label),
          projection,
        );
        rows.push({
          scenario: label,
          route: method + " " + canonical,
          result: ok ? "equal" : "not-equal",
          projection: ok ? projection : undefined,
          ...(!ok ? { old: first.get(label), candidate: projection } : {}),
          observedFrozenMethods: observed.get(label),
        });
      }
      return value;
    };
    const name = "temporary label",
      conn = {
        name,
        host: "127.0.0.1",
        port: 23452,
        username: "parity",
        authType: "sshAgent",
      },
      cp = (v) => get(v, ["name", "host", "port", "username", "authType"]),
      view = (v) => ({
        ...cp(v),
        hasAuth: v.hasAuth ?? null,
        status: v.status ?? null,
      });
    const host = await take(
      "create isolated host profile",
      "POST",
      "/connections",
      conn,
      () => c.create(conn),
      cp,
    );
    await take(
      "list host with auth presence and status",
      "GET",
      "/connections",
      undefined,
      () => c.list(),
      (v) => v.map(view),
    );
    await take(
      "get host with auth presence and status",
      "GET",
      "/connections/" + host.id,
      undefined,
      () => c.get(host.id),
      view,
      "/connections/:id",
    );
    // Seed a second profile directly. The frozen POST echoed submitted input;
    // only the new facade must avoid echoing it. Neither list/get may reveal it.
    const protectedInput = {
      ...conn,
      name: "second fixture profile",
      authType: "password",
      password: synthetic,
    };
    const protectedHost = legacy
      ? await request("POST", "/connections", protectedInput)
      : await c.create(protectedInput);
    if (!legacy) assert(!JSON.stringify(protectedHost).includes(synthetic));
    await take(
      "stored password appears as presence only",
      "GET",
      "/connections/" + protectedHost.id,
      undefined,
      () => c.get(protectedHost.id),
      (v) => {
        assert.equal(v.hasAuth, true);
        return view(v);
      },
      "/connections/:id",
    );
    if (legacy) await request("DELETE", "/connections/" + protectedHost.id);
    else await c.delete(protectedHost.id);
    const proxyView = (v) =>
      get(v, [
        "enabled",
        "protocol",
        "host",
        "port",
        "authEnabled",
        "hasCredentials",
      ]);
    const proxy = await take(
      "read proxy settings",
      "GET",
      "/network-proxy",
      undefined,
      () => n.settings(),
      proxyView,
    );
    const proxyInput = {
      ...proxyView(proxy),
      revision: proxy.revision,
      enabled: true,
      host: "127.0.0.1",
      port: 19361,
      protocol: "http",
      authEnabled: false,
      credentials: { action: "keep" },
    };
    delete proxyInput.hasCredentials;
    await take(
      "save local proxy address",
      "PUT",
      "/network-proxy",
      proxyInput,
      () => n.save(proxyInput),
      (v) => {
        assert.equal(v.port, 19361);
        return proxyView(v);
      },
    );
    await take(
      "offline proxy route summary",
      "GET",
      "/network-proxy/connections",
      undefined,
      () => n.connections(),
      (v) =>
        v.map((x) =>
          get(x, [
            "name",
            "connected",
            "connecting",
            "pendingReconnect",
            "activeTasks",
            "forwarding",
          ]),
        ),
    );
    const tokenView = (v) =>
      v.tokens.map((x) => get(x, ["name", "scope", "associations"]));
    let tokens = await take(
      "empty names and associations",
      "GET",
      "/access-tokens",
      undefined,
      () => t.list(),
      tokenView,
    );
    let input = {
      name: "read tests",
      value: synthetic,
      revision: tokens.revision,
    };
    tokens = await take(
      "save named token without leaking it",
      "POST",
      "/access-tokens",
      input,
      () => t.save(null, input),
      tokenView,
    );
    const tid = tokens.tokens[0].id;
    input = { name: "renamed token", revision: tokens.revision };
    tokens = await take(
      "rename named token without changing secret",
      "PUT",
      "/access-tokens/" + tid,
      input,
      () => t.save(tid, input),
      tokenView,
      "/access-tokens/:id",
    );
    await take(
      "delete named token",
      "DELETE",
      "/access-tokens/" + tid,
      { revision: tokens.revision },
      () => t.delete(tid, tokens.revision),
      tokenView,
      "/access-tokens/:id",
    );
    const prefs = (v) =>
      get(v, ["level", "retentionDays", "maxTotalMB", "customDirectory"]);
    const logging = await take(
      "read default logging preferences",
      "GET",
      "/logs/settings",
      undefined,
      () => logs.settings(),
      prefs,
    );
    const logInput = {
      ...prefs(logging),
      level: "DEBUG",
      retentionDays: 9,
      maxTotalMB: 24,
    };
    await take(
      "save log limits",
      "PUT",
      "/logs/settings",
      logInput,
      () => logs.save(logInput),
      (v) => {
        assert.equal(v.retentionDays, 9);
        return prefs(v);
      },
    );
    const event = { level: "WARN", message: "P0 synthetic diagnostic" };
    await take(
      "report renderer diagnostic",
      "POST",
      "/logs/client",
      event,
      () => logs.report(event.level, event.message),
      () => true,
    );
    await take(
      "read actual diagnostic from history",
      "GET",
      "/logs/recent?limit=100",
      undefined,
      () => logs.recent(100),
      (v) => {
        const hit = v.find((e) => e.message === event.message);
        assert.ok(hit);
        return get(hit, ["level", "message", "source"]);
      },
      "/logs/recent",
    );
    const ai = await take(
      "read AI commit defaults",
      "GET",
      "/ai/settings",
      undefined,
      () => a.settings(),
      (v) => v.commit,
    );
    const provider = {
      name: "local fixture",
      enabled: true,
      protocol: "openai",
      baseUrl: "http://127.0.0.1:9/v1",
      models: [{ id: "fake", name: "fixture model", enabled: true }],
      apiKey: synthetic,
    };
    const pub = (x) =>
      get(
        x.providers.find((x) => x.name === provider.name),
        ["name", "enabled", "protocol", "baseUrl", "models", "hasApiKey"],
      );
    let conf = await take(
      "save provider without sending a network request",
      "POST",
      "/ai/providers",
      { provider, revision: ai.revision },
      () => a.saveProvider(undefined, provider, ai.revision),
      pub,
    );
    const pid = conf.providers.find((x) => x.name === provider.name).id;
    delete provider.apiKey;
    provider.models[0].name = "updated fixture";
    conf = await take(
      "update model display name",
      "PUT",
      "/ai/providers/" + pid,
      { provider, revision: conf.revision },
      () => a.saveProvider(pid, provider, conf.revision),
      pub,
      "/ai/providers/:id",
    );
    const commit = {
      providerId: pid,
      modelId: "fake",
      language: "en",
      format: "natural",
      prompt: "fixture prompt",
    };
    await take(
      "select model for commit drafts",
      "PUT",
      "/ai/commit-settings",
      { commit, revision: conf.revision },
      () => a.saveCommit(commit, conf.revision),
      (v) => {
        assert.equal(v.commit.providerId, pid);
        return { ...v.commit, providerId: "<selected provider>" };
      },
    );
    await take(
      "remove offline SSH profile",
      "DELETE",
      "/connections/" + host.id,
      undefined,
      () => c.delete(host.id),
      async () => {
        const all = legacy
          ? await request("GET", "/connections")
          : await c.list();
        assert.equal(all.length, 0);
        return { remaining: all.length };
      },
      "/connections/:id",
    );
  }
  const failed = rows.filter((r) => r.result !== "equal");
  fs.writeFileSync(
    report,
    JSON.stringify(
      {
        baseline: "3c05f640fcc1a04c864e47bfc2880483ad48c984",
        candidate: execFileSync("git", ["rev-parse", "HEAD"], {
          encoding: "utf8",
        }).trim(),
        target: process.platform + "-" + process.arch,
        scope:
          "P0 HTTP and candidate frontend + isolated UI-host Agent with explicitly isolated file-secret storage, no provider network calls; compare observable business fields, not generated IDs/revisions/times",
        rows,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      total: rows.length,
      failed: failed.map((x) => x.scenario),
    }),
  );
  if (failed.length) process.exitCode = 1;
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await trace?.close();
    client?.close();
    await child?.close();
    await old?.close();
    fs.rmSync(temp, { recursive: true, force: true });
  });
