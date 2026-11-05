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
    fs.mkdtempSync(path.join(os.tmpdir(), "alune-p7-lfs-")),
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
  provision(process.argv[2]);
  remote = await openRemoteAgent(c, policy);
  const { resource } = await remote.registerRepository(repo);
  const git = (...args) =>
    execFileSync("git", ["-C", repo, ...args], {
      encoding: "utf8",
      stdio: "pipe",
    }).trim();
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@invalid");
  git("lfs", "install", "--local");
  git("lfs", "track", "*.png");
  const keyfile = path.join(tmp, "temporary-signing-key");
  execFileSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-f", keyfile], {
    stdio: "pipe",
  });
  git("config", "gpg.format", "ssh");
  git("config", "user.signingkey", keyfile);
  git("config", "commit.gpgsign", "true");
  const trust = path.join(tmp, "allowed");
  fs.writeFileSync(
    trust,
    "fixture@invalid " +
      fs.readFileSync(keyfile + ".pub", "utf8").trim() +
      "\n",
  );
  git("config", "gpg.ssh.allowedSignersFile", trust);
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  fs.writeFileSync(path.join(repo, "image.png"), png);
  const write = async (kind, args) => {
    const intent = { resource, kind, args };
    return remote.writeRepository({
      ...intent,
      revision: await remote.prepareRepositoryWrite(intent),
      operationId: randomUUID(),
    });
  };
  await write("stage", [[".gitattributes", "image.png"]]);
  await write("commit", ["signed LFS fixture"]);
  const hash = git("rev-parse", "HEAD");
  assert.equal(
    (await remote.readRepository(resource, "signatures", { hashes: [hash] }))[0]
      .status,
    "valid",
  );
  assert(
    git("show", "HEAD:image.png").startsWith(
      "version https://git-lfs.github.com/",
    ),
  );
  const bare = path.join(tmp, "bare.git");
  git("init", "--bare", "-b", "main", bare);
  git("remote", "add", "origin", bare);
  await write("push", ["origin", "main", true]);
  const clone = path.join(tmp, "clone");
  git("clone", "-b", "main", bare, clone);
  git("-C", clone, "lfs", "install", "--local");
  git("-C", clone, "lfs", "pull");
  assert.deepEqual(fs.readFileSync(path.join(clone, "image.png")), png);
  const image = await remote.readRepository(resource, "diffImage", {
    file: "image.png",
    commit: hash,
    side: "after",
  });
  assert.deepEqual(Buffer.from(image.content, "base64"), png);
  console.log(
    JSON.stringify({
      target: process.platform + "-" + process.arch,
      signedCommitVerified: true,
      lfsPointerAndObject: true,
      agentPush: true,
      clonedObjectMatches: true,
      agentPreviewMatches: true,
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
