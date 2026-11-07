// Measures the current production HTTP/Socket.IO path in disposable repositories.
// Cold means a fresh application process, NOT a flushed operating-system cache.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fork, execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');

// Diagnostic only: extra output markers and observers alter timing; never a release gate.
const wall = () => performance.timeOrigin + performance.now();
const markers = new Map();
function diagnosticCommand() {
  const code = `const {performance}=require("node:perf_hooks");const now=()=>performance.timeOrigin+performance.now();process.stdout.write("\\nALUNE_DIAG_BEGIN:"+now()+"\\n");process.stdout.write("X".repeat(65536));process.stdout.write("\\nALUNE_DIAG_END:"+now()+"\\nALUNE_BENCH_DONE\\n");`;
  const quote = s => "'" + s.replaceAll("'", "'\\''") + "'";
  return JSON.stringify(process.execPath) + ' -e ' + quote(code) + '\r';
}
function recordMarkers(output, id) {
  const mark = markers.get(id) || {};
  for (const [key, re] of [['begin', /\r?\nALUNE_DIAG_BEGIN:([0-9.]+)\r?\n/], ['end', /\r?\nALUNE_DIAG_END:([0-9.]+)\r?\n/]]) {
    const match=output.match(re);
    if(match && mark[key]===undefined){mark[key]=Number(match[1]);mark[key+'Received']=wall();}
  }
  markers.set(id,mark);
}
function terminalPhases(id,start) {
  const m=markers.get(id);
  if(!m?.begin || !m?.end) throw Error('Missing child timestamp markers');
  markers.delete(id);
  return {childStartupMs:m.begin-(performance.timeOrigin+start),childWriteMs:m.end-m.begin,postWriteTransitMs:m.endReceived-m.end,completionPollMs:wall()-m.endReceived};
}

const root = '/Users/clean/Desktop/alune-p8-p9';
const sourceRoot = process.env.ALUNE_BASELINE_SOURCE_ROOT || root;
const readsOnly = process.env.ALUNE_BASELINE_READS_ONLY === '1';
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A common core-HTTP caller keeps cold measurements independent of whether the
// application happened to initialize fetch/Undici while loading its own services.
// First-request socket setup and response decoding remain inside the timer.
function readHttp(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const request = require('node:http').get(
      url,
      { headers, signal: AbortSignal.timeout(30000) },
      (response) => {
        response.setEncoding('utf8');
        let body = '';
        response.on('data', (chunk) => {
          body += chunk;
          if (body.length > 32 * 1024 * 1024)
            response.destroy(new Error('Benchmark response exceeded budget'));
        });
        response.once('error', reject);
        response.once('end', () => {
          if (response.statusCode < 200 || response.statusCode >= 300)
            return reject(new Error(`HTTP ${response.statusCode}: ${body}`));
          try {
            resolve(
              response.headers['content-type']?.includes('application/json')
                ? JSON.parse(body)
                : body,
            );
          } catch (error) {
            reject(error);
          }
        });
      },
    );
    request.once('error', reject);
  });
}

