// Focused reproduction only: no dialogs-suite, no keyboard focus stealing.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
const testPath = fileURLToPath(
  new URL(
    process.argv[3] === "controlled"
      ? "./controlled-review-ui.cjs"
      : "./public-review-ui.cjs",
    import.meta.url,
  ),
);
const root = process.cwd(),
  desktop = path.join(root, "apps/desktop"),
  require = createRequire(path.join(root, "package.json")),
  temp = fs.mkdtempSync(path.join(os.tmpdir(), "alune-ui-replay-"));
const app = path.join(temp, "app"),
  compiled = path.join(desktop, "dist/app");
fs.mkdirSync(app);
try {
  for (const item of fs.readdirSync(compiled, { withFileTypes: true })) {
    const to = path.join(app, item.name),
      from = path.join(compiled, item.name);
    if (item.name === "candidate-smoke.cjs") {
      const orig = fs.readFileSync(
        path.join(desktop, "src/candidate-smoke.cjs"),
        "utf8",
      );
      const needle =
        "await require('./candidate-workbench.cjs')({ window, origin, id, repo, wait });";
      if (!orig.includes(needle)) throw Error("Unexpected driver shape");
      fs.writeFileSync(
        to,
        orig.replace(
          needle,
          "await require(" +
            JSON.stringify(testPath) +
            ")({window,origin,id,repo,wait});return;",
        ),
      );
    } else if (item.name.startsWith("candidate-") && item.name.endsWith(".cjs"))
      fs.copyFileSync(path.join(desktop, "src", item.name), to);
    else if (!item.isDirectory()) fs.copyFileSync(from, to);
    else fs.symlinkSync(from, to, "dir");
  }
  for (const name of [
    "candidate-ui-audit.cjs",
    "candidate-file-actions.cjs",
    "candidate-log-actions.cjs",
  ])
    fs.copyFileSync(path.join(desktop, "src", name), path.join(app, name));
  fs.symlinkSync(
    path.join(desktop, "dist/agent-runtime"),
    path.join(temp, "agent-runtime"),
    "dir",
  );
  const { legacyFixture } = await import(
    pathToFileURL(path.join(desktop, "scripts/candidate-fixture.mjs"))
  );
  for (let i = 0; i < Number(process.argv[2] ?? 1); i++) {
    const data = path.join(temp, "state-" + i);
    fs.mkdirSync(data);
    const f = legacyFixture(data);
    execFileSync(require("electron"), [app, "--smoke-test"], {
      stdio: "inherit",
      timeout: 120000,
      env: {
        ...process.env,
        ALUNE_SMOKE_DIR: data,
        ALUNE_SMOKE_PHASE: "write",
        ALUNE_DESKTOP_EXECUTOR: "agent",
        ALUNE_CANDIDATE_FIXTURE: JSON.stringify(f),
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_CONFIG_GLOBAL: path.join(data, "empty.gitconfig"),
      },
    });
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
