// Diagnostic only. Vary one Git flag on fixed disposable repositories.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks'),{createHash}=require('node:crypto');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'alune-p9-status-flags-'));process.env.GIT_CONFIG_GLOBAL=path.join(root,'gitconfig');process.env.GIT_CONFIG_NOSYSTEM='1';fs.writeFileSync(process.env.GIT_CONFIG_GLOBAL,'');
const results=[];const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
try{
 for(const profile of ['large-file','lfs']){
  const repo=path.join(root,profile);fs.mkdirSync(repo);const git=(...a)=>cp.execFileSync('git',['--literal-pathspecs','-C',repo,...a],{encoding:'utf8',stdio:'pipe'});
  git('init','-qb','main');git('config','user.name','Flags fixture');git('config','user.email','flags@example.invalid');git('config','commit.gpgSign','false');
  if(profile==='lfs'){git('lfs','install','--local');git('lfs','track','*.bin');}
  for(let i=0;i<20;i++)fs.writeFileSync(path.join(repo,`file-${i}.txt`),'fixture\n');fs.writeFileSync(path.join(repo,'large.bin'),Buffer.alloc(64*1024*1024,42));fs.writeFileSync(path.join(repo,'tracked.txt'),'baseline\n');git('add','.');git('commit','-qm','fixture');
  fs.appendFileSync(path.join(repo,'tracked.txt'),'modified\n');const fd=fs.openSync(path.join(repo,'large.bin'),'r+');fs.writeSync(fd,Buffer.from('modified'),0,8,1024);fs.closeSync(fd);
  const before={head:git('rev-parse','HEAD'),entries:git('ls-files','--stage'),tracked:hash(path.join(repo,'tracked.txt')),large:hash(path.join(repo,'large.bin'))};let expected;const rows=[];
  for(let i=0;i<41;i++)for(const optional of i%2===0?[false,true]:[true,false]){
   const indexBefore=hash(path.join(repo,'.git','index')),start=performance.now(),out=git(...(optional?[]:['--no-optional-locks']),'status','--porcelain=v2','--branch','-z','--untracked-files=all'),elapsedMs=performance.now()-start,indexAfter=hash(path.join(repo,'.git','index'));
   if(expected===undefined)expected=out;assert.equal(out,expected);assert.ok(out.includes('tracked.txt'));rows.push({cycle:i,optionalIndexWrites:optional,elapsedMs,indexChanged:indexBefore!==indexAfter,load:os.loadavg()});
  }
  assert.deepEqual({head:git('rev-parse','HEAD'),entries:git('ls-files','--stage'),tracked:hash(path.join(repo,'tracked.txt')),large:hash(path.join(repo,'large.bin'))},before);
  results.push({profile,rows});console.error('Diagnosed '+profile);
 }
 const report={scope:'diagnostic only; 41 alternating pairs per 64MiB profile, first samples retained; direct synchronous Git without app/IPC/PTY; same stdout and HEAD/index entries/file bytes verified; optional Git metadata writes are measured, never applied to user repositories; not a release gate',node:process.version,lfs:cp.execFileSync('git',['lfs','version'],{encoding:'utf8'}).trim(),results};fs.writeFileSync('/tmp/alune-p9-status-optional-locks.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(results.flatMap(r=>[false,true].map(optional=>{const rows=r.rows.filter(x=>x.optionalIndexWrites===optional),s=rows.map(x=>x.elapsedMs).sort((a,b)=>a-b);return {profile:r.profile,optionalIndexWrites:optional,p50:s[20],p95:s[38],indexChanges:rows.filter(x=>x.indexChanged).length};}))));
}finally{fs.rmSync(root,{recursive:true,force:true});}