async function worker() {
  const [repo, count, data] = process.argv.slice(3);
  process.env.ALUNE_DATA_DIR = data;
  process.env.SHELL = '/bin/sh';
  process.env.PS1 = 'ALUNE_BASELINE> ';
  const { startServer } = require(path.join(sourceRoot, 'apps/server/dist/bootstrap'));
  const { RepositoryService } = require(
    path.join(sourceRoot, 'apps/server/dist/repository/repository.service'),
  );
  const { io } = require('/Users/clean/Desktop/alune-p8-p9/node_modules/socket.io-client');
  const token = randomUUID();
  const app = await startServer({
    port: 0,
    host: '127.0.0.1',
    token,
    webRoot: path.join(root, 'apps/web/dist'),
  });
  let socket;
  const stop = async () => {
    socket?.disconnect();
    await app.close();
    process.exit(1);
  };
  process.once('SIGTERM', stop);
  try {
    const record = await app.get(RepositoryService).addLocal(repo);
    const base = `http://127.0.0.1:${app.getHttpServer().address().port}`;
    const get = (suffix) =>
      readHttp(`${base}/api/repositories/${record.id}/${suffix}`, {
        Authorization: `Bearer ${token}`,
      });
    const states = new Map();
    const outputs = new Map();
    if (!readsOnly) {
      socket = io(base + '/terminal', {
        transports: ['websocket'],
        reconnection: false,
        extraHeaders: { Authorization: `Bearer ${token}` },
      });
      socket.on('terminal:state', (state) => states.set(state.id, state));
      socket.on('terminal:output', (packet) => {
        outputs.set(packet.sessionId, (outputs.get(packet.sessionId) || '') + packet.data);
        recordMarkers(outputs.get(packet.sessionId), packet.sessionId);
        socket.emit('terminal:ack', { sessionId: packet.sessionId, sequence: packet.sequence });
      });
      await new Promise((resolve, reject) => {
        socket.once('connect', resolve);
        socket.once('connect_error', reject);
      });
    }
    const request = async (name, body) => {
      const reply = await socket.timeout(10000).emitWithAck('terminal:' + name, body);
      if (!reply.ok) throw new Error(reply.error);
      return reply.value;
    };
    const until = async (check) => {
      const started = performance.now();
      while (!check()) {
        if (performance.now() - started > 10000) throw new Error('PTY benchmark timed out');
        await delay(1);
      }
    };
    const rows = [];
    for (let i = 0; i < Number(count); i++) {
      const row = {};
      for (const [name, suffix] of [
        ['status', 'status?foreground=true'],
        ['diff', 'diff?file=tracked.txt'],
        ['history', 'log?limit=50'],
      ]) {
        const start = performance.now();
        const result = await get(suffix);
        row[name] = performance.now() - start;
        // Guard against a successful response returning no useful fixture data.
        if (
          result == null ||
          (name === 'status' && !result.files?.some((file) => file.path === 'tracked.txt')) ||
          (name === 'history' && result.commits?.length !== 50) ||
          (name === 'diff' && !JSON.stringify(result).includes('modified'))
        ) {
          throw new Error(`Invalid ${name} fixture response`);
        }
      }
      if (!readsOnly) {
        const id = randomUUID();
        await request('create', { requestId: id, repositoryId: record.id, cols: 80, rows: 24 });
        await until(() => states.get(id)?.state === 'running');
        const start = performance.now();
        await request('input', {
          sessionId: id,
          data: diagnosticCommand(),
        });
        await until(() => (outputs.get(id) || '').includes('\r\nALUNE_BENCH_DONE\r\n'));
        row.terminalOutput = performance.now() - start;
        row.terminalPhases = terminalPhases(id,start);
        if ((outputs.get(id).match(/X/g) || []).length < 65536)
          throw new Error('Truncated PTY output');
        await request('close', { sessionId: id, confirmed: true });
        outputs.delete(id);
        states.delete(id);
      }
      rows.push(row);
    }
    process.send({ rows, nodeMaxRssKiB: process.resourceUsage().maxRSS });
  } finally {
    process.removeListener('SIGTERM', stop);
    socket?.disconnect();
    await app.close();
  }
}

