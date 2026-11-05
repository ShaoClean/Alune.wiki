const root = process.cwd(),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  net = require("node:net"),
  { once } = require("node:events"),
  { execFileSync } = require("node:child_process"),
  { randomUUID, createHash } = require("node:crypto"),
  assert = require("node:assert/strict"),
  { setTimeout: delay } = require("node:timers/promises");
const { forwardingSSH } = require(
    root + "/packages/ssh-client/tests/helpers/proxy-fixture.cjs",
  ),
  { openRemoteAgent, spawnAgent } = require(
    root + "/packages/agent-client/dist/node",
  );
const tmp = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "alune-p7-faults-")),
  ),
  bin = path.join(tmp, "no-git"),
  home = path.join(tmp, "login"),
  data = path.join(tmp, "local"),
  remoteData = path.join(tmp, "remote");
const key = randomUUID();
let peer,
  local,
  gate,
  remote,
  frozen = false;
const sockets = new Set();
(async () => {
  fs.mkdirSync(bin);
  fs.mkdirSync(home);
  for (const name of [
    "sh",
    "uname",
    "cat",
    "mkdir",
    "rm",
    "mv",
    "tar",
    "shasum",
    "sha256sum",
  ]) {
    const command = ["/bin/", "/usr/bin/", "/opt/homebrew/bin/"]
      .map((p) => p + name)
      .find(fs.existsSync);
    if (command) fs.symlinkSync(command, path.join(bin, name));
  }
  const probe = path.join(tmp, "probe.cjs"),
    pidfile = path.join(tmp, "agent.pid");
  fs.writeFileSync(
    probe,
    'if(process.argv[2]==="serve-remote")require("node:fs").writeFileSync(' +
      JSON.stringify(pidfile) +
      ",String(process.pid));",
  );
  peer = await forwardingSSH({
    password: key,
    cwd: home,
    environment: {
      PATH: bin,
      ALUNE_AGENT_DATA_DIR: remoteData,
      NODE_OPTIONS: "--require " + JSON.stringify(probe),
    },
  });
  gate = net.createServer((a) => {
    const b = net.connect(peer.port, "127.0.0.1");
    sockets.add(a);
    sockets.add(b);
    a.on("data", (d) => {
      if (!frozen) b.write(d);
    });
    b.on("data", (d) => {
      if (!frozen) a.write(d);
    });
    a.on("error", () => {});
    b.on("error", () => {});
    a.on("close", () => {
      sockets.delete(a);
      b.destroy();
    });
    b.on("close", () => {
      sockets.delete(b);
      a.destroy();
    });
  });
  gate.listen(0, "127.0.0.1");
  await once(gate, "listening");
  local = spawnAgent(process.execPath, [
    root + "/packages/agent/tests/settings-fixture.cjs",
    data,
  ]);
  const c = local.client;
  await c.initialize();
  execFileSync(process.execPath, [
    root + "/scripts/agent/ssh-bundle.mjs",
    process.argv[2],
    data,
  ]);
  const p = {
    name: "fault-test",
    host: "127.0.0.1",
    port: gate.address().port,
    username: "fixture",
    privateKeyPath: null,
    authType: "password",
    password: key,
  };
  const profile = (
    await c.saveHostProfile(null, p, (await c.listHostProfiles()).revision)
  ).hosts[0];
  const policy = {
    hostId: profile.id,
    hostKey: createHash("sha256")
      .update(Buffer.from(peer.publicKey, "base64"))
      .digest("hex"),
    install: true,
  };
  remote = await openRemoteAgent(c, policy);
  const owner = remote.initialized.agentId;
  const status = (await c.request("hosts.catalog")).hosts[0];
  assert.equal(status.sshConnected, true);
  assert.equal(status.gitAvailable, false);
  assert.equal((await remote.health()).status, "ok");
  const ended = new Promise((resolve) => remote.onClose(resolve));
  const pid = Number(fs.readFileSync(pidfile, "utf8"));
  assert(Number.isSafeInteger(pid) && pid > 1);
  process.kill(pid, "SIGKILL");
  await ended;
  assert.equal((await c.request("hosts.catalog")).hosts[0].state, "offline");
  for (
    let i = 0;
    i < 150 &&
    fs
      .readdirSync(path.join(home, ".alune-ssh"))
      .some((s) => s.startsWith("run-"));
    i++
  )
    await delay(25);
  remote = await openRemoteAgent(c, { ...policy, install: false });
  assert.equal(remote.initialized.agentId, owner);
  const lost = new Promise((resolve) => remote.onClose(resolve));
  const start = Date.now();
  frozen = true;
  await lost;
  const elapsed = Date.now() - start;
  assert(elapsed > 15000 && elapsed < 100000);
  assert.equal((await c.request("hosts.catalog")).hosts[0].state, "offline");
  console.log(
    JSON.stringify({
      target: process.platform + "-" + process.arch,
      noGit: true,
      crashOffline: true,
      reconnectedSameIdentity: true,
      blackholeDetectedMs: elapsed,
    }),
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    frozen = false;
    remote?.close();
    await local?.close();
    for (const s of sockets) s.destroy();
    gate?.close();
    peer?.close();
    await delay(300);
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  });
