// Optional native Electron acceptance with a disposable HTTPS GitLab peer.
// The extra CA applies only to the test child and only identifies loopback.
// Usage from the candidate checkout: node <this> <built frozen P0 checkout> <output dir>
import fs from "node:fs";
import p from "node:path";
import os from "node:os";
import https from "node:https";
import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const [frozen, out] = process.argv.slice(2),
  require = createRequire(import.meta.url),
  root = process.cwd(),
  tmp = fs.mkdtempSync(p.join(os.tmpdir(), "alune-https-review-"));
const raw = globalThis.fetch,
  records = [];
let fixture, server;
try {
  fs.mkdirSync(out, { recursive: true });
  const empty = p.join(tmp, "static");
  fs.mkdirSync(empty);
  fs.writeFileSync(p.join(empty, "index.html"), "<title>fixture</title>");
  globalThis.fetch = (u, o) => {
    if (new URL(u).hostname !== "127.0.0.1")
      throw Error("No external network access allowed");
    return raw(u, o);
  };
  const f = require(p.join(frozen, "apps/web/tests/pull-requests-fixture.cjs")),
    make = f.startPullRequestsFixture;
  f.startPullRequestsFixture = (opts) => make({ ...opts, webRoot: empty });
  try {
    fixture = await require(
      p.join(frozen, "apps/web/tests/pull-request-creation-fixture.cjs"),
    ).startCreationFixture();
  } finally {
    f.startPullRequestsFixture = make;
  }
  const key = p.join(tmp, "key.pem"),
    cert = p.join(tmp, "cert.pem");
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-nodes",
      "-days",
      "1",
      "-newkey",
      "rsa:2048",
      "-keyout",
      key,
      "-out",
      cert,
      "-subj",
      "/CN=Alune loopback test",
      "-addext",
      "subjectAltName=IP:127.0.0.1",
      "-addext",
      "basicConstraints=critical,CA:TRUE",
    ],
    { stdio: "ignore" },
  );
  server = https.createServer(
    { key: fs.readFileSync(key), cert: fs.readFileSync(cert) },
    async (req, res) => {
      try {
        const url = new URL(req.url, "https://gitlab.example.com");
        if (
          url.origin !== "https://gitlab.example.com" ||
          !url.pathname.startsWith("/api/v4/")
        )
          return res.writeHead(404).end();
        if (url.pathname.endsWith("/repository/compare")) {
          const until = Date.now() + 12000;
          while (!fs.existsSync(p.join(out, "typed-before-preview"))) {
            if (Date.now() > until)
              throw Error("Manual draft was not typed before preview");
            await new Promise((ok) => setTimeout(ok, 30));
          }
        }
        const isWrite = req.method !== "GET",
          token = req.headers["private-token"];
        if (
          isWrite &&
          !(
            req.method === "POST" &&
            /\/(?:notes|discussions|merge_requests)$/.test(url.pathname) &&
            token === "local-test-token"
          )
        )
          return res.writeHead(403).end();
        const chunks = [];
        for await (const b of req) chunks.push(b);
        const body = Buffer.concat(chunks).toString();
        const result = await globalThis.fetch(url.href, {
          ...(isWrite ? { method: req.method } : {}),
          headers: { "PRIVATE-TOKEN": token ?? "public-readonly" },
          signal: new AbortController().signal,
          ...(body ? { body } : {}),
        });
        const blob = await result.text();
        records.push({
          method: req.method,
          path: url.pathname,
          authenticated: token === "local-test-token",
          status: result.status,
          ...(isWrite ? { body: JSON.parse(body) } : {}),
        });
        const headers = Object.fromEntries(result.headers.entries());
        delete headers["content-length"];
        res.writeHead(result.status, headers).end(blob);
      } catch (e) {
        console.error("Local peer error:", e.message);
        res.writeHead(500).end("fixture failed");
      }
    },
  );
  server.on("tlsClientError", (e) =>
    console.error("Test TLS peer:", e.code || e.name, e.message),
  );
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const target =
    "https://127.0.0.1:" + server.address().port + "/team/sub/alune.git";
  const git = fixture.fixture.git;
  for (const name of git("remote").trim().split(/\r?\n/))
    git("remote", "remove", name);
  git("remote", "add", "origin", target);
  const state = git("status", "--porcelain");
  const driver = fileURLToPath(
    new URL("./public-review-runner.mjs", import.meta.url),
  );
  const child = spawn(process.execPath, [driver, "1", "controlled"], {
    cwd: root,
    env: {
      ...process.env,
      NODE_EXTRA_CA_CERTS: cert,
      ALUNE_CANDIDATE_EVIDENCE: out,
      ALUNE_TEST_REVIEW_REPO: fixture.fixture.repo,
      ALUNE_TEST_REVIEW_URL: target,
    },
    stdio: "inherit",
  });
  const code = await new Promise((ok, fail) => {
    child.once("error", fail);
    child.once("exit", ok);
  });
  if (code !== 0)
    console.error(
      "Test request statuses:",
      records.map((x) => [x.method, x.path, x.status, x.authenticated]),
    );
  assert.equal(code, 0);
  const writes = records.filter((r) => r.method !== "GET");
  assert.equal(writes.length, 2);
  assert(writes.every((r) => r.authenticated && r.status < 300));
  assert.equal(writes.filter((r) => r.path.endsWith("/notes")).length, 1);
  assert.equal(
    writes.find((r) => r.path.endsWith("/notes")).body.body,
    "A local-only UI acceptance comment",
  );
  const draft = writes.find((r) => r.path.endsWith("/merge_requests")).body;
  assert.equal(draft.title.replace(/^Draft: /, ""), "Controlled draft from UI");
  assert.equal(draft.description, "Only sent to the disposable HTTPS peer.");
  assert.equal(fixture.creation.created.length, 1);
  assert.equal(git("status", "--porcelain"), state);
  fs.writeFileSync(
    p.join(out, "provider.json"),
    JSON.stringify(
      {
        source: execFileSync("git", ["rev-parse", "HEAD"], {
          encoding: "utf8",
        }).trim(),
        scope:
          "disposable loopback HTTPS, test CA only in child, real Electron and packaged Agent, no external project writes",
        writes,
        reads: records.length - writes.length,
        gitUnchanged: true,
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  server?.closeAllConnections();
  if (server) await new Promise((ok) => server.close(ok));
  await fixture?.close();
  globalThis.fetch = raw;
  fs.rmSync(tmp, { recursive: true, force: true });
}
