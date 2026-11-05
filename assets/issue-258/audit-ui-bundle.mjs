import fs from "node:fs";
import { createHash } from "node:crypto";
import p from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
// From candidate checkout, pass frozen|candidate, a built source checkout, an output directory and the P0 ledger.
const [kind, rootArg, dir, ledgerFile] = process.argv.slice(2);
const root = fs.realpathSync.native(rootArg);
const here = process.cwd(),
  req = createRequire(p.join(root, "apps/web/package.json"));
const { build } = await import(pathToFileURL(req.resolve("vite")));
const aud = await import(
  pathToFileURL(p.join(here, "apps/web/tests/ui-audit.ts"))
);
const frozen = kind === "frozen",
  web = p.join(root, "apps/web"),
  out = p.join(dir, kind);
if (!frozen) process.env.ALUNE_UI_AUDIT = "1";
await build({
  root: web,
  configFile: p.join(web, "vite.config.ts"),
  plugins: frozen ? [aud.auditUi(root)] : [],
  build: { outDir: out, emptyOutDir: true },
});
const ledger = JSON.parse(fs.readFileSync(ledgerFile));
const ids = ledger.entries.filter((x) => x.uiBehavior).map((x) => x.id);
if (ids.length !== 888) throw Error("Unexpected P0 UI scope " + ids.length);
const expected = new Set(ids);
const js = fs
    .readdirSync(out, { recursive: true })
    .filter((x) => x.endsWith(".js")),
  ts = req("typescript"),
  found = new Set();
for (const f of js) {
  const ast = ts.createSourceFile(
    f,
    fs.readFileSync(p.join(out, f), "utf8"),
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.JS,
  );
  function walk(n) {
    if (ts.isStringLiteralLike(n) && expected.has(n.text)) found.add(n.text);
    ts.forEachChild(n, walk);
  }
  walk(ast);
}
const present = ids.filter((k) => found.has(k));
if (present.length < 346)
  throw Error("Audit markers not found: " + present.length);
fs.writeFileSync(
  p.join(dir, kind + ".json"),
  JSON.stringify(
    {
      kind,
      vite: req("vite/package.json").version,
      source: execFileSync("git", ["-C", root, "rev-parse", "HEAD"], {
        encoding: "utf8",
      }).trim(),
      chunks: js.map((f) => ({
        file: f,
        sha256: createHash("sha256")
          .update(fs.readFileSync(p.join(out, f)))
          .digest("hex"),
      })),
      present,
      absent: ids.filter((k) => !present.includes(k)),
    },
    null,
    2,
  ) + "\n",
);
console.log(kind, js.length, present.length, ids.length - present.length);
