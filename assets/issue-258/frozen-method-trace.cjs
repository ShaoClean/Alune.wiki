// Optional, in-process V8 observation of the frozen HTTP server only. Match a
// named function to the reviewed TypeScript declaration via its real source
// map, filename and exact declaration line. Do not count module evaluation,
// nested callbacks, unexecuted ranges or mere static reachability.
const { Session } = require("node:inspector");
const { SourceMap } = require("node:module");
const { fileURLToPath } = require("node:url");
const fs = require("node:fs"),
  path = require("node:path");
module.exports = async function open(frozen, ledgerPath) {
  if (!ledgerPath)
    return {
      begin: async () => {},
      finish: async () => [],
      close: async () => {},
    };
  const root = fs.realpathSync(frozen),
    by = new Map(),
    scripts = new Map();
  const baseline = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
  for (const e of baseline.entries) {
    if (!["method", "export"].includes(e.kind)) continue;
    if (!/^(apps\/server|packages\/(shared|ssh-client))\/src\//.test(e.file))
      continue;
    const leaf = e.name.split(".").at(-1),
      key = [e.file, e.line, leaf].join(":");
    if (!by.has(key)) by.set(key, []);
    by.get(key).push(e.id);
  }
  const session = new Session();
  session.connect();
  const post = (method, params = {}) =>
    new Promise((ok, fail) =>
      session.post(method, params, (err, result) =>
        err ? fail(err) : ok(result),
      ),
    );
  await post("Profiler.enable");
  await post("Profiler.startPreciseCoverage", {
    callCount: true,
    detailed: false,
  });
  function mapping(file) {
    if (scripts.has(file)) return scripts.get(file);
    let value = null;
    if (
      file.startsWith(root + path.sep) &&
      /\/(apps\/server|packages\/(shared|ssh-client))\/dist\/.+\.js$/.test(file)
    ) {
      const map = file + ".map";
      if (fs.existsSync(map)) {
        const raw = JSON.parse(fs.readFileSync(map, "utf8"));
        if (raw.sources.length === 1) {
          const original = path.resolve(
              path.dirname(map),
              raw.sourceRoot || "",
              raw.sources[0],
            ),
            rel = path.relative(root, original).split(path.sep).join("/");
          const starts = [0],
            source = fs.readFileSync(file, "utf8");
          for (let i = 0; i < source.length; i++)
            if (source.charCodeAt(i) === 10) starts.push(i + 1);
          value = { map: new SourceMap(raw), rel, starts };
        }
      }
    }
    scripts.set(file, value);
    return value;
  }
  return {
    begin: () => post("Profiler.takePreciseCoverage"),
    async finish() {
      const { result } = await post("Profiler.takePreciseCoverage");
      const hits = new Set();
      for (const script of result) {
        if (!script.url.startsWith("file://")) continue;
        const m = mapping(fileURLToPath(script.url));
        if (!m) continue;
        for (const f of script.functions) {
          const range = f.ranges[0];
          if (!range?.count || !f.functionName) continue;
          const offset = range.startOffset;
          let lo = 0,
            hi = m.starts.length;
          while (lo + 1 < hi) {
            const middle = (lo + hi) >> 1;
            if (m.starts[middle] <= offset) lo = middle;
            else hi = middle;
          }
          const orig = m.map.findEntry(lo, offset - m.starts[lo]);
          if (!orig || orig.originalLine === undefined) continue;
          const entries = by.get(
            [m.rel, orig.originalLine + 1, f.functionName].join(":"),
          );
          if (entries?.length === 1) hits.add(entries[0]);
        }
      }
      return [...hits].sort();
    },
    async close() {
      try {
        await post("Profiler.stopPreciseCoverage");
        await post("Profiler.disable");
      } finally {
        session.disconnect();
      }
    },
  };
};
