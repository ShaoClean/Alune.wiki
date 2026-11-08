import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
const scratch = process.env.PI_SCRATCH_DIR;
assert(scratch && process.platform === 'darwin');
const source = path.join(scratch, 'production-source');
const require = createRequire(path.join(source, 'package.json'));
const { createMacInstaller, takeInstallError } = require('./apps/desktop/src/mac-installer.cjs');
const root = fs.mkdtempSync(path.join(scratch, 'real-dmg-drill-'));
const app = path.join(root, 'Alune.app');
const mount = path.join(root, 'mount');
const oldDmg = path.join(scratch, 'old-release/Alune-0.11.0-mac-arm64.dmg');
const newDmg = path.join(source, 'apps/desktop/release/Alune-0.11.0-mac-arm64.dmg');
const digest = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'pipe', timeout: 120000 });
const manifest = dir => {
  const result = {};
  const walk = rel => {
    for (const name of fs.readdirSync(path.join(dir, rel)).sort()) {
      const file = path.join(rel, name), full = path.join(dir, file), stat = fs.lstatSync(full);
      if (stat.isSymbolicLink()) result[file] = { link: fs.readlinkSync(full) };
      else if (stat.isDirectory()) walk(file);
      else result[file] = { sha256: digest(full), mode: stat.mode & 0o777 };
    }
  };
  walk('');
  return result;
};
let mounted = false;
const proof = { source: fs.readFileSync(path.join(scratch, 'evidence/snapshot-sha.txt'), 'utf8').trim(), target: 'darwin-arm64', oldDmg: digest(oldDmg), newDmg: digest(newDmg), version: '0.11.0', scope: 'actual DMG replacement and helper failure rollback in scratch; same version, not production update discovery or old-version credential migration', checks: [] };
try {
  fs.mkdirSync(mount);
  run('/usr/bin/hdiutil', ['attach', '-readonly', '-nobrowse', '-noautoopen', '-mountpoint', mount, oldDmg]); mounted = true;
  run('/usr/bin/ditto', [path.join(mount, 'Alune.app'), app]);
  run('/usr/bin/hdiutil', ['detach', mount]); mounted = false;
  const before = manifest(app);
  assert(!fs.existsSync(path.join(app, 'Contents/Resources/agent-runtime')));
  const cacheDir = path.join(root, 'updates');
  const mismatch = createMacInstaller({ appBundle: app, cacheDir, arch: 'arm64' });
  await assert.rejects(mismatch.prepare(newDmg, '0.11.1'), /版本不匹配/);
  assert.deepEqual(manifest(app), before);
  proof.checks.push('real new DMG wrong version rejected; old app bytes/modes/symlinks untouched');
  const invoke = async (launcher, quitTimeout = 60, stopParent = true) => {
    const parent = spawn('/bin/sleep', ['300']);
    const parentExit = once(parent, 'exit');
    let prepared;
    try {
      const installer = createMacInstaller({ appBundle: app, cacheDir, arch: 'arm64', launcher, parentPid: parent.pid, quitTimeout });
      prepared = await installer.prepare(newDmg, '0.11.0');
      const child = await installer.install(prepared);
      const exited = once(child, 'exit');
      if (stopParent) { parent.kill(); await parentExit; }
      let timeout;
      const result = await Promise.race([exited, new Promise((_, reject) => { timeout = setTimeout(() => { child.kill('SIGKILL'); reject(Error('installer helper timeout')); }, 180000); })]).finally(() => clearTimeout(timeout));
      return { code: result[0], error: await takeInstallError(cacheDir) };
    } finally {
      if (parent.exitCode === null && parent.signalCode === null) { parent.kill(); await parentExit; }
      await prepared?.dispose();
    }
  };
  const failLauncher = path.join(root, 'fail-launcher');
  fs.writeFileSync(failLauncher, '#!/bin/sh\nexit 1\n', { mode: 0o700 });
  const timeout = await invoke(failLauncher, 0, false);
  assert.equal(timeout.code, 1); assert.match(timeout.error, /未能及时退出/);
  assert.deepEqual(manifest(app), before);
  proof.checks.push('real DMG prepared; active parent timeout cancels replacement and preserves every old app file');
  const failure = await invoke(failLauncher);
  assert.equal(failure.code, 1); assert.match(failure.error, /已恢复原版本/);
  assert.deepEqual(manifest(app), before);
  assert.equal(await takeInstallError(cacheDir), null);
  proof.checks.push('actual new bundle replaced old bundle, injected launcher failure restored all old app bytes/modes/symlinks; error consumed once; old app not launched');
  const launcher = path.join(root, 'isolated-launcher');
  fs.writeFileSync(launcher, '#!/bin/sh\nset -eu\nexport ALUNE_TEST_EXECUTABLE="$2/Contents/MacOS/Alune"\ncd "$ALUNE_DRILL_SOURCE/apps/desktop"\nexec "$ALUNE_DRILL_NODE" scripts/smoke.mjs --focus updates\n', { mode: 0o700 });
  process.env.ALUNE_DRILL_SOURCE = source;
  process.env.ALUNE_DRILL_NODE = process.execPath;
  const success = await invoke(launcher);
  assert.equal(success.code, 0); assert.equal(success.error, null);
  assert.deepEqual(manifest(app), manifest(path.join(scratch, 'production-installed/Alune.app')));
  proof.checks.push('actual new DMG installed through production helper; controlled launcher booted exact new binary with disposable smoke profile and passed update UI assertions; no normal open/online updater claimed');
  proof.oldFileCount = Object.keys(before).length;
  proof.newFileCount = Object.keys(manifest(app)).length;
  proof.result = 'passed';
  fs.writeFileSync(path.join(scratch, 'evidence/real-dmg-drill.json'), JSON.stringify(proof, null, 2) + '\n');
  console.log(JSON.stringify(proof, null, 2));
} finally {
  if (mounted) run('/usr/bin/hdiutil', ['detach', mount]);
  fs.rmSync(root, { recursive: true, force: true });
}
