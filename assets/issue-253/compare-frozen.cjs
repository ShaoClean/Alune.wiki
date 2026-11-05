const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{randomUUID}=require('node:crypto');
const [candidate,frozen]=process.argv.slice(2);
const current=require(path.join(candidate,'packages/agent-client/dist/node')),old=require(path.join(frozen,'packages/agent-client/dist/node'));
const root=fs.mkdtempSync(path.join(os.tmpdir(),'alune-p4-parity-'));
Object.assign(process.env,{GIT_CONFIG_GLOBAL:path.join(root,'empty'),GIT_CONFIG_NOSYSTEM:'1',GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'git@example.invalid',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'git@example.invalid',GIT_AUTHOR_DATE:'2020-01-01T12:00:00Z',GIT_COMMITTER_DATE:'2020-01-01T12:00:00Z'});
const git=(repo,...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const client=(sdk,version,dir)=>sdk.spawnAgent(process.execPath,[path.join(version,'packages/agent/bin/alune-agent.cjs'),'serve','--data-dir',path.join(root,dir)]);
const repos=['old','new'].map(name=>{const p=path.join(root,name);fs.mkdirSync(p);git(p,'init','-b','main');fs.writeFileSync(path.join(p,'file.txt'),'initial\n');git(p,'add','.');git(p,'commit','-m','initial');return p;});
(async()=>{
  for(const [sdk,version,tag] of [[old,candidate,'old-to-new'],[current,frozen,'new-to-old']]){
    const c=client(sdk,version,tag);
    try{const init=await c.client.initialize();assert.equal(init.protocol.minor,2);assert(!init.capabilities.includes('repositories.write'));
      const r=await c.client.registerRepository(repos[0]);assert.equal((await c.client.readRepository(r.resource,'status',{})).branch,'main');
      await assert.rejects(c.client.request('repositories.write',{}),e=>e.kind==='unknown-method');console.log(tag, 'protocol 1.2 reads passed; writes unavailable');
    }finally{await c.close();}
  }
  const {GitService}=require(path.join(frozen,'apps/server/dist/git/git.service'));
  const previous=new GitService({}, {get:async()=>({source:'local',id:'old',name:'repo',path:repos[0]})});
  const child=client(current,candidate,'current');
  const evidence=[];
  const facts=repo=>[git(repo,'status','--porcelain=v2','-z'),git(repo,'ls-files','--stage','-z'),git(repo,'for-each-ref','--format=%(refname) %(objectname)'),git(repo,'rev-parse','HEAD'),fs.readFileSync(path.join(repo,'file.txt'),'hex')];
  try{
    await child.client.initialize();const {resource}=await child.client.registerRepository(repos[1]);
    const both=async(kind,...args)=>{
      await previous[kind]('old',...args);
      const intent={resource,kind,args};await child.client.writeRepository({...intent,revision:await child.client.prepareRepositoryWrite(intent),operationId:randomUUID()});
      assert.deepEqual(facts(repos[1]),facts(repos[0]),kind);evidence.push(kind);
    };
    for(const r of repos)fs.writeFileSync(path.join(r,'file.txt'),'new\r\n');
    await both('stage',['file.txt']);await both('unstage',['file.txt']);await both('stage',['file.txt']);await both('commit','identical fixture','description');
    await both('createBranch','topic',true);await both('renameBranch','topic','renamed');await both('switchBranch','main');await both('deleteBranch','renamed');
    for(const r of repos)fs.writeFileSync(path.join(r,'file.txt'),'temporarily changed\r\n');
    await both('stash','save',true);await both('stashApply',0);await both('stashDrop',0);await both('checkout',['file.txt']);
    await both('createTag',{name:'t',type:'lightweight'});const oid=git(repos[0],'rev-parse','HEAD').trim();await both('deleteTag',{name:'t',objectHash:oid,confirmed:true});
    await both('reset','soft','HEAD^');console.log(JSON.stringify({frozen:'f171a79',checked:evidence,finalFacts:'HEAD, refs, index entries, porcelain status and file bytes matched at every step'}));
  }finally{await child.close();}
})().finally(()=>fs.rmSync(root,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1;});
