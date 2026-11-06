// Diagnostic only: observer/child timings alter execution and are not gate evidence.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { performance, PerformanceObserver } = require('node:perf_hooks');
const bundle = '/tmp/alune-p9-resume-42faf90-runtime';
const { launchUiAgent, AgentClient, frameTransport } = require(path.join(bundle, 'node_modules/@alune/agent-client/dist/node'));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'alune-p9-gc-'));
const repo = path.join(root, 'repo'), events = path.join(root, 'events.jsonl');
fs.mkdirSync(repo); fs.writeFileSync(events, '');
process.env.GIT_CONFIG_GLOBAL = path.join(root, 'gitconfig');
process.env.GIT_CONFIG_NOSYSTEM = '1'; fs.writeFileSync(process.env.GIT_CONFIG_GLOBAL, '');
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { stdio: 'pipe' });
const now = () => performance.timeOrigin + performance.now();
let host, client;
(async () => {
  try {
    git('init', '-qb', 'main'); git('config', 'user.name', 'Diagnostic');
    git('config', 'user.email', 'fixture@example.invalid'); git('config', 'commit.gpgSign', 'false');
    git('lfs', 'install', '--local'); git('lfs', 'track', '*.bin');
    for (let i = 0; i < 20; i++) fs.writeFileSync(path.join(repo, `file-${i}.txt`), `fixture ${i}\n`);
    fs.writeFileSync(path.join(repo, 'large.bin'), Buffer.alloc(64 * 1024 * 1024, 42));
    fs.writeFileSync(path.join(repo, 'tracked.txt'), 'baseline\n'); git('add', '.'); git('commit', '-qm', 'fixture');
    for (let i = 0; i < 60; i++) git('commit', '--allow-empty', '-qm', 'history ' + i);
    fs.appendFileSync(path.join(repo, 'tracked.txt'), 'modified\n');
    const fd = fs.openSync(path.join(repo, 'large.bin'), 'r+');
    fs.writeSync(fd, Buffer.from('modified'), 0, 8, 1024); fs.closeSync(fd);
    const wrapper = path.join(root, 'observer.cjs');
    fs.writeFileSync(wrapper, `
      const fs=require('node:fs'),cp=require('node:child_process');
      const {performance,PerformanceObserver}=require('node:perf_hooks');
      const now=()=>performance.timeOrigin+performance.now();
      const record=e=>fs.appendFileSync(${JSON.stringify(events)},JSON.stringify(e)+'\\n');
      new PerformanceObserver(list=>{for(const e of list.getEntries())record({type:'gc',start:performance.timeOrigin+e.startTime,duration:e.duration,detail:e.detail});}).observe({entryTypes:['gc']});
      const spawn=cp.spawn;
      cp.spawn=function(command,args,options){
        const start=now(),usage=process.resourceUsage();
        const child=spawn.call(this,command,args,options),spawnMs=now()-start;
        if(command==='git'){
          let firstByte;
          child.stdout?.once('data',()=>{firstByte=now()-start;});
          child.once('close',code=>{const end=now(),after=process.resourceUsage();record({type:'git',args,start,duration:end-start,spawnMs,firstByte,code,agentUserCpuMs:(after.userCPUTime-usage.userCPUTime)/1000,agentSystemCpuMs:(after.systemCPUTime-usage.systemCPUTime)/1000});});
        }
        return child;
      };
      require(${JSON.stringify(path.join(bundle, 'node_modules/@alune/agent/bin/alune-agent.cjs'))});
    `);
    const parentGc = [];
    const observer = new PerformanceObserver((list) => parentGc.push(...list.getEntries().map((e) => ({ start: performance.timeOrigin + e.startTime, duration: e.duration }))));
    observer.observe({ entryTypes: ['gc'] });
    host = await launchUiAgent(path.join(bundle, 'runtime/bin/node'), wrapper, path.join(root, 'state'));
    client = new AgentClient(frameTransport(await host.open('workspace'))); await client.initialize();
    const { resource } = await client.registerRepository(repo), rows = [];
    for (let i = 0; i < 41; i++) {
      for (const [kind, params] of [['status', { foreground: true }], ['diff', { file: 'tracked.txt' }], ['log', { count: 50 }]]) {
        const start = now(), owner = await client.getRepository(resource);
        const value = await client.readRepository(owner.resource, kind, params);
        const end = now();
        if (kind === 'status' && !value.files.some((f) => f.path === 'tracked.txt')) throw Error('status fixture');
        if (kind === 'diff' && !value.includes('modified')) throw Error('diff fixture');
        if (kind === 'log' && value.commits.length !== 50) throw Error('history fixture');
        rows.push({ iteration: i, kind, start, duration: end - start, loadavg: os.loadavg() });
      }
    }
    client.close(); await host.close(); host = null; observer.disconnect();
    const records = fs.readFileSync(events, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
    const gc = records.filter((r) => r.type === 'gc');
    const report = { scope: 'diagnostic only; 41 fixed LFS status/diff/history cycles; no PTY; observers alter timing; not a release gate', source: '42faf9034d008d3c93b159e6191dc677a0c40aa5', rows, records, parentGc };
    fs.writeFileSync('/tmp/alune-p9-resume-42faf90-gc-diagnostic.json', JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ cycles: 41, maxAgentGcMs: Math.max(0, ...gc.map((r) => r.duration)), maxParentGcMs: Math.max(0, ...parentGc.map((r) => r.duration)), slowRequests: rows.filter((r) => (r.kind === 'status' && r.duration > 300) || (r.kind === 'diff' && r.duration > 35)).map((r) => ({ ...r, overlappingGc: gc.filter((g) => g.start < r.start + r.duration && g.start + g.duration > r.start), git: records.filter((g) => g.type === 'git' && g.start >= r.start && g.start <= r.start + r.duration) })) }));
  } finally { client?.close(); await host?.close(); fs.rmSync(root, { recursive: true, force: true }); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
