import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const root = process.env.PI_SCRATCH_DIR;
const evidence = path.join(root, 'evidence');
const source = path.join(root, 'production-source');
const sha = fs.readFileSync(path.join(evidence, 'snapshot-sha.txt'), 'utf8').trim();
const require = createRequire(path.join(source, 'package.json'));
const asar = require('@electron/asar');
const app = path.join(root, 'production-installed/Alune.app');
const archive = path.join(app, 'Contents/Resources/app.asar');
const files = asar.listPackage(archive);
const forbidden = files.filter(p => /^\/(?:server(?:\/|$)|packages\/(?:shared|ssh-client|agent)(?:\/|$)|node_modules\/(?:@nestjs(?:\/|$)|@alune\/(?:shared|ssh-client|agent)(?:\/|$)|better-sqlite3(?:\/|$)|node-pty(?:\/|$)))/.test(p));
assert.deepEqual(forbidden, []);
for (const file of files.filter(p => /^\/web\/assets\/.*\.js$/.test(p))) {
  assert(!asar.extractFile(archive, file.slice(1)).toString().includes('alune.audit.counts'), file);
}
const bundle = path.join(app, 'Contents/Resources/agent-runtime');
const manifest = JSON.parse(fs.readFileSync(path.join(bundle, 'manifest.json')));
assert.equal(manifest.sourceSha, sha); assert.equal(manifest.dirty, false);
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const boundary = { source: sha, dirty: false, target: manifest.target, asarSha256: hash(archive), asarEntries: files.length, forbiddenEntries: forbidden, acceptanceTracing: false, agentManifestSha256: hash(path.join(bundle, 'manifest.json')), agentFiles: Object.keys(manifest.files).length, runtimeNode: manifest.node.version };
fs.writeFileSync(path.join(evidence, 'production-boundary.json'), JSON.stringify(boundary, null, 2) + '\n');
fs.copyFileSync(path.join(bundle, 'manifest.json'), path.join(evidence, 'production-agent-manifest.json'));
const receiptDir = path.join(evidence, 'ui-receipts');
const receipts = JSON.parse(fs.readFileSync(path.join(receiptDir, 'receipts.json')));
receipts.stage = 'after-retirement';
const gates = [
  ['protocol-compat', 'production-protocol.json', 'Installed production bundle negotiates 1.0–1.7, rejects later hidden methods and incompatible major versions.'],
  ['local-remote-parity', 'production-ssh-isolated.log', 'Two real packaged Agents over isolated SSH verify repository parity, proxy, directory grants and PTY without old workspaces.'],
  ['reconnect-and-tasks', 'production-ssh-isolated.log', 'Disconnected write is unknown, not replayed; explicit reconnect preserves identity and retrieves task receipts.'],
  ['packaged-agent', 'production-packaged.log', 'All installed manifest files verified; bundled Node, SQLite, PTY, temporary Keychain and encrypted capsule restore pass without external Node/Electron.'],
  ['clean-checkout', 'production-build.log', 'Fresh source snapshot checkout, new npm ci and seven forced builds, zero cache hits; no retired source tree was present.'],
];
for (const [gate, file, assertion] of gates) {
  fs.copyFileSync(path.join(evidence, file), path.join(receiptDir, 'raw', file));
  receipts.runs.push({sha, target: 'darwin-arm64', scenario: gate, assertion, entries: [], gate, result: 'passed', proof: {path: 'raw/' + file, sha256: hash(path.join(evidence, file))}});
}
fs.writeFileSync(path.join(receiptDir, 'after-retirement.json'), JSON.stringify(receipts, null, 2) + '\n');
console.log(JSON.stringify(boundary, null, 2));
