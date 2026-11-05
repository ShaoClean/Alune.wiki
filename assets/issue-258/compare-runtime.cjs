// Compare readiness, cancel during real Git HTTP I/O, and terminal close impact.
// Only loopback peers and disposable data are used; no write is retried.
const fs = require("node:fs"),
  p = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict"),
  http = require("node:http");
const { randomUUID } = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  { pathToFileURL } = require("node:url");
const [frozen, out] = process.argv.slice(2),
  cwd = process.cwd(),
  tmp = fs.realpathSync.native(
    fs.mkdtempSync(p.join(os.tmpdir(), "alune-p9-lifecycle-")),
  ),
  repo = p.join(tmp, "repo");
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const rows = [],
  expected = new Map(),
  observed = new Map(),
  bearer = randomUUID();
let server, host, client, native, trace, socket;
let opened = 0,
  ended = 0;
const upstream = http.createServer((req, res) => {
  opened++;
  res.on("close", () => ended++);
});
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(test, description) {
  const end = Date.now() + 15000;
  while (!(await test())) {
    if (Date.now() > end) throw Error(description);
    await pause(35);
  }
}
(async () => {
  Object.assign(process.env, {
    ALUNE_DATA_DIR: p.join(tmp, "original"),
    GIT_CONFIG_GLOBAL: p.join(tmp, "global"),
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_TERMINAL_PROMPT: "0",
    SHELL: "/bin/sh",
  });
  await new Promise((ok) => upstream.listen(0, "127.0.0.1", ok));
  fs.mkdirSync(repo);
  const git = (...a) =>
    execFileSync("git", ["-C", repo, ...a], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  git("init", "-qb", "main");
  git("config", "user.name", "Runtime");
  git("config", "user.email", "fixture@invalid");
  fs.writeFileSync(p.join(repo, "marker"), "unchanged\n");
  git("add", ".");
  git("commit", "-qm", "base");
  git(
    "remote",
    "add",
    "origin",
    "http://127.0.0.1:" + upstream.address().port + "/paused.git",
  );
  server = await require(
    p.join(frozen, "apps/server/dist/bootstrap"),
  ).startServer({
    port: 0,
    host: "127.0.0.1",
    token: bearer,
    webRoot: tmp,
    desktop: true,
  });
  const origin = await server.getUrl(),
    req = async (verb, route, body) => {
      const response = await fetch(origin + "/api" + route, {
        method: verb,
        headers: {
          Authorization: "Bearer " + bearer,
          "content-type": "application/json",
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const text = await response.text();
      if (!response.ok) throw Error(route + " HTTP " + response.status);
      if (!text) return null;
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    };
  const oldId = (
    await req("POST", "/repositories", { source: "local", path: repo })
  ).id;
  const pkg = process.env.ALUNE_BENCH_PACKAGE || p.join(cwd, "apps/desktop/dist/agent-runtime"),
    manifest = require(p.join(pkg, "manifest.json"));
  assert.equal(manifest.sourceSha, sha);
  assert.equal(manifest.dirty, false);
  const { superviseUiAgent, AgentClient, frameTransport } = require(
    p.join(cwd, "packages/agent-client/dist/node"),
  );
  host = await superviseUiAgent(
    p.join(
      pkg,
      process.platform === "win32" ? "runtime/node.exe" : "runtime/bin/node",
    ),
    p.join(pkg, "node_modules/@alune/agent/bin/alune-agent.cjs"),
    p.join(tmp, "candidate"),
    manifest.version,
  );
  client = new AgentClient(frameTransport(await host.open("workspace")));
  native = new AgentClient(frameTransport(await host.open("native")));
  await Promise.all([client.initialize(), native.initialize()]);
  const { installWorkspaceAgent } = await import(
    pathToFileURL(p.join(cwd, "apps/web/src/api/agent-workspace.ts"))
  );
  await installWorkspaceAgent(client);
  const { gitApi: g, repositoryApi: r } = await import(
    pathToFileURL(p.join(cwd, "apps/web/src/api/index.ts"))
  );
  const { id: newId } = await r.addLocal(repo);
  trace = await require("./frozen-method-trace.cjs")(
    frozen,
    process.env.ALUNE_P0_LEDGER,
  );
  const before = () => [
    git("rev-parse", "HEAD"),
    git("for-each-ref", "--format=%(refname) %(objectname)"),
    git("ls-files", "--stage"),
    git("status", "--porcelain"),
    fs.readFileSync(p.join(repo, "marker"), "utf8"),
  ];
  const state = before();
  for (const legacy of [true, false]) {
    const id = legacy ? oldId : newId;
    const check = async (scenario, route, fd) => {
      if (legacy) await trace.begin();
      const facts = await fd();
      if (legacy) {
        observed.set(scenario, await trace.finish());
        expected.set(scenario, facts);
      } else {
        assert.deepEqual(facts, expected.get(scenario));
        rows.push({
          scenario,
          route,
          result: "equal",
          projection: facts,
          observedFrozenMethods: observed.get(scenario),
        });
      }
    };
    await check("authenticated application readiness", "GET /", async () => {
      if (legacy) assert.equal(await req("GET", "/"), "Hello World!");
      else {
        const health = await client.health();
        assert.equal(health.status, "ok");
        assert.equal(health.agentId, client.initialized.agentId);
      }
      return {
        ready: true,
        scope:
          "readiness only: legacy text response and negotiated Agent health are distinct wire formats",
      };
    });
    let fetch, err;
    const prior = opened,
      closed = ended;
    try {
      fetch = (
        legacy
          ? req("POST", "/repositories/" + id + "/fetch", { remote: "origin" })
          : g.fetch(id, "origin")
      ).then(
        () => false,
        (e) => {
          err = e;
          return true;
        },
      );
      await until(
        () => opened > prior,
        "Git request did not reach loopback HTTP",
      );
      const active = legacy
        ? await req("GET", "/repositories/" + id + "/operation")
        : await g.operation(id);
      assert.equal(active.kind, "fetch");
      await check(
        "cancel a pending Git fetch without changing refs or index",
        "POST /repositories/:id/operation/cancel",
        async () => {
          if (legacy)
            await req("POST", "/repositories/" + id + "/operation/cancel", {});
          else {
            assert.ok(active.operationId);
            await g.cancel(id, active.operationId);
          }
          await until(
            () => ended > closed,
            "upstream connection not closed on cancellation",
          );
          assert.equal(await fetch, true);
          assert.ok(err);
          await until(
            async () =>
              !(legacy
                ? await req("GET", "/repositories/" + id + "/operation")
                : await g.operation(id)),
            "Git operation stayed active",
          );
          assert.deepEqual(before(), state);
          return {
            started: true,
            cancelled: true,
            remoteConnectionClosed: true,
            stateUnchanged: true,
          };
        },
      );
    } finally {
      upstream.closeAllConnections();
      await fetch?.catch(() => {});
    }
    const sessionId = randomUUID(),
      states = new Map();
    let off;
    if (legacy) {
      assert.equal(
        require(p.join(frozen, "package-lock.json")).packages[
          "node_modules/socket.io-client"
        ].version,
        require(p.join(cwd, "node_modules/socket.io-client/package.json"))
          .version,
      );
      socket = require(p.join(cwd, "node_modules/socket.io-client")).io(
        origin + "/terminal",
        {
          transports: ["websocket"],
          reconnection: false,
          extraHeaders: { Authorization: "Bearer " + bearer },
        },
      );
      socket.on("terminal:state", (v) => states.set(v.id, v));
      socket.on("terminal:output", (v) =>
        socket.emit("terminal:ack", {
          sessionId: v.sessionId,
          sequence: v.sequence,
        }),
      );
      await new Promise((ok, fail) => {
        socket.once("connect", ok);
        socket.once("connect_error", fail);
      });
      const reply = await socket.timeout(10000).emitWithAck("terminal:create", {
        requestId: sessionId,
        repositoryId: id,
        cols: 80,
        rows: 24,
      });
      assert.equal(reply.ok, true, reply.error);
    } else {
      await client.subscribe([
        "terminal:state",
        "terminal:output",
        "terminal:removed",
      ]);
      off = client.onEvent(({ type, payload }) => {
        if (type === "terminal:state") states.set(payload.id, payload);
        if (type === "terminal:output")
          void client
            .request("terminals.ack", {
              sessionId: payload.sessionId,
              sequence: payload.sequence,
            })
            .catch(() => {});
      });
      await client.request("terminals.create", {
        requestId: sessionId,
        resource: { agentId: client.initialized.agentId, resourceId: id },
        cols: 80,
        rows: 24,
      });
    }
    try {
      await until(
        () => states.get(sessionId)?.state === "running",
        "PTY did not start",
      );
      await check(
        "desktop impact includes the actual running local shell and empties after confirmed close",
        "GET /terminals/impact",
        async () => {
          const impact = () =>
            legacy
              ? req("GET", "/terminals/impact?repositoryId=" + id)
              : native.request("desktop.terminals.impact", {});
          const list = await impact();
          assert.equal(list.length, 1);
          const item = list[0];
          assert.equal(item.id, sessionId);
          assert.equal(item.repositoryId, id);
          assert.equal(item.state, "running");
          assert.equal(item.initialPath, repo);
          if (legacy) {
            const closed = await socket
              .timeout(10000)
              .emitWithAck("terminal:close", { sessionId, confirmed: true });
            assert.equal(closed.ok, true, closed.error);
          } else await native.request("desktop.terminals.remove", [item.id]);
          await until(
            async () => (await impact()).length === 0,
            "PTY remained after confirmed close",
          );
          return {
            location: item.environment,
            source: item.source,
            running: 1,
            afterClose: 0,
          };
        },
      );
    } finally {
      off?.();
      socket?.disconnect();
      socket = undefined;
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
          "frozen HTTP and Socket.IO against packaged Agent readiness, real Git cancellation and desktop PTY impact; compares stated effects and session identity, not wire envelopes",
        rows,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(JSON.stringify({ passed: rows.length }));
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    socket?.disconnect();
    client?.close();
    native?.close();
    await host?.close();
    await server?.close();
    await trace?.close();
    upstream.closeAllConnections();
    await new Promise((ok) => upstream.close(ok));
    fs.rmSync(tmp, { recursive: true, force: true });
  });
