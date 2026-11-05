const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { randomUUID, createHash } = require("node:crypto"),
  assert = require("node:assert/strict"),
  { execFileSync } = require("node:child_process");
const root = process.cwd(),
  tmp = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "alune-p7-legacy-")),
  ),
  data = path.join(tmp, "local"),
  home = path.join(tmp, "login"),
  repo = path.join(tmp, "repository"),
  linked = path.join(tmp, "linked");
const { forwardingSSH } = require(
    root + "/packages/ssh-client/tests/helpers/proxy-fixture.cjs",
  ),
  { spawnAgent, openRemoteAgent, openLegacyRepository } = require(
    root + "/packages/agent-client/dist/node",
  ),
  { makeLegacy } = require(root + "/packages/agent/tests/legacy-fixture.cjs"),
  { loadIdentity } = require(root + "/packages/agent/dist/adapters/identity"),
  { AgentState } = require(root + "/packages/agent/dist/adapters/sqlite/state"),
  { importLegacyState } = require(
    root + "/packages/agent/dist/modules/migration/legacy",
  );
let local, remote, peer;
(async () => {
  fs.mkdirSync(home);
  fs.mkdirSync(repo);
  const git = (...a) =>
    execFileSync("git", ["-C", repo, ...a], { stdio: "pipe" });
  git("init", "-b", "main");
  git("config", "commit.gpgSign", "false");
  fs.writeFileSync(path.join(repo, "file"), "ok");
  git("add", "file");
  git(
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=fixture@invalid",
    "commit",
    "-m",
    "base",
  );
  git("worktree", "add", "-b", "linked", linked);
  git("remote", "add", "origin", "https://fixture.invalid/team/repo.git");
  peer = await forwardingSSH({
    cwd: home,
    password: "fixture-ssh-password",
    environment: { ALUNE_AGENT_DATA_DIR: path.join(tmp, "remote") },
  });
  const legacy = makeLegacy(tmp),
    DB = require(root + "/node_modules/better-sqlite3"),
    db = new DB(path.join(legacy.source, "alune.db"));
  db.prepare("UPDATE connections SET host=?,port=? WHERE id=?").run(
    "127.0.0.1",
    peer.port,
    legacy.hostId,
  );
  db.prepare(
    "UPDATE repositories SET path=?,worktree_kind='linked' WHERE id=?",
  ).run(linked, legacy.repoId);
  db.close();
  const state = await AgentState.open(data, await loadIdentity(data));
  try {
    await importLegacyState(state, legacy.source, {
      secretOptions: { backend: "file" },
    });
  } finally {
    await state.close();
  }
  local = spawnAgent(process.execPath, [
    root + "/packages/agent/tests/settings-fixture.cjs",
    data,
  ]);
  const c = local.client;
  await c.initialize();
  const proxy = await c.getProxySettings();
  await c.saveProxySettings({
    ...proxy,
    enabled: false,
    authEnabled: false,
    credentials: { action: "clear" },
  });
  execFileSync(process.execPath, [
    root + "/scripts/agent/ssh-bundle.mjs",
    process.argv[2],
    data,
  ]);
  remote = await openRemoteAgent(c, {
    hostId: legacy.hostId,
    hostKey: createHash("sha256")
      .update(Buffer.from(peer.publicKey, "base64"))
      .digest("hex"),
    install: true,
  });
  const opened = await openLegacyRepository(
    c,
    remote,
    legacy.hostId,
    legacy.repoId,
  );
  assert.equal(opened.worktreeKind, "linked");
  assert.equal(
    (await remote.readRepository(opened.resource, "file", { path: "file" }))
      .content,
    "ok",
  );
  const alias = await c.request("hosts.bindRepository", {
    resource: opened.resource,
  });
  assert.equal(alias.id, legacy.repoId);
  assert.equal(alias.pinned, true);
  assert.equal((await c.listRepositories()).length, 2);
  const list = await c.collaboration("reviews.remotes", {
    resource: alias.resource,
  });
  assert.equal(list[0].selection.tokenId, legacy.tokenId);
  assert.equal((await remote.listAccessTokens()).tokens.length, 0);
  console.log(
    JSON.stringify({
      legacyIdAndPinRetained: true,
      linkedWorktreeOpened: true,
      existingTokenBindingRetained: true,
      noDuplicateAlias: true,
    }),
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    remote?.close();
    await local?.close();
    peer?.close();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8 });
  });
