const root = process.cwd(),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { randomUUID, createHash } = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  assert = require("node:assert/strict"),
  { setTimeout: delay } = require("node:timers/promises");
const { forwardingSSH } = require(
    root + "/packages/ssh-client/tests/helpers/proxy-fixture.cjs",
  ),
  { openRemoteAgent, spawnAgent } = require(
    root + "/packages/agent-client/dist/node",
  );
const tmp = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "alune-p7-upgrade-")),
  ),
  data = path.join(tmp, "local"),
  home = path.join(tmp, "remote"),
  repo = path.join(tmp, "repo");
let peer, local, remote;
(async () => {
  fs.mkdirSync(home);
  fs.mkdirSync(repo);
  execFileSync("git", ["init", "-b", "main", repo], { stdio: "pipe" });
  const password = randomUUID();
  peer = await forwardingSSH({
    password,
    cwd: home,
    environment: { ALUNE_AGENT_DATA_DIR: path.join(tmp, "state") },
  });
  local = spawnAgent(process.execPath, [
    root + "/packages/agent/tests/settings-fixture.cjs",
    data,
  ]);
  const c = local.client;
  await c.initialize();
  const profile = (
    await c.saveHostProfile(
      null,
      {
        name: "upgrade",
        host: "127.0.0.1",
        port: peer.port,
        username: "demo",
        authType: "password",
        password,
        privateKeyPath: null,
      },
      (await c.listHostProfiles()).revision,
    )
  ).hosts[0];
  const policy = {
    hostId: profile.id,
    hostKey: createHash("sha256")
      .update(Buffer.from(peer.publicKey, "base64"))
      .digest("hex"),
    install: true,
  };
  const provision = (pkg) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [root + "/scripts/agent/ssh-bundle.mjs", pkg, data],
        { encoding: "utf8" },
      ),
    ).sha256;
  const first = provision(process.argv[2]);
  remote = await openRemoteAgent(c, policy);
  const one = await remote.registerRepository(repo),
    identity = remote.initialized.agentId;
  remote.close();
  while (
    fs
      .readdirSync(path.join(home, ".alune-ssh"))
      .some((n) => n.startsWith("run-"))
  )
    await delay(50);
  const second = provision(process.argv[3]);
  assert.notEqual(first, second);
  await assert.rejects(
    openRemoteAgent(c, { ...policy, install: false }),
    /explicit upgrade/,
  );
  remote = await openRemoteAgent(c, policy);
  assert.equal(remote.initialized.agentId, identity);
  assert.deepEqual((await remote.listRepositories())[0].resource, one.resource);
  console.log(
    JSON.stringify({
      target: process.platform + "-" + process.arch,
      first,
      second,
      requiresExplicitUpgrade: true,
      preservedIdentity: true,
      preservedRegistration: true,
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
    await delay(300);
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8 });
  });
