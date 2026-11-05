// Inventory direct module edges that will break on retirement. Do not treat
// a static count as behavioral proof or as permission to remove a module.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const root = process.cwd(),
  ts = createRequire(path.join(root, "package.json"))("typescript"),
  sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const legacy = ["apps/server", "packages/ssh-client", "packages/shared"];
const area = (p) => legacy.find((k) => p === k || p.startsWith(k + "/"));
const packages = {
  "@alune/shared": "packages/shared",
  "@alune/ssh-client": "packages/ssh-client",
  server: "apps/server",
};
function target(spec, file) {
  if (file.startsWith("apps/desktop/src/") && spec.startsWith("./server/"))
    return "apps/server"; // stage.mjs copies the old server build alongside the main process
  if (spec.startsWith("."))
    return area(
      path.posix.normalize(path.posix.join(path.posix.dirname(file), spec)),
    );
  for (const [name, path] of Object.entries(packages))
    if (spec === name || spec.startsWith(name + "/")) return path;
}
const rows = [],
  seen = new Set();
function add(file, node, spec, kind, unit) {
  const dest = target(spec, file);
  if (!dest || area(file)) return;
  const line = node
    ? unit.getLineAndCharacterOfPosition(node.getStart(unit)).line + 1
    : 1;
  const key = [file, line, spec, kind].join(":");
  if (seen.has(key)) return;
  seen.add(key);
  rows.push({ file, line, specifier: spec, target: dest, kind });
}
const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
for (const file of tracked) {
  if (area(file)) continue;
  if (file.endsWith("/package.json") || file === "package.json") {
    const m = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const field of [
      "dependencies",
      "devDependencies",
      "peerDependencies",
      "optionalDependencies",
    ])
      for (const spec of Object.keys(m[field] ?? {}))
        add(file, null, spec, field, null);
  }
  if (!/\.[cm]?[jt]sx?$/.test(file) || file.endsWith(".d.ts")) continue;
  const text = fs.readFileSync(file, "utf8"),
    unit = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
  const walk = (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
      if (n.moduleSpecifier && ts.isStringLiteralLike(n.moduleSpecifier))
        add(file, n, n.moduleSpecifier.text, "static", unit);
    } else if (
      ts.isCallExpression(n) &&
      n.arguments.length &&
      ts.isStringLiteralLike(n.arguments[0])
    ) {
      const callee = n.expression.getText(unit);
      if (["require", "require.resolve", "import"].includes(callee))
        add(file, n, n.arguments[0].text, callee, unit);
    }
    ts.forEachChild(n, walk);
  };
  walk(unit);
}
const counts = {};
for (const r of rows) counts[r.target] = (counts[r.target] ?? 0) + 1;
const result = {
  sha,
  scope:
    "direct literal imports/exports/require/require.resolve/import() and manifest dependencies from outside the three legacy workspaces, including the regular desktop staging alias ./server/; dynamic path concatenation, shell commands and copied assets require a separate audit",
  references: rows.length,
  files: new Set(rows.map((r) => r.file)).size,
  counts,
  rows,
};
fs.writeFileSync(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(
  JSON.stringify({
    references: result.references,
    files: result.files,
    counts,
  }),
);
