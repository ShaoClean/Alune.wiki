// Separate a source that can be instrumented from a callback actually
// correlated with a completed scenario, and distinguish union from intersection.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const [ledger, receipts, sourceMap, dest] = process.argv.slice(2).map((x) => x);
const load = (f) => JSON.parse(fs.readFileSync(f, "utf8")),
  p = load(ledger),
  r = load(receipts),
  s = load(sourceMap);
assert.equal(p.sha, r.baseline);
assert.equal(p.sha, s.baseline);
assert.ok(s.source === r.sha || s.verifiedCiCommit === r.sha, 'Source map and CI must describe the verified tree');
const targets = ["darwin-arm64", "darwin-x64", "linux-x64", "win32-x64"],
  executed = new Map(targets.map((k) => [k, new Set()])),
  mapped = new Set(s.matched);
const all = p.entries.filter((e) => e.kind.startsWith("ui-")),
  ids = new Set(all.map((e) => e.id));
assert.equal(ids.size, 888);
for (const row of r.runs) {
  assert.equal(row.sha, r.sha);
  assert.equal(row.result, "passed");
  assert.ok(executed.has(row.target));
  for (const entry of row.entries) {
    assert(ids.has(entry));
    executed.get(row.target).add(entry);
  }
}
const groups = {};
const seen = (key) => targets.filter((t) => executed.get(t).has(key));
for (const row of all) {
  const matching = seen(row.id);
  const group = (groups[row.uiBehavior] ??= {
    file: row.file,
    total: 0,
    traceable: 0,
    any: 0,
    allFour: 0,
    byTarget: Object.fromEntries(targets.map((t) => [t, 0])),
    noReceipt: [],
    onlySomePlatforms: [],
  });
  group.total++;
  if (mapped.has(row.id)) group.traceable++;
  if (matching.length) {
    group.any++;
    for (const t of matching) group.byTarget[t]++;
  } else group.noReceipt.push(row.id);
  if (matching.length === 4) group.allFour++;
  else if (matching.length)
    group.onlySomePlatforms.push({ id: row.id, targets: matching });
}
const sum = (k) => Object.values(groups).reduce((a, g) => a + g[k], 0),
  summary = {
    total: ids.size,
    traceable: sum("traceable"),
    any: sum("any"),
    allFour: sum("allFour"),
    remaining: ids.size - sum("any"),
    byTarget: Object.fromEntries([...executed].map(([t, v]) => [t, v.size])),
    groupsWithAtLeastOneReceipt: Object.values(groups).filter((g) => g.any)
      .length,
    scenarioReceipts: r.runs.length,
  };
fs.writeFileSync(
  dest,
  JSON.stringify(
    {
      ciCommit: r.sha,
      baseline: p.sha,
      scope:
        "before retirement; static mapping is not proof of execution; noReceipt is unverified, not necessarily broken",
      summary,
      groups,
    },
    null,
    2,
  ) + "\n",
);
console.log(summary);
