// Check the actual P0 shared API, not a subset copied from the new packages.
// This is a compile-time DTO/function-signature check; runtime effects require
// their own assertion. Old code is read from Git into a temporary directory.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';

const root=process.cwd(),ts=createRequire(path.join(root,'package.json'))('typescript'),baseline='3c05f640fcc1a04c864e47bfc2880483ad48c984';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alune-p0-models-'));
try{
 const archive=execFileSync('git',['archive',baseline,'packages/shared/src'],{cwd:root});
 execFileSync('tar',['-xf','-','-C',dir],{input:archive});
 const old=path.join(dir,'packages/shared/src/index.ts');
 const targets=['domain','protocol'].map(name=>[name,path.join(root,'packages',name,'src/index.ts')]);
 const options={target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,strict:true,skipLibCheck:true,noEmit:true,
  paths:Object.fromEntries(targets.map(([name,file])=>['@alune/'+name,[file]]))};
 const program=ts.createProgram([old,...targets.map(t=>t[1])],options);
 const checker=program.getTypeChecker();
 const diagnostics=ts.getPreEmitDiagnostics(program);
 if(diagnostics.length)throw Error(ts.formatDiagnostics(diagnostics,{getCurrentDirectory:()=>root,getNewLine:()=>'\n',getCanonicalFileName:n=>n}));
 const unalias=s=>s.flags&ts.SymbolFlags.Alias?checker.getAliasedSymbol(s):s;
 const symbols=file=>new Map(checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file))).map(s=>[s.name,unalias(s)]));
 const candidates=targets.map(([name,file])=>[name,symbols(file)]);
 const rows=[];
 for(const [name,previous] of symbols(old)){
   const owner=candidates.find(([,exports])=>exports.has(name));
   const row={name,file:path.relative(dir,previous.declarations[0].getSourceFile().fileName).split(path.sep).join('/'),owner:owner?.[0],checks:[],compatible:true};
   if(!owner)row.compatible=false;
   else {
     const next=owner[1].get(name);
     const equal=(left,right)=>checker.isTypeAssignableTo(left,right)&&checker.isTypeAssignableTo(right,left);
     if(previous.flags&ts.SymbolFlags.Type){
       const params=previous.declarations.find(d=>d.typeParameters?.length)?.typeParameters;
       let ok;
       if(params){
         // Distinct declared T symbols are not assignable to one another.
         // Generic function signatures correctly alpha-rename and compare them.
         const generics=params.map(p=>p.getText()).join(','),args=params.map(p=>p.name.text).join(',');
         const file=path.join(dir,'compare-'+name+'.ts');
         fs.writeFileSync(file,`import type * as Old from './packages/shared/src';import type * as New from '@alune/${owner[0]}';\n
           type OldType=<${generics}>()=>Old.${name}<${args}>;type NewType=<${generics}>()=>New.${name}<${args}>;
           declare const old:OldType;declare const next:NewType;const forward:NewType=old;const reverse:OldType=next;`);
         const genericProgram=ts.createProgram([file],options);
         ok=ts.getPreEmitDiagnostics(genericProgram).length===0;
       }else ok=Boolean(next.flags&ts.SymbolFlags.Type)&&equal(checker.getDeclaredTypeOfSymbol(previous),checker.getDeclaredTypeOfSymbol(next));
       row.checks.push({check:params?'generic type signature, both directions':'type, both directions',ok});row.compatible&&=ok;
     }
     if(previous.flags&ts.SymbolFlags.Value){
       const value=s=>checker.getTypeOfSymbolAtLocation(s,s.valueDeclaration??s.declarations[0]);
       const ok=Boolean(next.flags&ts.SymbolFlags.Value)&&equal(value(previous),value(next));row.checks.push({check:'value signature, both directions',ok});row.compatible&&=ok;
     }
   }
   rows.push(row);
 }
 const archiveProgram=ts.createProgram([old],{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,moduleResolution:ts.ModuleResolutionKind.Node10,skipLibCheck:true,outDir:path.join(dir,'dist'),rootDir:path.dirname(old)});
 if(archiveProgram.emit().emitSkipped)throw Error('Could not compile frozen models');
 const req=createRequire(path.join(root,'package.json')),oldValues=req(path.join(dir,'dist/index.js')),owners={domain:req('@alune/domain'),protocol:req('@alune/protocol')};
 const patch='@@ -1,2 +1,2 @@\n same\n-before\n+after\n@@ -9 +11 @@\n-旧\n+新';
 const marker='before\n<<<<<<< HEAD\nours\n||||||| base\nbase\n=======\ntheirs\n>>>>>>> topic\nafter\n';
 const blocks=oldValues.conflictBlocks(marker),commits=['a','b'].map(hash=>({hash,message:hash,author:'dev',published:false}));
 const patches=['',patch,'Binary files a and b differ',patch.replaceAll('\n','\r\n'),'@@ malformed @@\n+bad','@@ -1,0 +1,1 @@\n+😀'];
 const files=[...['added','deleted','modified','untracked'].flatMap(status=>[false,true].flatMap(staged=>[undefined,'submodule','directory','worktree','repository'].map(kind=>({path:'a',status,staged,kind,repositoryPath:kind?'a':undefined,submodule:{commitChanged:true}})))),{path:'unsafe\n/',status:'untracked',staged:false},{path:'x',status:'modified',staged:false,conflicted:true}];
 const conflicts=[marker,marker.replaceAll('\n','\r\n'),'',marker.slice(0,22),marker+marker];
 const samples={
 diffImageMediaType:['a.PNG','weird.x','a.jpg','x.svg','无扩展','.gif'].map(x=>[x]),
 terminalNeedsConfirmation:['connecting','running','failed','exited','disconnected'].map(state=>[{state}]),
 changeActions:files.map(f=>[f]),changeKindLabel:files.map(f=>[f]),
 parsePatchHunks:patches.map(x=>[x]),pullRequestDiffLines:patches.map(x=>[x]),
 pullRequestRange:['LEFT','RIGHT','unknown'].flatMap(side=>[[1,1],[1,2],[2,11],[0,1],[9,9]].map(([startLine,endLine])=>[patch,{side,startLine,endLine}])),
 parseConflictMarkers:conflicts.map(x=>[x]),conflictBlocks:conflicts.map(x=>[x]),
 resolveConflictBlock:['current','incoming','both'].flatMap(c=>[[marker,blocks[0].index,c,blocks[0].raw],[marker,0,c,'stale']]),
 previewRebasePlan:['pick','drop','squash','fixup','reword','bad'].map(action=>[commits,[{hash:'a',action:'pick'},{hash:'b',action,message:'changed'}]]),
 parseLfsPointer:['','binary','version https://git-lfs.github.com/spec/v1\noid sha256:'+'f'.repeat(64)+'\nsize 42\n','version https://git-lfs.github.com/spec/v1\noid sha256:bad\nsize 1','x'.repeat(1025)].map(x=>[x])
 };
 const outcome=(fn,args)=>{try{return {result:fn(...args)}}catch(e){return {error:e.constructor.name,message:e.message}}};
 for(const row of rows.filter(r=>Object.hasOwn(oldValues,r.name))){
   const oldFn=oldValues[row.name],next=owners[row.owner][row.name];
   if(row.name==='ConflictMarkerError'){assert.equal(new oldFn('example').message,new next('example').message);assert(new next() instanceof Error);row.runtimeSamples=1;}
   else if(typeof oldFn!=='function'){assert.deepEqual(next,oldFn,row.name);row.runtimeSamples=1;}
   else{assert(samples[row.name],row.name+' needs runtime scenarios');for(const args of samples[row.name])assert.deepEqual(outcome(next,args),outcome(oldFn,args),row.name);row.runtimeSamples=samples[row.name].length;}
 }
 const result={baseline,sha:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),rows};
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');
 const failed=rows.filter(r=>!r.compatible).map(r=>r.name);
 console.log(JSON.stringify({exports:rows.length,compatible:rows.length-failed.length,failed}));
 if(failed.length)process.exitCode=1;
}finally{fs.rmSync(dir,{recursive:true,force:true});}
