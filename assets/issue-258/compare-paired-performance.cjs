// Apply the frozen P0 thresholds to paired samples without dropping profiles or failing cells.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const [input, output] = process.argv.slice(2),
  j = JSON.parse(fs.readFileSync(input, "utf8"));
assert.equal(j.methodology.paired, true);
assert.equal(j.dirty, false);
assert.equal(j.samples, 20);
assert.deepEqual(
  j.results.map((p) => p.name),
  ["small", "many-files", "large-file", "lfs"],
);
const cells = [],
  cell = (profile, mode, measure, baseline, candidate, limit) => {
    for (const n of [baseline, candidate, limit])
      assert.ok(Number.isFinite(n) && n >= 0);
    cells.push({
      profile,
      mode,
      measure,
      baseline,
      candidate,
      limit,
      passed: candidate <= limit,
    });
  };
for (const p of j.results)
  for (const mode of ["cold", "warm"]) {
    const a = p.baseline.summary[mode],
      b = p.summary[mode];
    for (const m of ["status", "diff", "history", "terminalOutput"])
      for (const q of ["p50Ms", "p95Ms"]) {
        const val = a[m][q];
        cell(
          p.name,
          mode,
          m + "." + q,
          val,
          b[m][q],
          val >= 50 ? val * 1.2 : val + 10,
        );
      }
    const local = mode === "cold" ? p.cold : [p.warm],
      old = mode === "cold" ? p.baseline.cold : [p.baseline.warm];
    for (const s of [local, old])
      assert.equal(s.flatMap((x) => x.rows).length, 20);
    const max = (samples, key) => Math.max(...samples.map((x) => x[key]));
    const mem = max(old, "peakRssKiB");
    cell(p.name, mode, "peakRssKiB", mem, max(local, "peakRssKiB"), mem * 1.2);
    cell(
      p.name,
      mode,
      "remainingProcesses",
      max(old, "remainingProcesses"),
      max(local, "remainingProcesses"),
      0,
    );
  }
const passed = cells.filter((c) => c.passed).length;
fs.writeFileSync(
  output,
  JSON.stringify(
    { sha: j.sha, dirty: j.dirty, passed, total: cells.length, cells },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify({
    sha: j.sha,
    passed,
    total: cells.length,
    failures: cells.filter((c) => !c.passed),
  }),
);
if (passed !== cells.length) process.exitCode = 1;
