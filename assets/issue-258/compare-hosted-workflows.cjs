// Uses the frozen integration fixture's controlled GitHub, GitLab and AI at the
// HTTP boundary. Never allow an unhandled request to leave the loopback host.
const fs = require("node:fs"),
  os = require("node:os"),
  p = require("node:path"),
  assert = require("node:assert/strict");
const { isDeepStrictEqual } = require("node:util"),
  { PassThrough } = require("node:stream"),
  { pathToFileURL } = require("node:url"),
  { randomUUID, createHash } = require("node:crypto"),
  { execFileSync } = require("node:child_process");
const [frozen, report] = process.argv.slice(2),
  root = process.cwd(),
  temp = fs.mkdtempSync(p.join(os.tmpdir(), "alune-hosted-parity-")),
  real = globalThis.fetch;
const original = new Map(),
  methods = new Map(),
  rows = [],
  digest = (o) => createHash("sha256").update(JSON.stringify(o)).digest("hex"),
  pick = (o, fields) =>
    Object.fromEntries(fields.map((k) => [k, o[k] ?? null]));
let fixture, client, kernel, session, trace;
(async () => {
  globalThis.fetch = (input, opts) => {
    if (new URL(input).hostname !== "127.0.0.1")
      throw Error("unexpected non-loopback request");
    return real(input, opts);
  };
  const fixtureModule = require(
      p.join(frozen, "apps/web/tests/pull-requests-fixture.cjs"),
    ),
    start = fixtureModule.startPullRequestsFixture,
    staticRoot = p.join(temp, "unused-web");
  fs.mkdirSync(staticRoot);
  fs.writeFileSync(
    p.join(staticRoot, "index.html"),
    "<title>HTTP acceptance fixture</title>",
  );
  fixtureModule.startPullRequestsFixture = (opts) =>
    start({ ...opts, webRoot: staticRoot });
  try {
    fixture = await require(
      p.join(frozen, "apps/web/tests/pull-request-creation-fixture.cjs"),
    ).startCreationFixture();
  } finally {
    fixtureModule.startPullRequestsFixture = start;
  }
  const { openStateKernel } = require(
      p.join(root, "packages/agent/dist/bootstrap/state-kernel"),
    ),
    { AgentSession } = require(p.join(root, "packages/agent/dist")),
    { AgentClient, StdioTransport } = require(
      p.join(root, "packages/agent-client/dist/node"),
    );
  const agentId = randomUUID(),
    up = new PassThrough(),
    down = new PassThrough();
  kernel = await openStateKernel(temp, agentId, undefined, { backend: "file" });
  session = new AgentSession(new StdioTransport(up, down), {
    agentId,
    version: require(p.join(root, "package.json")).version,
    handlers: kernel.handlers,
    taskJournal: kernel.taskJournal,
    onDispose: kernel.close,
  });
  client = new AgentClient(new StdioTransport(down, up));
  await client.initialize();
  const imp = async (f) =>
    import(pathToFileURL(p.join(root, "apps/web/src/api", f)));
  const { installWorkspaceAgent } = await imp("agent-workspace.ts");
  await installWorkspaceAgent(client);
  const {
      repositoryApi: r,
      accessTokenApi: t,
      pullRequestCenterApi: center,
    } = await imp("index.ts"),
    { aiApi: a } = await imp("ai.ts");
  const newId = (await r.addLocal(fixture.fixture.repo)).id;
  const config = await a.settings(),
    provider = await a.saveProvider(
      undefined,
      {
        name: "测试 AI",
        protocol: "openai",
        baseUrl: "https://ai.fixture.invalid/v1",
        enabled: true,
        models: [{ id: "fixture-model", name: "Fixture", enabled: true }],
        apiKey: "fixture-ai-secret",
      },
      config.revision,
    );
  await a.saveCommit(
    {
      providerId: provider.providers.at(-1).id,
      modelId: "fixture-model",
      language: "zh-CN",
      format: "conventional",
      prompt: "",
    },
    provider.revision,
  );
  const http = async (method, route, input) => {
    const v = await fetch(fixture.url + "/api" + route, {
      method,
      headers: { "content-type": "application/json" },
      ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
    if (!v.ok) throw Error(route + " returned HTTP " + v.status);
    return v.json();
  };
  const hostingFetch = globalThis.fetch;
  globalThis.fetch = (u, o = {}) => {
    const url = new URL(u);
    if (url.host === "ai.fixture.invalid" && url.pathname.endsWith("/models"))
      return Promise.resolve(
        Response.json({ data: [{ id: "fixture-model" }] }),
      );
    if (
      url.host === "ai.fixture.invalid" &&
      o.body?.includes("STAGED_PARITY_CHECK")
    ) {
      assert.doesNotMatch(
        o.body,
        /UNCOMMITTED_PRIVATE_CONTENT|fixture-only-token/,
      );
      return Promise.resolve(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  message: "feat: checked staged only",
                  description: "scoped",
                }),
              },
            },
          ],
        }),
      );
    }
    return hostingFetch(u, o);
  };
  fs.writeFileSync(
    p.join(fixture.fixture.repo, "ai-check.txt"),
    "STAGED_PARITY_CHECK",
  );
  fixture.fixture.git("add", "ai-check.txt");
  const before = fixture.fixture.git("status", "--porcelain");
  trace = await require("./frozen-method-trace.cjs")(
    frozen,
    process.env.ALUNE_P0_LEDGER,
  );
  for (const side of ["original", "agent"]) {
    const old = side === "original",
      id = old ? fixture.local.id : newId,
      base = "/repositories/" + id + "/pull-requests/";
    const check = async (
      label,
      method,
      url,
      body,
      operation,
      select = (x) => x,
    ) => {
      if (old) await trace.begin();
      const value = old ? await http(method, url, body) : await operation();
      if (old) methods.set(label, await trace.finish());
      const view = select(value);
      assert.ok(!JSON.stringify(view).includes("fixture-only-token"));
      if (old) original.set(label, view);
      else {
        const ok = isDeepStrictEqual(original.get(label), view);
        rows.push({
          scenario: label,
          route:
            method +
            " " +
            url
              .replace(id, ":id")
              .replace(/(\/ai\/providers\/)[^/]+\//, "$1:id/"),
          result: ok ? "equal" : "not-equal",
          observation: typeof view === "object" ? undefined : view,
          sha256: digest(view),
          observedFrozenMethods: methods.get(label),
          ...(!ok
            ? {
                original: JSON.stringify(original.get(label)).slice(0, 260),
                actual: JSON.stringify(view).slice(0, 260),
              }
            : {}),
        });
      }
      return value;
    };
    // Compare the same remote objects from the same Git repository for both implementations.
    await check(
      "remote detection",
      "GET",
      base + "remotes",
      undefined,
      () => r.pullRequestRemotes(id),
      (v) =>
        v.map((x) =>
          pick(x, ["name", "host", "project", "webUrl", "provider"]),
        ),
    );
    const tokens = old ? await http("GET", "/access-tokens") : await t.list(),
      newToken = {
        name: "temporary token",
        value: "fixture-only-token",
        revision: tokens.revision,
      };
    const saved = old
      ? await http("POST", "/access-tokens", newToken)
      : await t.save(null, newToken);
    const bind = {
      remote: "origin",
      target: "https://github.com/fixture/alune",
      provider: "github",
      tokenId: saved.tokens[0].id,
      revision: saved.revision,
    };
    await check(
      "bind token to repository and exact origin",
      "POST",
      base + "token",
      bind,
      () => r.applyAccessToken(id, bind),
      (v) => v.tokens[0].associations.map((x) => pick(x, ["remote", "target"])),
    );
    let ai = old ? await http("GET", "/ai/settings") : await a.settings();
    const aid = ai.providers.find((v) => v.name === "测试 AI").id;
    const discovered = await check(
      "discover registered remotes",
      "POST",
      "/pull-request-center/sources",
      {},
      () => center.sources(),
      (v) => {
        const found = v.sources
          .filter((x) => x.repositoryId === id && x.remote?.name === "origin")
          .map((x) => pick(x, ["provider", "projectKey"]));
        assert.equal(found.length, 1);
        return found;
      },
    );
    const focused = discovered.sources.find(
      (x) => x.repositoryId === id && x.remote?.name === "origin",
    );
    const centerBody = {
      discoveryId: discovered.discoveryId,
      query: {
        view: "all",
        state: "open",
        provider: "github",
        search: "",
        projects: [focused.projectKey],
        account: "",
      },
    };
    await check(
      "cross-repo deduplicated project list",
      "POST",
      "/pull-request-center/list",
      centerBody,
      () => center.list(centerBody),
      (v) => {
        const matches = v.items
          .filter((x) => x.projectKey === focused.projectKey)
          .map((x) =>
            pick(x, ["number", "title", "state", "url", "provider", "project"]),
          );
        assert.ok(matches.length);
        assert.equal(
          new Set(matches.map((x) => x.number)).size,
          matches.length,
        );
        return matches;
      },
    );
    const modelBody = { revision: ai.revision };
    ai = await check(
      "discover compatible model list",
      "POST",
      "/ai/providers/" + aid + "/models",
      modelBody,
      () => a.models(aid, ai.revision, new AbortController().signal),
      (v) => v.providers.find((x) => x.id === aid).models,
    );
    const testBody = { revision: ai.revision, modelId: "fixture-model" };
    await check(
      "test selected model",
      "POST",
      "/ai/providers/" + aid + "/test",
      testBody,
      () => a.test(aid, testBody, new AbortController().signal),
      (v) => {
        assert.match(v.message, /成功/);
        return v.message;
      },
    );
    await check(
      "generate from staged bytes only",
      "POST",
      "/ai/repositories/" + id + "/generate",
      { revision: ai.revision },
      () => a.generate(id, ai.revision, new AbortController().signal),
      (v) => {
        assert.equal(v.message, "feat: checked staged only");
        return pick(v, ["message", "description", "modelId"]);
      },
    );

    for (const [provider, remote, target] of [
      ["github", "origin", "https://github.com/fixture/alune"],
      ["gitlab", "upstream", "https://gitlab.example.com/team/sub/alune"],
    ]) {
      const q = { provider, remote, target, token: "fixture-only-token" },
        detail = { ...q, number: 98 },
        list = { ...q, state: "all", page: 1 },
        go = (name, suffix, b, fn, sel) =>
          check(provider + " " + name, "POST", base + suffix, b, fn, sel);
      await go(
        "list",
        "list",
        list,
        () => r.pullRequests(id, list),
        (v) => {
          assert(v.items.some((i) => i.number === 98));
          return v.items;
        },
      );
      await go(
        "detail",
        "detail",
        detail,
        () => r.pullRequestDetail(id, detail),
        (v) => {
          assert.equal(v.number, 98);
          return v;
        },
      );
      const files = { ...detail, page: 1 },
        discuss = { ...files, kind: "comments" };
      await go(
        "changed files",
        "files",
        files,
        () => r.pullRequestFiles(id, files),
        (v) => {
          assert(v.items.length);
          return v;
        },
      );
      await go(
        "discussions",
        "discussions",
        discuss,
        () => r.pullRequestDiscussions(id, discuss),
        (v) => v.items,
      );
      await check(
        provider + " account context",
        "POST",
        "/pull-request-center/context",
        { repositoryId: id, query: list },
        () => center.context(id, list),
        (v) => v.account,
      );
      const actions = await go(
        "available actions",
        "actions",
        detail,
        () => r.pullRequestActions(id, detail),
        (v) => {
          assert(v.comment.allowed);
          const { revision, ...fields } = v;
          return fields;
        },
      );
      const comment = {
        ...detail,
        action: "comment",
        body: "isolated " + provider,
        operationId: randomUUID(),
        revision: actions.revision,
      };
      const writeCount = () =>
        fixture.control.calls.filter((c) => c.method !== "GET").length;
      const prior = writeCount();
      const firstComment = await go(
        "create comment exactly once",
        "mutate",
        comment,
        () => r.mutatePullRequest(id, comment),
        (v) => {
          assert.equal(writeCount(), prior + 1);
          const note = v.discussion.comments[0];
          assert.equal(note.body, comment.body);
          return pick(note, ["body", "author"]);
        },
      );
      if (old) {
        const cached = await http("POST", base + "mutate", comment);
        assert.deepEqual(cached, firstComment);
      } else await assert.rejects(r.mutatePullRequest(id, comment));
      assert.equal(writeCount(), prior + 1);
      const preview = await go(
        "preview creation",
        "preview",
        q,
        () => r.previewPullRequest(id, q),
        (v) => {
          assert.equal(v.sourceBranch, "feature/create-pr");
          return pick(v, [
            "sourceBranch",
            "targetBranch",
            "defaultBranch",
            "branches",
            "pushRequired",
            "commits",
            "files",
            "template",
            "templatePath",
            "options",
          ]);
        },
      );
      const draft = {
        ...q,
        revision: preview.revision,
        configRevision: ai.revision,
      };
      const generated = await check(
        provider + " AI review draft",
        "POST",
        "/ai/repositories/" + id + "/pull-request",
        draft,
        () => a.generatePullRequest(id, draft, new AbortController().signal),
        (v) => {
          assert(v.description.includes("验证"));
          return v;
        },
      );
      const create = {
          ...q,
          revision: preview.revision,
          operationId: randomUUID(),
          sourceBranch: preview.sourceBranch,
          targetBranch: preview.targetBranch,
          title: generated.title,
          description: generated.description,
          draft: true,
        },
        count = fixture.creation.created.length;
      await go(
        "create draft on controlled hosting",
        "create",
        create,
        () => r.createPullRequest(id, create),
        (v) => {
          assert.equal(fixture.creation.created.length, count + 1);
          assert(v.item.draft);
          return pick(v.item, [
            "title",
            "state",
            "draft",
            "number",
            "url",
            "sourceBranch",
            "targetBranch",
          ]);
        },
      );
    }
    assert.equal(fixture.fixture.git("status", "--porcelain"), before);
    assert.doesNotMatch(
      JSON.stringify(fixture.creation.ai),
      /UNCOMMITTED_PRIVATE_CONTENT|fixture-only-token/,
    );
    fixture.creation.created.length = 0;
    fixture.creation.ai.length = 0;
    fixture.control.notes = {};
    fixture.control.states = {};
    fixture.control.calls.length = 0;
  }
  const bad = rows.filter((r) => r.result !== "equal");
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
          "real Git, original HTTP and candidate frontend/Agent; frozen controlled GitHub/GitLab/AI providers, no hosted project writes",
        rows,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({ total: rows.length, failed: bad.map((x) => x.scenario) }),
  );
  if (bad.length) process.exitCode = 1;
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await trace?.close();
    client?.close();
    await session?.close();
    await kernel?.close();
    await fixture?.close();
    globalThis.fetch = real;
    fs.rmSync(temp, { recursive: true, force: true });
  });
