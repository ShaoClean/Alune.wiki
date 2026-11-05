const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process"),
  { randomUUID, createHash } = require("node:crypto"),
  assert = require("node:assert/strict");
const root = process.cwd(),
  scratch = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "p7-measure-")),
  ),
  repo = path.join(scratch, "repo"),
  home = path.join(scratch, "login"),
  data = path.join(scratch, "local");
const old = process.env.ALUNE_BASELINE_SOURCE_ROOT;
if (!old)
  throw Error(
    "Set ALUNE_BASELINE_SOURCE_ROOT to the compiled frozen baseline checkout",
  );

const { spawnAgent, openRemoteAgent } = require(
  root + "/packages/agent-client/dist/node",
);
const { forwardingSSH } = require(
  root + "/packages/ssh-client/tests/helpers/proxy-fixture.cjs",
);
const serverOptions = {
  cwd: home,
  password: randomUUID(),
  environment: { ALUNE_AGENT_DATA_DIR: path.join(scratch, "remote") },
};
let server, child, app;
async function run() {
  fs.mkdirSync(repo);
  fs.mkdirSync(home);
  const git = (...args) =>
    execFileSync("git", ["-C", repo, ...args], { stdio: "pipe" });
  git("init", "-b", "main");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@invalid");
  git("config", "commit.gpgsign", "false");
  for (let j = 0; j < 25; j++) {
    fs.writeFileSync(path.join(repo, "f"), "hello " + j);
    git("add", "f");
    git("commit", "-qm", "fixture " + j);
  }
  server = await forwardingSSH(serverOptions);
  child = spawnAgent(process.execPath, [
    root + "/packages/agent/tests/settings-fixture.cjs",
    data,
  ]);
  const local = child.client;
  await local.initialize();
  execFileSync(process.execPath, [
    root + "/scripts/agent/ssh-bundle.mjs",
    process.argv[2],
    data,
  ]);
  const host = {
    name: "measurement",
    host: "127.0.0.1",
    port: server.port,
    username: "fixture",
    authType: "password",
    password: serverOptions.password,
    privateKeyPath: null,
  };
  const { hosts } = await local.saveHostProfile(
    null,
    host,
    (await local.listHostProfiles()).revision,
  );
  const policy = {
    hostId: hosts[0].id,
    hostKey: createHash("sha256")
      .update(Buffer.from(server.publicKey, "base64"))
      .digest("hex"),
    install: true,
  };
  const b = await openRemoteAgent(local, policy);
  const { resource } = await b.registerRepository(repo);
  b.close();
  async function disposed() {
    for (let i = 0; i < 300; i++) {
      if (
        !fs
          .readdirSync(path.join(home, ".alune-ssh"))
          .some((n) => n.startsWith("run-"))
      )
        return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw Error("Run did not close");
  }
  await disposed();
  process.env.ALUNE_DATA_DIR = path.join(scratch, "old-server");
  const token = randomUUID();
  app = await require(old + "/apps/server/dist/bootstrap").startServer({
    port: 0,
    host: "127.0.0.1",
    token,
    webRoot: root + "/apps/web/dist",
  });
  const conn = app.get(
    require(old + "/apps/server/dist/connection/connection.service")
      .ConnectionService,
  );
  const base = app.getHttpServer().address().port;
  const legacyRepo = app.get(
    require(old + "/apps/server/dist/repository/repository.service")
      .RepositoryService,
  );
  const readPage = (id) =>
    new Promise((resolve, reject) => {
      const req = require("node:http").get(
        "http://127.0.0.1:" +
          base +
          "/api/repositories/" +
          id +
          "/log?count=20",
        { headers: { Authorization: "Bearer " + token } },
        (res) => {
          let output = "";
          res.setEncoding("utf8");
          res.on("data", (c) => (output += c));
          res.on("end", () => {
            try {
              assert.equal(res.statusCode, 200);
              resolve(JSON.parse(output));
            } catch (e) {
              reject(e);
            }
          });
        },
      );
      req.on("error", reject);
    });
  const results = {
    legacy: { connect: [], first: [], warm: [] },
    agent: { connect: [], first: [], warm: [] },
  };
  for (let i = 0; i < 20; i++) {
    for (const mode of i % 2 ? ["agent", "legacy"] : ["legacy", "agent"]) {
      let read, close;
      let t = performance.now();
      if (mode === "agent") {
        const a = await openRemoteAgent(local, { ...policy, install: false });
        read = () => a.readRepository(resource, "log", { count: 20 });
        close = async () => {
          a.close();
          await disposed();
        };
      } else {
        const config = await conn.create(host);
        const repository = await legacyRepo.add(config.id, repo);
        t = performance.now();
        await conn.ensureConnected(config.id);
        read = () => readPage(repository.id);
        close = async () => {
          await legacyRepo.delete(repository.id);
          await conn.delete(config.id);
        };
      }
      results[mode].connect.push(performance.now() - t);
      for (const key of ["first", "warm"]) {
        t = performance.now();
        const r = await read();
        results[mode][key].push(performance.now() - t);
        assert.equal(r.commits.length, 20);
      }
      await close();
    }
  }
  const summary = {};
  for (const [mode, metrics] of Object.entries(results)) {
    summary[mode] = {};
    for (const [key, a] of Object.entries(metrics)) {
      const n = [...a].sort((x, y) => x - y);
      summary[mode][key] = { p50: n[9], p95: n[18] };
    }
  }
  console.log(
    JSON.stringify({
      platform: process.platform + "-" + process.arch,
      scenario:
        "25 commits; log page 20; loopback SSH; 20 alternating new sessions per path; first and second read; setup separately (including verified Agent startup and catalog resync)",
      summary,
      results,
    }),
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await app?.close();
    await child?.close();
    server?.close();
    fs.rmSync(scratch, { recursive: true, force: true });
  });