// Same HTTP request boundary as P0, with only a thin query bridge in the caller.
// The measured descendant set includes the real standalone Agent process.
async function agentReadWorker() {
  if (!readsOnly) throw new Error('Agent P3 measurements require ALUNE_BASELINE_READS_ONLY=1');
  const [repo, count, data] = process.argv.slice(3);
  const { createServer } = require('node:http');
  const { spawnAgent } = require('../packages/agent-client/dist/node');
  const agent = spawnAgent(process.execPath, [
    path.join(root, 'packages/agent/bin/alune-agent.cjs'),
    'serve',
    '--data-dir',
    data,
  ]);
  let server;
  const stop = async () => {
    await agent.close();
    server?.close();
    process.exit(1);
  };
  process.once('SIGTERM', stop);
  try {
    await agent.client.initialize();
    const registered = await agent.client.registerRepository(repo);
    const routes = {
      status: ['status', { foreground: true }],
      diff: ['diff', { file: 'tracked.txt' }],
      log: ['log', { count: 50 }],
    };
    server = createServer(async (req, res) => {
      try {
        const name = new URL(req.url, 'http://localhost').pathname.split('/').at(-1);
        const route = routes[name];
        if (!route) {
          res.writeHead(404).end();
          return;
        }
        const result = await agent.client.readRepository(registered.resource, route[0], route[1]);
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));
      } catch (error) {
        res.writeHead(500).end(String(error));
      }
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/repositories/${registered.id}`;
    const rows = [];
    for (let i = 0; i < Number(count); i++) {
      const row = {};
      for (const [name, suffix] of [
        ['status', 'status?foreground=true'],
        ['diff', 'diff?file=tracked.txt'],
        ['history', 'log?limit=50'],
      ]) {
        const start = performance.now();
        const result = await readHttp(`${base}/${suffix}`);
        row[name] = performance.now() - start;
        if (
          result == null ||
          (name === 'status' && !result.files?.some((f) => f.path === 'tracked.txt')) ||
          (name === 'history' && result.commits?.length !== 50) ||
          (name === 'diff' && !result.includes('modified'))
        )
          throw new Error(`Invalid ${name} fixture response`);
      }
      rows.push(row);
    }
    process.send({ rows, nodeMaxRssKiB: process.resourceUsage().maxRSS });
  } finally {
    process.removeListener('SIGTERM', stop);
    if (server) await new Promise((resolve) => server.close(resolve));
    await agent.close();
  }
}

function processTable() {
  return execFileSync('ps', ['-axo', 'pid=,ppid=,rss='], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((line) => line.trim().split(/\s+/).map(Number));
}
async function runWorker(repo, count, data, env = process.env) {
  const child = fork(__filename, ['--worker', repo, String(count), data], {
    stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
    env,
  });
  let errors = '';
  child.stderr.on('data', (chunk) => {
    errors = (errors + chunk).slice(-8000);
  });
  let result;
  const seen = new Set([child.pid]);
  let peakRssKiB = 0;
  let peakProcesses = 0;
  const sample = () => {
    const table = processTable();
    const active = new Set([child.pid]);
    let added;
    do {
      added = false;
      for (const [pid, ppid] of table)
        if (active.has(ppid) && !active.has(pid)) {
          active.add(pid);
          seen.add(pid);
          added = true;
        }
    } while (added);
    const members = table.filter(([pid]) => active.has(pid));
    peakRssKiB = Math.max(
      peakRssKiB,
      members.reduce((sum, row) => sum + row[2], 0),
    );
    peakProcesses = Math.max(peakProcesses, members.length);
  };
  const monitor = setInterval(sample, 25);
  const timeout = setTimeout(() => child.kill('SIGTERM'), 60000);
  try {
    await new Promise((resolve, reject) => {
      child.on('message', (message) => {
        result = message;
      });
      child.once('error', reject);
      child.once('exit', (code, signal) =>
        code === 0 ? resolve() : reject(new Error(`Worker ${code ?? signal}: ${errors}`)),
      );
    });
    if (!result) throw new Error('Worker returned no measurements');
    await delay(100);
    const remaining = processTable()
      .filter(([pid]) => seen.has(pid))
      .map(([pid]) => pid);
    return { ...result, peakRssKiB, peakProcesses, remainingProcesses: remaining };
  } finally {
    clearInterval(monitor);
    clearTimeout(timeout);
  }
}


async function diagnostic() {
  const assert=require('node:assert/strict');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'alune-p9-phases-'));
  const config=path.join(temp,'gitconfig'); fs.writeFileSync(config,'');
  process.env.GIT_CONFIG_GLOBAL=config;process.env.GIT_CONFIG_NOSYSTEM='1';
  const results=[];
  try {
    const lfs=execFileSync('git',['lfs','version'],{encoding:'utf8'}).trim();
    for(const [name,isLfs] of [['large-file',false],['lfs',true]]) {
      const repo=path.join(temp,name);fs.mkdirSync(repo);
      const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',stdio:'pipe'});
      git('init','-qb','main');git('config','user.name','Latency fixture');git('config','user.email','latency@example.invalid');git('config','commit.gpgSign','false');
      if(isLfs){git('lfs','install','--local');git('lfs','track','*.bin');}
      for(let i=0;i<20;i++)fs.writeFileSync(path.join(repo,'file-'+i+'.txt'),'fixture\n');
      fs.writeFileSync(path.join(repo,'large.bin'),Buffer.alloc(64*1024*1024,42));
      fs.writeFileSync(path.join(repo,'tracked.txt'),'baseline\n');git('add','.');git('commit','-qm','fixture');
      for(let i=0;i<60;i++)git('commit','--allow-empty','-qm','history '+i);
      fs.appendFileSync(path.join(repo,'tracked.txt'),'modified\n');
      const fd=fs.openSync(path.join(repo,'large.bin'),'r+');fs.writeSync(fd,Buffer.from('modified'),0,8,1024);fs.closeSync(fd);
      // Fixed order, reversed for the second profile; 41 cycles per worker.
      const order=isLfs?[false,true]:[true,false];
      for(const candidate of order){
        const before=[git('rev-parse','HEAD'),git('ls-files','--stage'),git('status','--porcelain')];
        const loadBefore=os.loadavg();
        const run=await runWorker(repo,41,path.join(temp,name+'-'+candidate),{...process.env,ALUNE_BASELINE_UI:candidate?'1':'0'});
        assert.equal(run.rows.length,41);assert.deepEqual([git('rev-parse','HEAD'),git('ls-files','--stage'),git('status','--porcelain')],before);
        assert.deepEqual(run.remainingProcesses,[]);
        results.push({name,candidate,loadBefore,loadAfter:os.loadavg(),...run});
        console.error('Diagnosed '+name+' '+(candidate?'candidate':'frozen'));
      }
    }
    const report={source:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),scope:'Diagnostic only, not a release gate: added PTY child timestamps, 41 warm cycles including the first; only large-file/LFS, order reversed for second profile; no full cold or four-profile matrix; 25ms process sampler retained. No Chromium/SSH/OS-cold timing.',node:process.version,lfs,results};
    fs.writeFileSync('/tmp/alune-p9-terminal-diagnostic/report.json',JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(results.map(r=>{const p95=key=>r.rows.map(x=>key==='terminalOutput'?x[key]:x.terminalPhases[key]).sort((a,b)=>a-b)[38];return {name:r.name,candidate:r.candidate,terminalP95Ms:p95('terminalOutput'),startupP95Ms:p95('childStartupMs'),postWriteTransitP95Ms:p95('postWriteTransitMs'),pollP95Ms:p95('completionPollMs')};})));
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
(process.argv[2]==='--worker'?(process.env.ALUNE_BASELINE_UI==='1'?require('./ui-worker.cjs')(...process.argv.slice(3)):worker()):diagnostic()).catch(error=>{console.error(error);process.exitCode=1;});
