// From the Wiki checkout: node <this> <read JSON> <write JSON> <receipts JSON> [extra projection reports...].
// A passed endpoint case is different from transitively executing a helper.
const fs = require("node:fs"),
  p = require("node:path"),
  assert = require("node:assert/strict");
const [readName, writeName, receiptName, ...extras] = process.argv.slice(2),
  dir = __dirname,
  load = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const reads = load(readName),
  writes = load(writeName);
assert.equal(reads.candidate, writes.candidate);
assert.equal(reads.platform, writes.platform);
assert.equal(reads.baseline, writes.baseline);
assert.equal(writes.outcome, "passed");
assert.ok(reads.results.every((c) => c.result === "equal"));
const sha = reads.candidate,
  target = reads.platform,
  byRoute = new Map(
    load(p.join(dir, "http-route-ownership.json")).routes.map((e) => [
      e.route,
      e.id,
    ]),
  ),
  rec = load(p.join(dir, "reconciliation.json")),
  byId = new Map(rec.entries.map((e) => [e.id, e])),
  runs = [];
const observed = new Set(),
  endpoints = new Set();
for (const e of rec.entries) {
  for (const field of ["focusedAssertions", "observedInPairedCalls"])
    if (e[field]) {
      e[field] = e[field].filter((r) => r.sha !== sha || !r.paired);
      if (!e[field].length) delete e[field];
    }
}
for (const [cases, source, isWrite, projection] of [
  [reads.results, readName, false],
  [writes.rows, writeName, true],
  ...extras.map((name) => {
    const extra = load(name);
    assert.equal(extra.candidate, sha);
    assert.equal(extra.target, target);
    assert.equal(extra.baseline, reads.baseline);
    assert.ok(extra.rows.every((r) => r.result === "equal"));
    return [extra.rows, name, false, extra.scope];
  }),
]) {
  const proof =
    "https://raw.githubusercontent.com/wiki/ShaoClean/Alune/assets/issue-258/" +
    p.basename(source);
  for (const row of cases) {
    const id = byRoute.get(row.route);
    assert(id);
    assert.equal(row.result, "equal");
    endpoints.add(id);
    const assertion =
      row.comparison ||
      projection ||
      (isWrite
        ? "Verified intended Git side effect, then compared HEAD, branch, refs, index, working bytes, config and bare remote refs."
        : "Compared the complete observable HTTP response with the candidate workspace facade.");
    const scenario = row.scenario,
      record = { sha, target, paired: true, scenario, assertion, proof };
    (byId.get(id).focusedAssertions ??= []).push(record);
    runs.push({
      sha,
      target,
      scenario,
      assertion,
      entries: [id],
      proof,
      result: "passed",
    });
    for (const method of row.observedFrozenMethods || []) {
      assert(byId.has(method));
      observed.add(method);
      const grouped = (byId.get(method).observedInPairedCalls ??= []);
      let batch = grouped.find(
        (g) => g.sha === sha && g.proof === proof && g.paired,
      );
      if (!batch) {
        batch = { sha, target, paired: true, proof, scenarios: [] };
        grouped.push(batch);
      }
      batch.scenarios.push(scenario);
    }
  }
}
rec.latestFocusedCandidate = sha;
fs.writeFileSync(
  p.join(dir, "reconciliation.json"),
  JSON.stringify(rec, null, 2) + "\n",
);
fs.writeFileSync(
  receiptName,
  JSON.stringify(
    { stage: "before-retirement", sha, baseline: reads.baseline, runs },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify({
    cases: runs.length,
    endpoints: endpoints.size,
    observedOriginalMethodOrExport: observed.size,
  }),
);
