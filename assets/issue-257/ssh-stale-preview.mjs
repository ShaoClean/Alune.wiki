// Run from the candidate checkout with its independent Node package staged.
// Extend the normal isolated SSH acceptance at the point both Agents see the repo;
// keep the rest of the shipped scenario intact, including its peer cleanup.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=process.cwd(), dir=fs.mkdtempSync(path.join(os.tmpdir(),'alune-ssh-stale-'));
try {
  const name=path.join(root,'scripts/agent/test-ssh-packaged.mjs');
  let source=fs.readFileSync(name,'utf8').replace(/from '((?:\.\.\/)+[^']+)'/g,(_m,s)=>'from '+JSON.stringify(pathToFileURL(path.resolve(path.dirname(name),s)).href));
  const anchor='  const target = await remote.registerRepository(repo);';
  if(source.split(anchor).length!==2)throw Error('SSH fixture anchor changed');
  source=source.replace(anchor,anchor+`
  {
    const scoped=target.resource, name='remote-preview.txt',file=path.join(repo,name);
    fs.writeFileSync(file,'index version\\n'); git('add','--',name);
    const preview=await remote.readRepository(scoped,'previewWorkspaceFile',{path:name});
    fs.writeFileSync(file,'outside edit\\n');
    const intent={resource:scoped,kind:'mutateWorkspaceFile',args:[name,preview.token,'delete']};
    const op={...intent,revision:await remote.prepareRepositoryWrite(intent),operationId:randomUUID()};
    await assert.rejects(remote.writeRepository(op),e=>e.kind==='conflict'&&e.outcome==='not-started');
    const receipt=await remote.getTask({taskId:op.operationId});
    assert.equal(receipt.task.state,'failed');assert.equal(receipt.task.outcome,'not-started');
    assert.equal(fs.readFileSync(file,'utf8'),'outside edit\\n');assert.equal(git('show',':'+name),'index version');
    git('rm','-f','--',name);
    console.log('SSH preview: stale confirmation rejected before mutation, remote journal failed/not-started, working bytes and index preserved');
  }`);
  const script=path.join(dir,'scenario.mjs');fs.writeFileSync(script,source);
  execFileSync(process.execPath,[script,path.resolve(process.argv[2]||'apps/desktop/dist/agent-runtime')],{stdio:'inherit'});
}finally{fs.rmSync(dir,{recursive:true,force:true});}
