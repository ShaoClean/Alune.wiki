// From the candidate checkout, pass the built, frozen P0 git archive and a report path.
// Compare the observable UI facade to the original real HTTP response; no fixture responses.
const fs = require("node:fs"),
  os = require("node:os"),
  p = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process"),
  { randomUUID, createHash } = require("node:crypto"),
  { pathToFileURL } = require("node:url");
const [frozen, report] = process.argv.slice(2),
  root = process.cwd(),
  tmp = fs.realpathSync.native(
    fs.mkdtempSync(p.join(os.tmpdir(), "alune-p0-equivalence-")),
  );
const repo = p.join(tmp, "中文 fixture"),
  bare = p.join(tmp, "remote.git"),
  other = p.join(tmp, "linked");
const commits = {
  baseline: "3c05f640fcc1a04c864e47bfc2880483ad48c984",
  candidate: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
};
const asJson = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
const hash = (v) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
const git = (...a) =>
  execFileSync("git", ["-C", repo, ...a], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trimEnd();
const body = (f, s) => fs.writeFileSync(p.join(repo, f), s);
const results = [];
let old, host, client, trace;
(async () => {
  assert.ok(report && frozen);
  fs.mkdirSync(repo);
  process.env.ALUNE_DATA_DIR = p.join(tmp, "legacy");
  Object.assign(process.env, {
    GIT_CONFIG_GLOBAL: p.join(tmp, "gitconfig"),
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_TERMINAL_PROMPT: "0",
  });
  git("init", "-qb", "main");
  git("config", "user.name", "Parity");
  git("config", "user.email", "local@example.invalid");
  git("config", "core.autocrlf", "false");
  git("config", "commit.gpgSign", "false");
  fs.mkdirSync(p.join(repo, "src"));
  const file = "src/中 [x].txt";
  body(file, "base\nsecond\n");
  body(".gitignore", "ignored\n");
  body(
    "asset.png",
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aP0cAAAAASUVORK5CYII=",
      "base64",
    ),
  );
  git("add", ".");
  git("commit", "-qm", "base");
  git("tag", "v-test");
  git("switch", "-qc", "feature");
  body(file, "committed\nsecond\n");
  git("commit", "-qam", "second commit");
  const head = git("rev-parse", "HEAD");
  execFileSync("git", ["init", "--bare", "-q", bare]);
  git("remote", "add", "origin", bare);
  git("push", "-qu", "origin", "feature", "--tags");
  git("worktree", "add", "-q", other, "main");
  body(file, "stashed\n");
  git("stash", "push", "-qm", "one stash");
  body(file, "index\nsecond\n");
  git("add", "--", file);
  body(file, "working\nsecond\n");
  body("untracked", "untracked\n");
  body("ignored", "ignored\n");
  const before = [
    git("rev-parse", "HEAD"),
    git("ls-files", "--stage"),
    git("status", "--porcelain"),
    fs.readFileSync(p.join(repo, file), "utf8"),
  ];
  const token = randomUUID();
  const { startServer } = require(p.join(frozen, "apps/server/dist/bootstrap"));
  old = await startServer({ port: 0, host: "127.0.0.1", token, webRoot: tmp });
  const base =
    "http://127.0.0.1:" + old.getHttpServer().address().port + "/api";
  const http = async (route, params = {}, payload, verb) => {
    const url = new URL(base + route);
    for (const [k, v] of Object.entries(params))
      url.searchParams.set(k, String(v));
    const response = await fetch(url, {
      method: verb || (payload === undefined ? "GET" : "POST"),
      headers: {
        Authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    });
    const raw = await response.text();
    if (!response.ok)
      throw Object.assign(Error("HTTP " + response.status + ": " + raw), {
        status: response.status,
        details: JSON.parse(raw),
      });
    if (!raw) return "";
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  };
  const original = await http(
    "/repositories",
    {},
    { source: "local", path: repo },
  );
  const oid = original.id;
  const { superviseUiAgent, frameTransport, AgentClient } = require(
    p.join(root, "packages/agent-client/dist/node"),
  );
  const bundle = process.env.ALUNE_BENCH_PACKAGE || p.join(root, "apps/desktop/dist/agent-runtime");
  const manifest = JSON.parse(
    fs.readFileSync(p.join(bundle, "manifest.json"), "utf8"),
  );
  assert.equal(manifest.sourceSha, commits.candidate);
  assert.equal(manifest.dirty, false);
  host = await superviseUiAgent(
    p.join(bundle, "runtime/bin/node"),
    p.join(bundle, "node_modules/@alune/agent/bin/alune-agent.cjs"),
    p.join(tmp, "candidate"),
    require(p.join(root, "package.json")).version,
  );
  client = new AgentClient(frameTransport(await host.open("workspace")));
  await client.initialize();
  const { installWorkspaceAgent } = await import(
    pathToFileURL(p.join(root, "apps/web/src/api/agent-workspace.ts"))
  );
  const { repositoryApi: r, gitApi: g } = await import(
    pathToFileURL(p.join(root, "apps/web/src/api/index.ts"))
  );
  await installWorkspaceAgent(client);
  const { id } = await r.addLocal(repo);
  trace = await require("./frozen-method-trace.cjs")(
    frozen,
    process.env.ALUNE_P0_LEDGER,
  );
  async function compare(label, suffix, params, fn, payload) {
    const method = payload === undefined ? "GET" : "POST";
    try {
      await trace.begin();
      const started = Date.now();
      const a = asJson(
          await http("/repositories/" + oid + "/" + suffix, params, payload),
        ),
        methods = await trace.finish(),
        b = asJson(await fn());
      let comparison;
      if (label === "blame") {
        // Working-tree blame uses the time of the Git invocation for the
        // all-zero pseudo-commit. Verify each timestamp separately, including
        // the one-second granularity; compare every other field exactly.
        const zero = "0".repeat(40),
          finished = Date.now();
        const timestamps = [a, b].map((x) => x.commits[zero].date);
        for (const time of timestamps)
          assert.ok(
            Date.parse(time) >= Math.floor(started / 1000) * 1000 &&
              Date.parse(time) <= finished,
          );
        for (const value of [a, b])
          value.commits[zero].date = "<Git invocation time>";
        comparison = {
          comparison:
            "working Blame: both uncommitted timestamps fall within the observed Git call interval; every other field is deep-equal",
          timestamps,
          started,
          finished,
        };
      }
      assert.deepEqual(b, a);
      results.push({
        scenario: label,
        route: method + " /repositories/:id/" + suffix,
        result: "equal",
        sha256: hash(a),
        ...(process.env.ALUNE_P0_LEDGER
          ? { observedFrozenMethods: methods }
          : {}),
        ...comparison,
      });
    } catch (e) {
      results.push({
        scenario: label,
        route: method + " /repositories/:id/" + suffix,
        result: "not-equal",
        reason: e.message.replaceAll(tmp, "<fixture>").slice(0, 1400),
      });
    }
  }
  for (const [route, fn] of [
    ["context", () => r.context(id)],
    ["status", () => r.status(id)],
    ["branches", () => r.branches(id)],
    ["stashes", () => r.stashes(id)],
    ["remotes", () => r.remotes(id)],
    ["submodules", () => r.submodules(id)],
    ["lfs", () => r.lfs(id)],
    ["worktrees", () => r.worktrees(id)],
    ["signing", () => g.signingConfig(id)],
    ["interactive-rebase", () => g.rebaseState(id)],
    ["tags", () => g.tags(id)],
  ])
    await compare(route, route, {}, fn);
  await compare(
    "remote annotated refs",
    "tags/remote",
    { remote: "origin" },
    () => g.remoteTags(id, "origin"),
  );
  await compare("commit page", "log", { count: 5 }, () =>
    r.log(id, { count: 5 }),
  );
  await compare("commit file list", "commit-files", { commit: head }, () =>
    r.commitFiles(id, head),
  );
  for (const q of [
    { file },
    { file, staged: true },
    { file, fullFile: true },
    { file, editable: true },
    { file, commit: head },
  ])
    await compare("diff " + JSON.stringify(q), "diff", q, () => r.diff(id, q));
  for (const side of ["before", "after"]) {
    const q = { file: "asset.png", side };
    await compare("PNG image " + side, "diff-image", q, () =>
      r.diffImage(id, q),
    );
  }
  for (const folder of ["", "src"])
    await compare("tree " + (folder || "root"), "tree", { path: folder }, () =>
      r.tree(id, folder),
    );
  for (const name of [file, "asset.png", "untracked"])
    await compare("file " + name, "file", { path: name }, () =>
      r.file(id, name),
    );
  await compare("blame", "blame", { path: file }, () =>
    r.blame(id, { path: file }),
  );
  await compare(
    "committed blame",
    "blame",
    { path: file, revision: head },
    () => r.blame(id, { path: file, revision: head }),
  );
  await compare("blame commit", "blame-commit", { commit: head }, () =>
    r.blameCommit(id, head),
  );
  await compare(
    "signatures",
    "signatures",
    {},
    () => g.signatures(id, [head]),
    { hashes: [head] },
  );
  await compare(
    "file mutation preview",
    "workspace-file/preview",
    {},
    () => g.previewWorkspaceFile(id, file),
    { path: file },
  );
  const { repositoryFileStatus, repositoryHistoryChanged } = await import(
    pathToFileURL(p.join(root, "apps/web/src/api/repository-errors.ts"))
  );
  async function rejection(label, route, params, fn, legacyCheck, agentCheck) {
    const fail = (promise) =>
      promise.then(
        () => null,
        (e) => e,
      );
    await trace.begin();
    const a = await fail(http("/repositories/" + oid + "/" + route, params)),
      methods = await trace.finish(),
      b = await fail(fn());
    const ok = !!a && !!b && legacyCheck(a) && agentCheck(b);
    results.push({
      scenario: label,
      route: "GET /repositories/:id/" + route,
      result: ok ? "equal" : "not-equal",
      comparison: "error meaning consumed by the UI, not transport envelope",
      httpStatus: a?.status,
      ...(process.env.ALUNE_P0_LEDGER
        ? { observedFrozenMethods: methods }
        : {}),
      agentKind: b?.kind,
      ...(a?.details?.code ? { httpCode: a.details.code } : {}),
      ...(b?.details?.code ? { agentCode: b.details.code } : {}),
    });
  }
  const page = await r.log(id, { count: 1 });
  git("branch", "temporary-read-revision");
  try {
    const options = { count: 1, skip: 1, revision: page.revision };
    await rejection(
      "stale history pagination",
      "log",
      options,
      () => r.log(id, options),
      (e) => e.status === 409 && e.details.code === "HISTORY_CHANGED",
      repositoryHistoryChanged,
    );
  } finally {
    git("branch", "-D", "temporary-read-revision");
  }
  await rejection(
    "missing working file",
    "file",
    { path: "gone.txt" },
    () => r.file(id, "gone.txt"),
    (e) => e.status === 404,
    (e) => repositoryFileStatus(e) === 404,
  );
  const missingImage = { file: "new.png", side: "before" };
  await rejection(
    "missing before-side image",
    "diff-image",
    missingImage,
    () => r.diffImage(id, missingImage),
    (e) => e.status === 404,
    (e) => repositoryFileStatus(e) === 404,
  );
  async function catalogCase(
    scenario,
    route,
    legacyRequest,
    candidateRequest,
    pick,
  ) {
    await trace.begin();
    const legacy = await legacyRequest(),
      observedFrozenMethods = await trace.finish(),
      candidate = await candidateRequest();
    const oldValue = pick(legacy),
      newValue = pick(candidate);
    assert.deepEqual(newValue, oldValue, scenario);
    results.push({
      scenario,
      route,
      result: "equal",
      comparison:
        "Matched the stated observable catalog attributes and Git effects; registration UUIDs and collection timestamps are generated independently.",
      sha256: hash(oldValue),
      observedFrozenMethods,
    });
    return [legacy, candidate];
  }
  const publicRepo = (row) => {
    assert.ok(row.id);
    return {
      name: row.name,
      path: row.path,
      source: row.source,
      pinned: !!row.pinned,
    };
  };
  const extra = p.join(tmp, "second registration");
  fs.mkdirSync(extra);
  execFileSync("git", ["-C", extra, "init", "-qb", "main"]);
  fs.writeFileSync(p.join(extra, "keep.txt"), "not owned by registration");
  const pair = await catalogCase(
    "register existing Git directory",
    "POST /repositories",
    () => http("/repositories", {}, { source: "local", path: extra }),
    () => r.addLocal(extra),
    publicRepo,
  );
  const [left, right] = pair.map((v) => v.id);
  await catalogCase(
    "inspect local repository from disk",
    "POST /repositories/local/inspect",
    () => http("/repositories/local/inspect", {}, { path: repo }),
    () => r.inspectLocal(repo),
    (v) => {
      assert.equal(v.status.branch, "feature");
      return {
        name: v.name,
        path: v.path,
        source: v.source,
        branch: v.status.branch,
        files: v.status.files,
      };
    },
  );
  await catalogCase(
    "get registered repository",
    "GET /repositories/:id",
    () => http("/repositories/" + left),
    () => r.get(right),
    publicRepo,
  );
  await catalogCase(
    "list both registrations",
    "GET /repositories",
    () => http("/repositories"),
    () => r.list(),
    (v) => {
      assert.equal(v.length, 2);
      return v.map(publicRepo).sort((a, b) => a.path.localeCompare(b.path));
    },
  );
  await catalogCase(
    "pin and reread registration",
    "POST /repositories/:id/pin",
    async () => {
      await http("/repositories/" + left + "/pin", {}, { pinned: true });
      return http("/repositories");
    },
    async () => {
      await r.pin(right, true);
      return r.list();
    },
    (v) => {
      assert.equal(v[0].path, extra);
      return v.map((row) => row.path);
    },
  );
  await catalogCase(
    "collect actual repository analytics",
    "POST /repositories/analytics/summary",
    () =>
      http(
        "/repositories/analytics/summary",
        {},
        { ids: [oid], collect: true, refresh: true },
      ),
    () => r.analytics([id], true, true),
    (v) => {
      assert.equal(v.length, 1);
      assert.ok(!v[0].error);
      const { collectedAt, ...stats } = v[0].data;
      assert(Number.isFinite(collectedAt));
      assert.equal(stats.daily.length, 180);
      return stats;
    },
  );
  await catalogCase(
    "open existing linked worktree",
    "POST /repositories/:id/worktrees/open",
    () => http("/repositories/" + oid + "/worktrees/open", {}, { path: other }),
    () => r.openWorktree(id, other),
    (v) => {
      assert.equal(v.path, other);
      assert.match(fs.readFileSync(p.join(v.path, ".git"), "utf8"), /^gitdir:/);
      assert.equal(
        execFileSync("git", ["-C", v.path, "branch", "--show-current"], {
          encoding: "utf8",
        }).trim(),
        "main",
      );
      return publicRepo(v);
    },
  );
  await catalogCase(
    "read idle operation state",
    "GET /repositories/:id/operation",
    () => http("/repositories/" + oid + "/operation"),
    () => g.operation(id),
    (v) => {
      assert.ok(!v);
      return "idle";
    },
  );
  await catalogCase(
    "unregister only, preserve worktree bytes",
    "DELETE /repositories/:id",
    async () => {
      await http("/repositories/" + left, {}, undefined, "DELETE");
      return http("/repositories");
    },
    async () => {
      await r.delete(right);
      return r.list();
    },
    (v) => {
      assert(!v.some((x) => x.path === extra));
      assert.equal(
        fs.readFileSync(p.join(extra, "keep.txt"), "utf8"),
        "not owned by registration",
      );
      return v.map(publicRepo).sort((a, b) => a.path.localeCompare(b.path));
    },
  );
  assert.deepEqual(
    [
      git("rev-parse", "HEAD"),
      git("ls-files", "--stage"),
      git("status", "--porcelain"),
      fs.readFileSync(p.join(repo, file), "utf8"),
    ],
    before,
  );
  fs.writeFileSync(
    report,
    JSON.stringify(
      {
        ...commits,
        platform: process.platform + "-" + process.arch,
        fixture:
          "same Git worktree, local bare remote, two commits, second linked worktree, stash, ignored/untracked files, text and PNG, staged/unstaged bytes differ",
        gitStateUnchanged: true,
        results,
      },
      null,
      2,
    ) + "\n",
  );
  const bad = results.filter((r) => r.result !== "equal");
  console.log(
    JSON.stringify({
      total: results.length,
      equal: results.length - bad.length,
      unmatched: bad.map((x) => x.scenario),
    }),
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
    await host?.close();
    await old?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  });
