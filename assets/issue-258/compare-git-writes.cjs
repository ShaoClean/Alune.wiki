// From candidate checkout: node --import ./apps/web/tests/resolve-ts.mjs <this> <built P0 archive> <output.json>
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process"),
  { pathToFileURL } = require("node:url"),
  { randomUUID, createHash } = require("node:crypto");
const [frozen, out] = process.argv.slice(2);
assert(frozen && out);
const baseline = "3c05f640fcc1a04c864e47bfc2880483ad48c984",
  cwd = process.cwd(),
  temp = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "alune-write-parity-")),
  ),
  repo = path.join(temp, "中文 工作区"),
  bare = path.join(temp, "remote.git");
const call = (file, args, cwd) =>
  execFileSync(file, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trimEnd();
const git = (...args) => call("git", args, repo),
  remote = (...args) => call("git", ["--git-dir", bare, ...args], temp);
const put = (name, data) => fs.writeFileSync(path.join(repo, name), data);
const bytes = (name) => fs.readFileSync(path.join(repo, name), "utf8");
const hash = (data) =>
  createHash("sha256").update(JSON.stringify(data)).digest("hex");
const manifest = require(
  path.join(cwd, "apps/desktop/dist/agent-runtime/manifest.json"),
);
assert.equal(manifest.sourceSha, call("git", ["rev-parse", "HEAD"], cwd));
assert.equal(manifest.dirty, false);
assert.equal(
  call("git", ["status", "--porcelain", "--untracked-files=no"], cwd),
  "",
);
// The old application is built from a git archive, not a live branch. Verify
// all tracked implementation blobs before comparing the original HTTP routes.
const blobs = call(
  "git",
  [
    "ls-tree",
    "-rz",
    baseline,
    "apps/server/src",
    "packages/shared/src",
    "packages/ssh-client/src",
  ],
  cwd,
)
  .split("\0")
  .filter(Boolean);
for (const row of blobs) {
  const [meta, file] = row.split("\t"),
    buf = fs.readFileSync(path.join(frozen, file));
  assert.equal(
    createHash("sha1")
      .update("blob " + buf.length + "\0")
      .update(buf)
      .digest("hex"),
    meta.split(" ")[2],
    file,
  );
}

const rows = [],
  original = new Map();
let current, server, host, client, trace;
const frozenMethods = new Map();
const result = {
  baseline,
  verifiedOriginalSources: blobs.length,
  candidate: manifest.sourceSha,
  platform: manifest.target,
  transport:
    "frozen real HTTP versus candidate workspace facade, independent packaged Agent",
  scope:
    "identical working directory from a fresh Git initialization per run. After each call compare HEAD, branch, refs, index, porcelain, working bytes, config and isolated bare remote refs. Response envelopes not compared.",
  rows,
};
function snapshot() {
  function contents(directory, relative = "") {
    return fs
      .readdirSync(directory)
      .filter((n) => n !== ".git")
      .sort()
      .flatMap((n) => {
        const name = relative + n,
          f = path.join(directory, n);
        if (fs.lstatSync(f).isDirectory()) return contents(f, name + "/");
        return [[name, fs.readFileSync(f, "base64")]];
      });
  }
  const files = contents(repo);
  return {
    head: git("rev-parse", "HEAD"),
    branch: git("branch", "--show-current"),
    refs: git("for-each-ref", "--format=%(refname) %(objectname)"),
    index: git("ls-files", "--stage"),
    status: git("status", "--porcelain"),
    files,
    config: git("config", "--local", "--list"),
    remote: remote("for-each-ref", "--format=%(refname) %(objectname)"),
  };
}
async function run(kind) {
  current = kind;
  // This directory belongs solely to this invocation. The second implementation
  // gets exactly the same absolute names and starting content as the first.
  fs.rmSync(repo, { force: true, recursive: true });
  fs.rmSync(bare, { force: true, recursive: true });
  fs.mkdirSync(repo);
  call("git", ["init", "--bare", "-qb", "main", bare], temp);
  git("init", "-qb", "main");
  git("config", "user.name", "Initial Fixture");
  git("config", "user.email", "before@example.invalid");
  git("config", "core.autocrlf", "false");
  git("config", "commit.gpgSign", "false");
  const f = "文 [x].txt";
  put(f, "original\n");
  git("add", "--", f);
  git("commit", "-qm", "base");
  const base = git("rev-parse", "HEAD");
  git("remote", "add", "origin", bare);
  git("push", "-qu", "origin", "main");
  let actual, id, repoApi;
  if (kind === "legacy") {
    const bearer = randomUUID();
    server = await require(
      path.join(frozen, "apps/server/dist/bootstrap"),
    ).startServer({ port: 0, host: "127.0.0.1", token: bearer, webRoot: temp });
    const url =
      "http://127.0.0.1:" + server.getHttpServer().address().port + "/api";
    actual = async (endpoint, body, verb = "POST") => {
      const r = await fetch(url + endpoint, {
          method: verb,
          headers: {
            Authorization: "Bearer " + bearer,
            "content-type": "application/json",
          },
          body: JSON.stringify(body),
        }),
        raw = await r.text();
      assert.ok(r.ok, endpoint + ": " + r.status + " " + raw.slice(0, 200));
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    };
    id = (await actual("/repositories", { source: "local", path: repo })).id;
  } else {
    const { superviseUiAgent, AgentClient, frameTransport } = require(
      path.join(cwd, "packages/agent-client/dist/node"),
    );
    const pkg = path.join(cwd, "apps/desktop/dist/agent-runtime");
    host = await superviseUiAgent(
      path.join(
        pkg,
        process.platform === "win32" ? "runtime/node.exe" : "runtime/bin/node",
      ),
      path.join(pkg, "node_modules/@alune/agent/bin/alune-agent.cjs"),
      path.join(temp, "candidate"),
      manifest.version,
    );
    client = new AgentClient(frameTransport(await host.open("workspace")));
    await client.initialize();
    const { installWorkspaceAgent } = await import(
      pathToFileURL(path.join(cwd, "apps/web/src/api/agent-workspace.ts"))
    );
    await installWorkspaceAgent(client);
    const { repositoryApi, gitApi } = await import(
      pathToFileURL(path.join(cwd, "apps/web/src/api/index.ts"))
    );
    id = (await repositoryApi.addLocal(repo)).id;
    repoApi = repositoryApi;
    actual = (api, args, target = id) =>
      (api === "openSubmodule" ? repositoryApi : gitApi)[api](target, ...args);
  }
  if (kind === "legacy")
    trace = await require("./frozen-method-trace.cjs")(
      frozen,
      process.env.ALUNE_P0_LEDGER,
    );
  const run = async (label, route, method, args, body, verify, target = id) => {
    try {
      if (kind === "legacy") await trace.begin();
      const data =
        kind === "legacy"
          ? await actual("/repositories/" + target + "/" + route, body)
          : await actual(method, args, target);
      if (kind === "legacy") frozenMethods.set(label, await trace.finish());
      await verify(data);
      const state = snapshot();
      if (kind === "legacy") original.set(label, state);
      else {
        assert.deepEqual(state, original.get(label));
        rows.push({
          scenario: label,
          route: "POST /repositories/:id/" + route,
          result: "equal",
          stateSha256: hash(state),
          ...(process.env.ALUNE_P0_LEDGER
            ? { observedFrozenMethods: frozenMethods.get(label) }
            : {}),
        });
      }
      return data;
    } catch (e) {
      throw Error(kind + " / " + label + ": " + e.message, { cause: e });
    }
  };
  await run(
    "set repository author",
    "author",
    "saveAuthor",
    ["Parity Fixture", "after@example.invalid"],
    { name: "Parity Fixture", email: "after@example.invalid" },
    () => assert.equal(git("config", "user.email"), "after@example.invalid"),
  );
  await run(
    "set repository signing key",
    "signing",
    "saveSigningConfig",
    [{ enabled: false, format: "ssh", signingKey: "fixture-key" }],
    { enabled: false, format: "ssh", signingKey: "fixture-key" },
    () => assert.equal(git("config", "user.signingkey"), "fixture-key"),
  );
  put(f, "change one\n");
  await run(
    "stage literal filename",
    "stage",
    "stage",
    [[f]],
    { files: [f] },
    () => assert.equal(git("show", ":" + f), "change one"),
  );
  await run(
    "unstage preserves worktree",
    "unstage",
    "unstage",
    [[f]],
    { files: [f] },
    () => {
      assert.equal(git("show", ":" + f), "original");
      assert.equal(bytes(f), "change one\n");
    },
  );
  await run(
    "stage before commit",
    "stage",
    "stage",
    [[f]],
    { files: [f] },
    () => assert.equal(git("diff", "--cached", "--name-only", "-z"), f + "\0"),
  );
  await run(
    "commit staged blob and description",
    "commit",
    "commit",
    ["one", "details"],
    { message: "one", description: "details" },
    () => assert.equal(git("log", "-1", "--format=%B"), "one\n\ndetails"),
  );
  const commit = git("rev-parse", "HEAD");
  await run(
    "amend same parent",
    "commit",
    "commit",
    ["amended", "body", commit],
    { message: "amended", description: "body", amend: commit },
    () => {
      assert.equal(git("rev-parse", "HEAD^"), base);
      assert.equal(git("log", "-1", "--format=%s"), "amended");
    },
  );
  const main = git("rev-parse", "HEAD");
  await run(
    "create and switch branch",
    "branch",
    "createBranch",
    ["topic", true],
    { name: "topic", checkout: true },
    () => assert.equal(git("branch", "--show-current"), "topic"),
  );
  put("topic.txt", "from branch\n");
  git("add", "topic.txt");
  git("commit", "-qm", "topic changes");
  const tip = git("rev-parse", "HEAD");
  await run(
    "rename checked-out branch",
    "branch/rename",
    "renameBranch",
    ["topic", "renamed"],
    { name: "topic", newName: "renamed" },
    () => assert.equal(git("branch", "--show-current"), "renamed"),
  );
  await run(
    "switch back to main",
    "switch",
    "switchBranch",
    ["main"],
    { name: "main" },
    () => assert.equal(git("rev-parse", "HEAD"), main),
  );
  await run(
    "merge local branch",
    "merge",
    "merge",
    ["renamed"],
    { branch: "renamed" },
    () => assert.equal(git("show", "HEAD:topic.txt"), "from branch"),
  );
  await run(
    "delete merged branch",
    "branch/delete",
    "deleteBranch",
    ["renamed"],
    { name: "renamed" },
    () => assert.equal(git("branch", "--list", "renamed"), ""),
  );
  await run(
    "tag actual commit",
    "tags",
    "createTag",
    [{ name: "v-check", type: "lightweight" }],
    { name: "v-check", type: "lightweight" },
    () => assert.equal(git("rev-parse", "v-check"), git("rev-parse", "HEAD")),
  );
  await run(
    "push tag to disposable bare remote",
    "tags/push",
    "pushTag",
    [{ name: "v-check", remote: "origin" }],
    { name: "v-check", remote: "origin" },
    () =>
      assert.equal(remote("rev-parse", "v-check"), git("rev-parse", "v-check")),
  );
  const tag = git("rev-parse", "v-check");
  await run(
    "delete local tag keeping remote tag",
    "tags/delete",
    "deleteTag",
    [{ name: "v-check", objectHash: tag, confirmed: true }],
    { name: "v-check", objectHash: tag, confirmed: true },
    () => {
      assert.equal(git("tag", "--list", "v-check"), "");
      assert.equal(remote("rev-parse", "v-check"), tag);
    },
  );
  await run(
    "push branch to disposable bare remote",
    "push",
    "push",
    ["origin", "main"],
    { remote: "origin", branch: "main" },
    () => assert.equal(remote("rev-parse", "main"), git("rev-parse", "HEAD")),
  );
  await run(
    "add second local remote",
    "remotes",
    "addRemote",
    ["other", bare],
    { name: "other", url: bare },
    () => assert.equal(git("remote", "get-url", "other"), bare),
  );
  remote("update-ref", "refs/heads/remote-side", tip);
  await run(
    "fetch new remote tracking branch",
    "fetch",
    "fetch",
    ["origin"],
    { remote: "origin" },
    () =>
      assert.equal(git("rev-parse", "refs/remotes/origin/remote-side"), tip),
  );
  put(f, "unstashed bytes\n");
  await run(
    "stash changed bytes",
    "stash",
    "stash",
    ["parity stash"],
    { message: "parity stash" },
    () => {
      assert.equal(bytes(f), "change one\n");
      assert.match(git("stash", "list"), /parity stash/);
    },
  );
  await run(
    "read stash patch",
    "stash/show",
    "stashShow",
    [0],
    { index: 0 },
    (v) => assert.match(v.diff, /\+unstashed bytes/),
  );
  await run(
    "apply stash without dropping",
    "stash/apply",
    "stashApply",
    [0],
    { index: 0 },
    () => {
      assert.equal(bytes(f), "unstashed bytes\n");
      assert.match(git("stash", "list"), /parity stash/);
    },
  );
  await run(
    "restore tracked path",
    "checkout",
    "checkout",
    [[f]],
    { files: [f] },
    () => assert.equal(bytes(f), "change one\n"),
  );
  await run(
    "pop stash and restore bytes",
    "stash/pop",
    "stashPop",
    [0],
    { index: 0 },
    () => {
      assert.equal(bytes(f), "unstashed bytes\n");
      assert.equal(git("stash", "list"), "");
    },
  );
  await run(
    "stash for drop",
    "stash",
    "stash",
    ["drop this"],
    { message: "drop this" },
    () => assert.match(git("stash", "list"), /drop this/),
  );
  await run("drop stash", "stash/drop", "stashDrop", [0], { index: 0 }, () =>
    assert.equal(git("stash", "list"), ""),
  );
  const before = git("rev-parse", "HEAD");
  await run(
    "revert commit",
    "revert",
    "revert",
    [before],
    { commit: before },
    () => {
      assert.equal(git("rev-parse", "HEAD^"), before);
      assert(!fs.existsSync(path.join(repo, "topic.txt")));
    },
  );
  await run(
    "hard reset specified commit",
    "reset",
    "reset",
    ["hard", main],
    { mode: "hard", commit: main },
    () => assert.equal(git("rev-parse", "HEAD"), main),
  );
  await run(
    "cherry-pick other change",
    "cherry-pick",
    "cherryPick",
    [[tip]],
    { commits: [tip] },
    () => assert.equal(git("show", "HEAD:topic.txt"), "from branch"),
  );
  const extraHead = git("rev-parse", "HEAD");
  const upstream = git(
    "commit-tree",
    git("rev-parse", "HEAD^{tree}"),
    "-p",
    extraHead,
    "-m",
    "upstream only",
  );
  git("push", "-q", "--force", "origin", upstream + ":refs/heads/main");
  await run(
    "pull a new upstream commit",
    "pull",
    "pull",
    ["origin", "main"],
    { remote: "origin", branch: "main" },
    () => assert.equal(git("rev-parse", "HEAD"), upstream),
  );
  git("switch", "-qc", "rebasing", extraHead);
  put("rebased.txt", "separate change\n");
  git("add", "rebased.txt");
  git("commit", "-qm", "reapplied");
  await run(
    "rebase divergent branch onto main",
    "rebase",
    "rebase",
    ["main"],
    { branch: "main" },
    () => {
      assert.equal(git("rev-parse", "HEAD^"), upstream);
      assert.equal(git("show", "HEAD:rebased.txt"), "separate change");
    },
  );
  git("switch", "-q", "main");
  const tagSpec = { name: "checkpoint", type: "lightweight" };
  await run(
    "create checkout target",
    "tags",
    "createTag",
    [tagSpec],
    tagSpec,
    () => assert.equal(git("rev-parse", "checkpoint"), upstream),
  );
  const checkSpec = {
    name: "checkpoint",
    objectHash: upstream,
    branch: "from-tag",
    confirmed: true,
  };
  await run(
    "check out tag as a new branch",
    "tags/checkout",
    "checkoutTag",
    [checkSpec],
    checkSpec,
    () => {
      assert.equal(git("branch", "--show-current"), "from-tag");
      assert.equal(git("rev-parse", "HEAD"), upstream);
    },
  );
  git("switch", "-q", "main");
  const linked = path.join(temp, "second worktree");
  const linkedInfo = await run(
    "create a linked worktree and registration",
    "worktrees/create",
    "createWorktree",
    [linked, "linked-copy"],
    { path: linked, branch: "linked-copy" },
    (v) => {
      assert.ok(v.id);
      assert.equal(
        call("git", ["branch", "--show-current"], linked),
        "linked-copy",
      );
      assert.equal(call("git", ["rev-parse", "HEAD"], linked), upstream);
    },
  );
  await run(
    "remove linked worktree and registration",
    "worktrees/remove",
    "removeWorktree",
    [linked],
    { path: linked, confirmed: true },
    (v) => {
      assert.ok(v.removedIds.includes(linkedInfo.id));
      assert.equal(fs.existsSync(linked), false);
    },
  );
  const name = "staged right.txt",
    next = "renamed only.txt";
  put(name, "old staged object\n");
  git("add", "--", name);
  put(name, "new working bytes\n");
  const preview = await run(
    "preview workspace file",
    "workspace-file/preview",
    "previewWorkspaceFile",
    [name],
    { path: name },
    (v) => {
      assert.ok(v.canModify);
      assert.ok(v.staged);
      assert.equal(v.path, name);
    },
  );
  await run(
    "rename only working bytes",
    "workspace-file",
    "mutateWorkspaceFile",
    [name, preview.token, "rename", next],
    { path: name, token: preview.token, action: "rename", name: next },
    (v) => {
      assert.equal(v.newPath, next);
      assert.equal(bytes(next), "new working bytes\n");
      assert.equal(git("show", ":" + name), "old staged object");
    },
  );
  const deletion = await run(
    "preview untracked file deletion",
    "delete-new-file/preview",
    "previewNewFileDeletion",
    [next],
    { path: next },
    (v) => assert.ok(v.token),
  );
  await run(
    "delete only previewed new file",
    "delete-new-file",
    "deleteNewFile",
    [next, deletion.token],
    { path: next, token: deletion.token },
    () => {
      assert(!fs.existsSync(path.join(repo, next)));
      assert.equal(git("show", ":" + name), "old staged object");
    },
  );
  git("rm", "--cached", "--", name);
  put(f, "discard tracked\n");
  put("untracked receipt.txt", "keep me\n");
  const discard = await run(
    "preview discard scope",
    "discard-changes/preview",
    "previewDiscardChanges",
    [],
    {},
    (v) => assert.ok(v.token),
  );
  await run(
    "discard tracked only, preserve untracked",
    "discard-changes",
    "discardChanges",
    [discard.token, "tracked"],
    { token: discard.token, scope: "tracked" },
    () => {
      assert.equal(bytes(f), "change one\n");
      assert.equal(bytes("untracked receipt.txt"), "keep me\n");
    },
  );
  // Inputs for rejected or interrupted operations are manufactured locally;
  // all operations with a receipt still travel through the original HTTP or new UI facade.
  fs.unlinkSync(path.join(repo, "untracked receipt.txt"));
  const checkedCommit = (file, value, message) => {
    put(file, value);
    git("add", "--", file);
    git("commit", "-qm", message);
    return git("rev-parse", "HEAD");
  };
  const mergeFile = "merge-state.txt";
  checkedCommit(mergeFile, "base\n", "conflict starting point");
  git("switch", "-qc", "incoming-side");
  const incoming = checkedCommit(mergeFile, "incoming\n", "incoming commit");
  git("switch", "-q", "main");
  const mergeHead = checkedCommit(mergeFile, "current\n", "current commit");
  function conflict() {
    assert.throws(() => git("merge", "--no-edit", "incoming-side"));
    assert.equal(git("rev-parse", "MERGE_HEAD"), incoming);
    assert.ok(git("ls-files", "-u").includes(mergeFile));
  }
  conflict();
  await run(
    "abort restores HEAD, index and current bytes",
    "conflicts/abort",
    "abortOperation",
    [],
    {},
    () => {
      assert.equal(git("rev-parse", "HEAD"), mergeHead);
      assert.equal(git("ls-files", "-u"), "");
      assert.equal(bytes(mergeFile), "current\n");
      assert(!fs.existsSync(path.join(repo, ".git", "MERGE_HEAD")));
    },
  );
  conflict();
  await run(
    "choose incoming whole-file conflict version",
    "conflicts/resolve-file",
    "resolveConflictFile",
    [mergeFile, "incoming"],
    { file: mergeFile, side: "incoming" },
    () => assert.equal(bytes(mergeFile), "incoming\n"),
  );
  await run(
    "abort after resolution preserves original committed state",
    "conflicts/abort",
    "abortOperation",
    [],
    {},
    () => assert.equal(bytes(mergeFile), "current\n"),
  );
  conflict();
  const { conflictBlocks } = require(path.join(cwd, "packages/domain/dist"));
  const block = conflictBlocks(bytes(mergeFile))[0];
  await run(
    "resolve selected marker block only",
    "conflicts/resolve-block",
    "resolveConflictBlock",
    [mergeFile, block.index, "incoming", block.raw],
    {
      file: mergeFile,
      index: block.index,
      choice: "incoming",
      expected: block.raw,
    },
    () => assert.equal(bytes(mergeFile), "incoming\n"),
  );
  await run(
    "stage real conflict result",
    "stage",
    "stage",
    [[mergeFile]],
    { files: [mergeFile] },
    () => assert.equal(git("ls-files", "-u"), ""),
  );
  await run(
    "continue resolved merge and preserve both parents",
    "conflicts/continue",
    "continueOperation",
    [],
    {},
    () => {
      assert.equal(git("log", "-1", "--format=%P"), mergeHead + " " + incoming);
      assert.equal(git("show", "HEAD:" + mergeFile), "incoming");
    },
  );
  git("switch", "-qc", "skip-during-rebase");
  checkedCommit(mergeFile, "skip patch\n", "skip this patch");
  git("switch", "-q", "main");
  const keep = checkedCommit(mergeFile, "keep upstream\n", "upstream wins");
  git("switch", "-q", "skip-during-rebase");
  assert.throws(() => git("rebase", "main"));
  await run(
    "skip pending conflicted rebase patch",
    "conflicts/skip",
    "skipOperation",
    [],
    {},
    () => {
      assert.equal(git("rev-parse", "HEAD"), keep);
      assert.equal(bytes(mergeFile), "keep upstream\n");
      assert.equal(git("ls-files", "-u"), "");
    },
  );
  const one = checkedCommit(mergeFile, "one\n", "first patch"),
    two = checkedCommit(mergeFile, "two\n", "second patch");
  const plan = await run(
    "preview two commits for interactive reordering",
    "interactive-rebase/preview",
    "previewRebase",
    [keep],
    { base: keep },
    (v) => {
      assert.ok(v.token);
      assert.equal(git("rev-parse", "HEAD"), two);
    },
  );
  const request = {
    base: keep,
    token: plan.token,
    entries: [
      { hash: two, action: "reword", message: "second first" },
      { hash: one, action: "pick" },
    ],
    acknowledgePublished: false,
  };
  await run(
    "start interactive rebase and stop at first conflict",
    "interactive-rebase",
    "startRebase",
    [request],
    request,
    (v) => {
      assert.deepEqual(v.state.conflicts, [mergeFile]);
      assert.ok(git("ls-files", "-u").includes(mergeFile));
    },
  );
  const inspectRebase = (label) =>
    run(
      label,
      "interactive-rebase/conflict",
      "rebaseConflict",
      [mergeFile],
      { path: mergeFile },
      (v) => assert.ok(v.token),
    );
  const firstConflict = await inspectRebase(
    "read first managed conflict snapshot",
  );
  const firstChoice = {
    path: mergeFile,
    token: firstConflict.token,
    choice: "content",
    content: "two\n",
  };
  await run(
    "resolve first managed conflict with explicit content",
    "interactive-rebase/resolve",
    "resolveRebaseConflict",
    [firstChoice],
    firstChoice,
    () => {
      assert.equal(bytes(mergeFile), "two\n");
      assert.equal(git("ls-files", "-u"), "");
    },
  );
  await run(
    "continue reordered rebase to next conflicting commit",
    "interactive-rebase/control",
    "controlRebase",
    ["continue"],
    { action: "continue" },
    (v) => assert.deepEqual(v.state.conflicts, [mergeFile]),
  );
  const nextConflict = await inspectRebase(
      "read second managed conflict snapshot",
    ),
    nextChoice = {
      path: mergeFile,
      token: nextConflict.token,
      choice: "theirs",
    };
  await run(
    "resolve second managed conflict using incoming version",
    "interactive-rebase/resolve",
    "resolveRebaseConflict",
    [nextChoice],
    nextChoice,
    () => assert.equal(git("show", ":" + mergeFile), "one"),
  );
  await run(
    "complete reordered rebase and preserve upstream branch",
    "interactive-rebase/control",
    "controlRebase",
    ["continue"],
    { action: "continue" },
    (v) => {
      assert.equal(v.state.active, false);
      assert.equal(git("show", "HEAD:" + mergeFile), "one");
      assert.equal(git("rev-parse", "main"), keep);
      assert.equal(
        git("log", "-2", "--format=%s"),
        "first patch\nsecond first",
      );
    },
  );
  const diffName = "partial-range.txt",
    baseLines = Array.from({ length: 26 }, (_, i) => "line " + i),
    edited = [...baseLines];
  checkedCommit(diffName, baseLines.join("\n") + "\n", "partial diff fixture");
  edited[0] = "first selected";
  edited[25] = "last stays outside";
  put(diffName, edited.join("\n") + "\n");
  const edit =
    kind === "legacy"
      ? await actual(
          "/repositories/" +
            id +
            "/diff?" +
            new URLSearchParams({ file: diffName, editable: "true" }),
          undefined,
          "GET",
        )
      : await repoApi.diff(id, { file: diffName, editable: true });
  assert.ok(edit.revision);
  const selection = {
    file: diffName,
    action: "stage",
    revision: edit.revision,
    selection: { hunks: [0] },
  };
  await run(
    "stage only first of two distant hunks",
    "partial-diff",
    "partialDiff",
    [selection],
    selection,
    () => {
      const index = git("show", ":" + diffName);
      assert(index.includes("first selected"));
      assert(!index.includes("last stays outside"));
      assert(bytes(diffName).includes("last stays outside"));
    },
  );
  git("restore", "--staged", "--worktree", "--", diffName);
  const nested = path.join(repo, "logs[local]");
  fs.mkdirSync(nested);
  call("git", ["init", "-qb", "main"], nested);
  fs.writeFileSync(path.join(nested, "keep"), "not deleted");
  call("git", ["add", "keep"], nested);
  call(
    "git",
    [
      "-c",
      "user.name=Nested",
      "-c",
      "user.email=n@invalid",
      "commit",
      "-qm",
      "nested",
    ],
    nested,
  );
  await run(
    "ignore nested directory while retaining data",
    "ignore-directory",
    "ignoreDirectory",
    ["logs[local]/"],
    { path: "logs[local]/" },
    () => {
      assert.equal(git("check-ignore", "logs[local]/keep"), "logs[local]/keep");
      assert.equal(
        fs.readFileSync(path.join(nested, "keep"), "utf8"),
        "not deleted",
      );
    },
  );
  fs.rmSync(nested, { recursive: true, force: true });
  const shallow = path.join(temp, "shallow");
  fs.rmSync(shallow, { recursive: true, force: true });
  call(
    "git",
    [
      "clone",
      "-q",
      "--depth",
      "1",
      "-b",
      "main",
      pathToFileURL(bare).href,
      shallow,
    ],
    temp,
  );
  const sh = (...args) => call("git", args, shallow);
  assert.equal(sh("rev-parse", "--is-shallow-repository"), "true");
  const shallowId = (
    kind === "legacy"
      ? await actual("/repositories", { source: "local", path: shallow })
      : await repoApi.addLocal(shallow)
  ).id;
  const shallowHead = sh("rev-parse", "HEAD");
  await run(
    "deepen registered shallow clone through local remote",
    "history/deepen",
    "deepen",
    ["origin"],
    { remote: "origin" },
    () => {
      assert.equal(sh("rev-parse", "--is-shallow-repository"), "false");
      assert.equal(sh("rev-parse", "HEAD"), shallowHead);
      assert.equal(
        sh("rev-list", "--count", "HEAD"),
        remote("rev-list", "--count", "main"),
      );
    },
    shallowId,
  );
  git("submodule", "add", "-q", bare, "modules/demo");
  git("commit", "-qm", "add submodule");
  const sub = path.join(repo, "modules/demo"),
    subHead = call("git", ["rev-parse", "HEAD"], sub);
  git("submodule", "deinit", "-f", "--", "modules/demo");
  assert(!fs.existsSync(path.join(sub, ".git")));
  await run(
    "initialize deinitialized submodule at pinned commit",
    "submodules",
    "submodules",
    ["update"],
    { action: "update" },
    () => {
      assert.equal(call("git", ["rev-parse", "HEAD"], sub), subHead);
      assert.equal(
        git("ls-files", "--stage", "modules/demo").split(" ")[1],
        subHead,
      );
    },
  );
  await run(
    "open initialized submodule as repository",
    "submodules/open",
    "openSubmodule",
    ["modules/demo"],
    { path: "modules/demo" },
    (v) => {
      assert.ok(v.id);
      assert.equal(fs.realpathSync(v.path), sub);
      assert.equal(call("git", ["rev-parse", "HEAD"], v.path), subHead);
    },
  );
  if (server) {
    await trace.close();
    trace = null;
    await server.close();
    server = null;
  }
}
(async () => {
  Object.assign(process.env, {
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: path.join(temp, "global.gitconfig"),
    GIT_TERMINAL_PROMPT: "0",
    GIT_AUTHOR_DATE: "2026-01-02T03:04:05Z",
    GIT_COMMITTER_DATE: "2026-01-02T03:04:05Z",
    GIT_EDITOR: "true",
    GIT_MERGE_AUTOEDIT: "no",
    ALUNE_DATA_DIR: path.join(temp, "old"),
  });
  call(
    "git",
    [
      "config",
      "--file",
      process.env.GIT_CONFIG_GLOBAL,
      "protocol.file.allow",
      "always",
    ],
    temp,
  );
  await run("legacy");
  await run("agent");
  assert.equal(rows.length, original.size);
  result.outcome = "passed";
  console.log(
    JSON.stringify({
      passed: rows.length,
      routes: new Set(rows.map((r) => r.route)).size,
    }),
  );
})()
  .catch((e) => {
    result.outcome = "failed";
    result.reason = e.message.replaceAll(temp, "<fixture>");
    console.error(result.reason);
    process.exitCode = 1;
  })
  .finally(async () => {
    await trace?.close();
    client?.close();
    await host?.close();
    await server?.close();
    fs.writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
    fs.rmSync(temp, { recursive: true, force: true });
  });
