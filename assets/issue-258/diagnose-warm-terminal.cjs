// Diagnostic only, never a release gate. Run three fixed trials on the small
// profile with the committed benchmark and unchanged workers, fixture and
// sample counts. Reverse the warm process order in the middle trial only.
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const [out] = process.argv.slice(2);
if (!out) throw Error("output path required");
const cwd = process.cwd(),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "alune-p9-warm-")),
  harness = fs.readFileSync(
    path.join(cwd, "scripts/agent-baseline.cjs"),
    "utf8",
  );
function replace(s, from, to) {
  assert.equal(s.split(from).length, 2, "benchmark changed: " + from);
  return s.replace(from, to);
}
const base = replace(
  replace(
    replace(
      harness,
      "const root = path.resolve(__dirname, '..');",
      "const root = " + JSON.stringify(cwd) + ";",
    ),
    "require('./agent/ui-benchmark-worker.cjs')",
    "require(" +
      JSON.stringify(path.join(cwd, "scripts/agent/ui-benchmark-worker.cjs")) +
      ")",
  ),
  "for (const [name, files, largeMiB] of profiles) {",
  "for (const [name, files, largeMiB] of profiles) { if(name!=='small')continue;",
);
const arr = [];
try {
  for (let i = 0; i < 3; i++) {
    const script = path.join(tmp, "bench.cjs");
    let source = replace(
      base,
      "require('socket.io-client')",
      "require(" +
        JSON.stringify(path.join(cwd, "node_modules/socket.io-client")) +
        ")",
    );
    if (i === 1)
      source = replace(
        source,
        "      const warm = await run(ui, samples + 1, 'warm');\n      warm.rows.shift();\n      const otherWarm = paired ? await run(false, samples + 1, 'old-warm') : null;",
        "      const otherWarm = paired ? await run(false, samples + 1, 'old-warm') : null;\n      const warm = await run(ui, samples + 1, 'warm');\n      warm.rows.shift();",
      );
    fs.writeFileSync(script, source);
    const result = JSON.parse(
      execFileSync(process.execPath, [script, "20"], {
        cwd,
        encoding: "utf8",
        env: process.env,
        stdio: ["ignore", "pipe", "inherit"],
        maxBuffer: 4 * 1024 * 1024,
      }),
    );
    const r = result.results[0],
      old = r.baseline.summary.warm.terminalOutput,
      newer = r.summary.warm.terminalOutput,
      limit = old.p95Ms < 50 ? old.p95Ms + 10 : old.p95Ms * 1.2;
    arr.push({
      sha: result.sha,
      dirty: result.dirty,
      trial: i + 1,
      warmFirst: i === 1 ? "baseline" : "candidate",
      baseline: r.baseline.warm.rows.map((x) => x.terminalOutput),
      candidate: r.warm.rows.map((x) => x.terminalOutput),
      old,
      newer,
      limit,
      passed: newer.p95Ms <= limit,
    });
    fs.writeFileSync(
      out,
      JSON.stringify(
        {
          scope: "small warm terminal diagnostic, not a full benchmark",
          trials: arr,
        },
        null,
        2,
      ) + "\n",
    );
    console.log(
      JSON.stringify({
        trial: i + 1,
        old: old.p95Ms,
        candidate: newer.p95Ms,
        limit,
        passed: arr.at(-1).passed,
      }),
    );
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
