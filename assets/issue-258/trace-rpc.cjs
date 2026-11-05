// Preload in the *test client* only. Keep method + typed operation + outcome;
// never record arguments, replies, paths from the fixture, credentials or logs.
const fs=require('node:fs'),path=require('node:path');
const script=path.relative(process.cwd(),process.argv[1]||'').split(path.sep).join('/');
if(process.env.ALUNE_TRACE_RUN && (script.endsWith('.test.cjs') || script.endsWith('.integration.mjs') || script==='scripts/agent/test-ssh-packaged.mjs')){
 const {AgentClient}=require(path.join(process.cwd(),'packages/agent-client/dist/node'));
 const {isRepositoryWriteKind}=require(path.join(process.cwd(),'packages/protocol/dist'));
 const reads=new Set('status context worktrees branches remotes stashes stashDiff tags log diff editableDiff diffImage commitFiles tree file blame blameCommit analytics signing signatures submodules lfs previewRebase rebaseState rebaseConflict previewWorkspaceFile previewNewFileDeletion previewDiscardChanges snapshot'.split(' '));
 const ops=new Map(),original=AgentClient.prototype.startRequest,plain=/^[A-Za-z][A-Za-z0-9.]{0,80}$/;
 AgentClient.prototype.startRequest=function(method,params,...rest){
   const request=original.call(this,method,params,...rest);
   if(!this.initialized?.capabilities.includes(method)||!plain.test(method))return request;
   let key=method;
   if(['repositories.read','repositories.write','repositories.prepareWrite','repositories.openRelated','workspace.remove','network.testProxy'].includes(method) ){
     const kind=params?.kind;
     const valid=method==='repositories.read'?reads.has(kind):method==='repositories.write'||method==='repositories.prepareWrite'?isRepositoryWriteKind(kind):['worktree','submodule','host','repository','http','ssh','git'].includes(kind);
     key+='/'+(valid?kind:'invalid');
     if(method==='repositories.read' && params?.kind==='tags')key+=params.params?.remote?'/remote':'/local';
   }
   let entry=ops.get(key);if(!entry)ops.set(key,entry={ok:0,rejected:0});
   request.result.then(()=>entry.ok++,()=>entry.rejected++);
   return request;
 };
 process.once('exit',code=>{
   const dest=process.env.ALUNE_TRACE_RUN;fs.mkdirSync(dest,{recursive:true});
   fs.writeFileSync(path.join(dest,process.pid+'.json'),JSON.stringify({script,exit:code,operations:Object.fromEntries(ops)}));
 });
}
