// Exercise the actual workspace facade over a real encrypted SSH peer and
// packaged Agent. Reuse setup/cleanup, with networking isolated by the fixture.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
const cwd = process.cwd(),
  script = path.join(cwd, "scripts/agent/test-ssh-packaged.mjs"),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "alune-signing-location-"));
try {
  const original = fs.readFileSync(script, "utf8"),
    begin = original.indexOf(
      "  const target = await remote.registerRepository(repo);",
    ),
    end = original.lastIndexOf("} catch (error) {");
  if (begin < 0 || end <= begin) throw Error("SSH fixture setup changed");
  let src =
    original.slice(0, begin) +
    `
 const target=await remote.registerRepository(repo);await remote.listRepositories();
 const alias=await local.request('hosts.bindRepository',{resource:target.resource});
 remote.close();
 const deadline=Date.now()+15000;
 while((await local.request('hosts.catalog')).hosts.find(h=>h.hostId===host.id)?.state==='ready'){if(Date.now()>deadline)throw Error('setup SSH route did not close');await new Promise(r=>setTimeout(r,50));}
 const {installWorkspaceAgent}=await import(${JSON.stringify(pathToFileURL(path.join(cwd, "apps/web/src/api/agent-workspace.ts")).href)});
 const {gitApi}=await import(${JSON.stringify(pathToFileURL(path.join(cwd, "apps/web/src/api/index.ts")).href)});
 await installWorkspaceAgent(local);
 for(const [id,expected] of [[source.id,'local'],[alias.id,'ssh']]){
   const previous=await gitApi.signingConfig(id);
   assert.equal(previous.source,expected);
   const changed=await gitApi.saveSigningConfig(id,{...previous,source:expected==='ssh'?'local':'ssh',enabled:false,signingKey:'fixture-signing-'+expected});
   assert.equal(changed.source,expected);assert.equal(git('config','--get','user.signingKey'),'fixture-signing-'+expected);
   const reread=await gitApi.signingConfig(id);assert.equal(reread.source,expected);assert.equal(reread.signingKey,'fixture-signing-'+expected);
 }
 console.log('Workspace facade: local and SSH reads and saves report the actual executor, even if supplied with the opposite source; real Git config matches.');
` +
    original.slice(end);
  src = src.replace(
    /from '((?:\.\.\/)+[^']+)'/g,
    (_m, s) =>
      "from " +
      JSON.stringify(pathToFileURL(path.resolve(path.dirname(script), s)).href),
  );
  const scenario = path.join(tmp, "scenario.mjs");
  fs.writeFileSync(scenario, src);
  execFileSync(
    process.execPath,
    [
      "--import",
      path.join(cwd, "apps/web/tests/resolve-ts.mjs"),
      scenario,
      path.resolve(process.argv[2] || "apps/desktop/dist/agent-runtime"),
    ],
    { stdio: "inherit" },
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
