// Compare independently started loopback SSH endpoints over the same real
// filesystem. The frozen server uses its SFTP fixture; candidate uses an
// installed standalone Agent with a pinned test host key. No user SSH profile.
const fs = require("node:fs"),
  p = require("node:path"),
  os = require("node:os"),
  http = require("node:http"),
  assert = require("node:assert/strict");
const { randomUUID, createHash } = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  { pathToFileURL } = require("node:url");
const [frozen, out] = process.argv.slice(2),
  cwd = process.cwd(),
  tmp = fs.realpathSync.native(
    fs.mkdtempSync(p.join(os.tmpdir(), "alune-ssh-parity-")),
  ),
  repo = p.join(tmp, "project"),
  home = p.join(tmp, "home"),
  outside = p.join(tmp, "outside"),
  data = p.join(tmp, "candidate"),
  bundle = process.env.ALUNE_BENCH_PACKAGE || p.join(cwd, "apps/desktop/dist/agent-runtime"),
  manifest = require(p.join(bundle, "manifest.json"));
const git = (...a) =>
  execFileSync("git", ["-C", repo, ...a], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
const token = randomUUID(),
  rows = [],
  boundaries = [],
  previous = new Map(),
  observed = new Map();
let server,
  oldPeer,
  peer,
  proxy,
  host,
  client,
  remote,
  trace,
  hits = 0,
  gitHits = 0;
const bare = p.join(tmp, "dumb.git"),
  endpoint = http.createServer((req, res) => {
    assert.equal(req.headers["proxy-authorization"], undefined);
    if (req.url === "/health" && req.method === "HEAD") {
      hits++;
      res.writeHead(200).end();
      return;
    }
    const pathname = new URL(req.url, "http://localhost").pathname;
    if (["/repo.git/info/refs", "/repo.git/HEAD"].includes(pathname)) {
      gitHits++;
      res.writeHead(200, { "content-type": "text/plain" });
      res.end(
        fs.readFileSync(p.join(bare, pathname.slice("/repo.git/".length))),
      );
      return;
    }
    res.writeHead(404).end();
  });
(async () => {
  const sha = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  assert.equal(manifest.sourceSha, sha);
  assert.equal(manifest.dirty, false);
  Object.assign(process.env, {
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: p.join(tmp, "empty.gitconfig"),
    SSH_AUTH_SOCK: "",
    GIT_TERMINAL_PROMPT: "0",
    ALUNE_DATA_DIR: p.join(tmp, "old"),
  });
  for (const dir of [repo, home, outside]) fs.mkdirSync(dir);
  fs.writeFileSync(p.join(repo, "inside.txt"), "original\n");
  fs.writeFileSync(p.join(outside, "outside.txt"), "outside before\n");
  git("init", "-qb", "main");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "t@invalid");
  git("add", ".");
  git("commit", "-qm", "initial");
  execFileSync("git", ["clone", "-q", "--bare", repo, bare]);
  execFileSync("git", ["--git-dir", bare, "update-server-info"]);
  git("remote", "add", "origin", "http://p9-loop.invalid/repo.git");
  await new Promise((ok) => endpoint.listen(0, "127.0.0.1", ok));
  const { httpProxy, forwardingSSH } = require(
    p.join(cwd, "packages/ssh-client/tests/helpers/proxy-fixture.cjs"),
  );
  proxy = await httpProxy({
    map: (name, port) => ({
      host: "127.0.0.1",
      port: name === "p9-loop.invalid" ? endpoint.address().port : port,
    }),
  });
  oldPeer = await require(
    p.join(frozen, "packages/ssh-client/tests/helpers/ssh-server.cjs"),
  ).startSSHServer();
  server = await require(
    p.join(frozen, "apps/server/dist/bootstrap"),
  ).startServer({ host: "127.0.0.1", port: 0, token, webRoot: tmp });
  const origin = await server.getUrl(),
    req = async (method, route, body) => {
      const res = await fetch(origin + "/api" + route, {
        method,
        headers: {
          Authorization: "Bearer " + token,
          "content-type": "application/json",
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const raw = await res.text();
      if (!res.ok)
        throw Error(
          method + " " + route + " " + res.status + ": " + raw.slice(0, 200),
        );
      return raw ? JSON.parse(raw) : null;
    };
  const fileHost = await req("POST", "/connections", {
    ...oldPeer.options,
    name: "SFTP fixture",
    authType: "password",
  });
  peer = await forwardingSSH({
    cwd: home,
    environment: {
      ...process.env,
      ALUNE_AGENT_DATA_DIR: p.join(tmp, "remote"),
    },
  });
  const oh = await req("POST", "/connections", {
    name: "fixture",
    host: "127.0.0.1",
    port: peer.port,
    username: "fixture",
    authType: "sshAgent",
  });
  const oldRemote = await req("POST", "/repositories", {
    source: "ssh",
    connectionId: oh.id,
    path: repo,
  });
  execFileSync(process.execPath, [
    p.join(cwd, "scripts/agent/ssh-bundle.mjs"),
    bundle,
    data,
  ]);
  const {
    superviseUiAgent,
    AgentClient,
    frameTransport,
    openRemoteAgent,
  } = require(p.join(cwd, "packages/agent-client/dist/node"));
  host = await superviseUiAgent(
    p.join(
      bundle,
      process.platform === "win32" ? "runtime/node.exe" : "runtime/bin/node",
    ),
    p.join(bundle, "node_modules/@alune/agent/bin/alune-agent.cjs"),
    data,
    manifest.version,
  );
  client = new AgentClient(frameTransport(await host.open("workspace")));
  await client.initialize();
  const profile = (
    await client.saveHostProfile(
      null,
      {
        name: "fixture",
        host: "127.0.0.1",
        port: peer.port,
        username: "fixture",
        authType: "sshAgent",
        privateKeyPath: null,
      },
      (await client.listHostProfiles()).revision,
    )
  ).hosts[0];
  remote = await openRemoteAgent(client, {
    hostId: profile.id,
    install: true,
    hostKey: createHash("sha256")
      .update(Buffer.from(peer.publicKey, "base64"))
      .digest("hex"),
  });
  const registered = await remote.registerRepository(repo);
  await remote.listRepositories();
  const alias = await client.request("hosts.bindRepository", {
    resource: registered.resource,
  });
  remote.close();
  remote = null;
  const until = Date.now() + 15000;
  while (
    (await client.request("hosts.catalog", {})).hosts.find(
      (h) => h.hostId === profile.id,
    )?.state === "ready"
  ) {
    if (Date.now() > until) throw Error("setup SSH remained open");
    await new Promise((r) => setTimeout(r, 40));
  }
  const { installWorkspaceAgent } = await import(
    pathToFileURL(p.join(cwd, "apps/web/src/api/agent-workspace.ts"))
  );
  await installWorkspaceAgent(client);
  const { proxyApi: n } = await import(
      pathToFileURL(p.join(cwd, "apps/web/src/api/proxy.ts"))
    ),
    {
      repositoryApi: r,
      fileApi: f,
      connectionApi: c,
    } = await import(pathToFileURL(p.join(cwd, "apps/web/src/api/index.ts")));

  trace = await require("./frozen-method-trace.cjs")(
    frozen,
    process.env.ALUNE_P0_LEDGER,
  );
  for (const old of [true, false]) {
    const id = old ? oh.id : profile.id,
      qs = (file) =>
        "?" + new URLSearchParams({ connectionId: id, path: file }),
      fileQs = (file) =>
        "?" +
        new URLSearchParams({
          connectionId: old ? fileHost.id : id,
          path: file,
        });
    const check = async (scenario, route, operation, bound = false) => {
      if (old) await trace.begin();
      const fact = await operation();
      if (old) {
        observed.set(scenario, await trace.finish());
        previous.set(scenario, fact);
      } else {
        assert.deepEqual(fact, previous.get(scenario));
        (bound ? boundaries : rows).push({
          scenario,
          route,
          result: "equal",
          projection: fact,
          observedFrozenMethods: observed.get(scenario),
        });
      }
    };
    // Open the existing verified candidate route via scan before testing it.
    await check(
      "scan identifies actual repository",
      "GET /repositories/scan",
      async () => {
        const found = old
          ? await req("GET", "/repositories/scan" + qs(repo))
          : await r.scan(id, repo);
        assert(found.includes(repo));
        return { registeredPathFound: true };
      },
    );
    await check(
      "verify live SSH connection",
      "POST /connections/:id/test",
      async () => {
        const v = old
          ? await req("POST", "/connections/" + id + "/test", {})
          : await c.test(id);
        assert.equal(v.success, true);
        return { connected: true };
      },
    );
    // First request used a direct SSH connection. Save a new proxy revision and
    // prove reconnect traverses it by observing the newly opened CONNECT tunnel.
    const current = old
      ? await req("GET", "/network-proxy")
      : await n.settings();
    const settings = {
      revision: current.revision,
      enabled: true,
      protocol: "http",
      host: "127.0.0.1",
      port: proxy.port,
      authEnabled: false,
      credentials: { action: "clear" },
    };
    const saved = old
      ? await req("PUT", "/network-proxy", settings)
      : await n.save(settings);
    await check(
      "reconnect using newly saved proxy route",
      "POST /network-proxy/connections/:id/reconnect",
      async () => {
        const count = proxy.records.length;
        const v = old
          ? await req(
              "POST",
              "/network-proxy/connections/" + id + "/reconnect",
              { revision: saved.revision },
            )
          : await n.reconnect(id, saved.revision);
        const row = v.find((x) => x.id === id);
        assert(row.connected);
        assert.equal(row.pendingReconnect, false);
        assert(proxy.records.length > count);
        return {
          connected: true,
          pendingReconnect: false,
          tunnelObserved: true,
        };
      },
    );
    for (const type of ["http", "ssh", "git"]) {
      await check(
        type + " probe reaches its test endpoint",
        "POST /network-proxy/test",
        async () => {
          const before = [hits, gitHits, proxy.records.length],
            query = {
              kind: type,
              revision: saved.revision,
              url: "http://p9-loop.invalid/health",
              connectionId: id,
              repositoryId: old ? oldRemote.id : alias.id,
            };
          const result = old
            ? await req("POST", "/network-proxy/test", query)
            : await n.test(query, AbortSignal.timeout(30000));
          assert.equal(result.success, true, result.message);
          assert(proxy.records.length > before[2]);
          if (type === "http") assert(hits > before[0]);
          if (type === "git") assert(gitHits > before[1]);
          return { success: true, upstreamObserved: true };
        },
      );
    }
    const file = p.join(repo, "inside.txt");
    fs.writeFileSync(file, "original\n");
    await check(
      "list a registered remote repository",
      "GET /files/list",
      async () => {
        const l = old
          ? await req("GET", "/files/list" + fileQs(repo))
          : await f.list(id, repo);
        assert(
          l.some(
            (x) =>
              (x.name === "inside.txt" || x.longname === "inside.txt") &&
              x.isFile,
          ),
        );
        return { ordinaryFilePresent: true };
      },
      true,
    );
    await check(
      "read bytes in registered remote repository",
      "GET /files/read",
      async () => {
        const v = old
          ? await req("GET", "/files/read" + fileQs(file))
          : await f.read(id, file);
        assert.equal(v.content, "original\n");
        return { content: v.content };
      },
      true,
    );
    await check(
      "write only working bytes in registered remote repository",
      "POST /files/write",
      async () => {
        if (old)
          await req("POST", "/files/write", {
            connectionId: fileHost.id,
            path: file,
            content: "replacement\n",
          });
        else await f.write(id, file, "replacement\n");
        assert.equal(fs.readFileSync(file, "utf8"), "replacement\n");
        assert.equal(git("show", ":inside.txt"), "original");
        return { work: "replacement", index: "original" };
      },
      true,
    );
    const other = p.join(outside, "outside.txt");
    fs.writeFileSync(other, "outside before\n");
    const { fileAccessApi } = await import(pathToFileURL(p.join(cwd, "apps/web/src/api/file-access.ts")));
    let readGrant, writeGrant;
    if (!old) {
      for (const [name, args] of [["list", [outside]], ["read", [other]], ["write", [other, "forbidden"]]])
        await assert.rejects(f[name](id, ...args), /目录授权/);
      assert.equal(fs.readFileSync(other, "utf8"), "outside before\n");
      readGrant = await fileAccessApi.grant(id, outside, "read");
      await assert.rejects(f.write(id, other, "forbidden"), /目录授权/);
      assert.equal(fs.readFileSync(other, "utf8"), "outside before\n");
    }
    await check("list outside repository after explicit read authorization", "GET /files/list", async () => {
      const list = old ? await req("GET", "/files/list" + fileQs(outside)) : await f.list(id, outside);
      assert(list.some(x => (x.name === "outside.txt" || x.longname === "outside.txt") && x.isFile));
      return { ordinaryFilePresent: true };
    });
    await check("read outside repository after explicit read authorization", "GET /files/read", async () => {
      const result = old ? await req("GET", "/files/read" + fileQs(other)) : await f.read(id, other);
      assert.equal(result.content, "outside before\n");
      return { content: result.content };
    });
    if (!old) {
      await fileAccessApi.revoke(id, readGrant);
      await assert.rejects(f.read(id, other), /目录授权/);
      writeGrant = await fileAccessApi.grant(id, outside, "read-write");
      const escaped = p.join(outside, "escape");
      fs.symlinkSync(repo, escaped, process.platform === "win32" ? "junction" : "dir");
      await assert.rejects(f.read(id, p.join(escaped, "inside.txt")), e => e.kind === "permission-denied");
      await assert.rejects(f.write(id, p.join(escaped, "inside.txt"), "forbidden"), e => e.kind === "permission-denied");
      assert.equal(fs.readFileSync(p.join(repo, "inside.txt"), "utf8"), "replacement\n");
    }
    const indexBefore = fs.readFileSync(p.join(repo, ".git", "index"));
    await check("write outside repository after explicit read-write authorization", "POST /files/write", async () => {
      if (old) await req("POST", "/files/write", { connectionId: fileHost.id, path: other, content: "written with explicit authorization\n" });
      else await f.write(id, other, "written with explicit authorization\n");
      assert.equal(fs.readFileSync(other, "utf8"), "written with explicit authorization\n");
      assert.deepEqual(fs.readFileSync(p.join(repo, ".git", "index")), indexBefore);
      return { content: "written with explicit authorization\n", indexUnchanged: true };
    });
    if (!old) {
      await fileAccessApi.revoke(id, writeGrant);
      for (const [name, args] of [["list", [outside]], ["read", [other]], ["write", [other, "forbidden"]]])
        await assert.rejects(f[name](id, ...args), /目录授权/);
      assert.equal(fs.readFileSync(other, "utf8"), "written with explicit authorization\n");
    }

  }
  fs.writeFileSync(
    out,
    JSON.stringify(
      {
        baseline: "3c05f640fcc1a04c864e47bfc2880483ad48c984",
        candidate: sha,
        target: manifest.target,
        scope:
          "loopback HTTP proxy, isolated SSH endpoints and same actual filesystem: success and resulting connections, file bytes and Git index",
        rows,
        registeredFileCases: boundaries,
        unregisteredFiles:
          "Policy adjustment approved 2026-11-06: explicit session directory authorization required. All three operations match after the required grant; unauthorized, read-only writes, revoked grants and symlink escape are rejected. List projection proves ordinary file presence, not all SFTP metadata fields.",
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: rows.length,
      registeredOnly: boundaries.length,
      unregistered: "equal after explicit authorization; intentional permission adjustment",
    }),
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await trace?.close();
    remote?.close();
    client?.close();
    await host?.close();
    await server?.close();
    await oldPeer?.close();
    peer?.close();
    proxy?.close();
    endpoint.closeAllConnections();
    await new Promise((ok) => endpoint.close(ok));
    fs.rmSync(tmp, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    });
  });
