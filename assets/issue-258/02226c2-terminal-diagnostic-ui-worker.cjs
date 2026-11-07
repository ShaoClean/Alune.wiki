// P8 transport-side counterpart to the production HTTP/Socket.IO worker.
// Includes the launcher IPC, routing lookup and decoding; excludes the Chromium render pass.
module.exports = async function uiBenchmarkWorker(repo, count, directory) {
  const path = require('node:path');
  const {performance} = require('node:perf_hooks');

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

  const { randomUUID } = require('node:crypto');
  const { launchUiAgent, AgentClient, frameTransport } = require('/Users/clean/Desktop/alune-p8-p9/packages/agent-client/dist/node.js');
  process.env.SHELL = '/bin/sh';
  process.env.PS1 = 'ALUNE_BASELINE> ';
  const bundle = process.env.ALUNE_BENCH_PACKAGE;
  const runtime = bundle
    ? path.resolve(bundle, process.platform === 'win32' ? 'runtime/node.exe' : 'runtime/bin/node')
    : process.execPath;
  const entry = bundle
    ? path.resolve(bundle, 'node_modules/@alune/agent/bin/alune-agent.cjs')
    : path.resolve(__dirname, '../../packages/agent/bin/alune-agent.cjs');
  const host = await launchUiAgent(runtime, entry, directory);
  const c = new AgentClient(frameTransport(await host.open('workspace')));
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const stop = () => {
    void host.close();
  };
  process.once('SIGTERM', stop);
  try {
    await c.initialize();
    await c.subscribe(['terminal:output', 'terminal:state', 'terminal:removed']);
    let session,
      output = '',
      running = false;
    c.onEvent(({ type, payload }) => {
      if (type === 'terminal:output' && payload.sessionId === session) {
        output += payload.data;
        recordMarkers(output, payload.sessionId);
        void c
          .request('terminals.ack', { sessionId: session, sequence: payload.sequence })
          .catch(() => {});
      } else if (type === 'terminal:state' && payload.id === session)
        running = payload.state === 'running';
    });
    const { resource } = await c.registerRepository(repo);
    const until = async (f) => {
      const end = performance.now() + 10000;
      while (!f()) {
        if (performance.now() > end) throw Error('PTY benchmark timed out');
        await delay(1);
      }
    };
    const rows = [];
    for (let i = 0; i < count; i++) {
      const row = {};
      for (const [name, kind, params] of [
        ['status', 'status', { foreground: true }],
        ['diff', 'diff', { file: 'tracked.txt' }],
        ['history', 'log', { count: 50 }],
      ]) {
        const start = performance.now();
        const owner = await c.getRepository(resource);
        const value = await c.readRepository(owner.resource, kind, params);
        row[name] = performance.now() - start;
        if (
          (name === 'status' && !value.files.some((f) => f.path === 'tracked.txt')) ||
          (name === 'history' && value.commits.length !== 50) ||
          (name === 'diff' && !value.includes('modified'))
        )
          throw Error('Invalid ' + name + ' result');
      }
      session = randomUUID();
      running = false;
      output = '';
      await c.request('terminals.create', { resource, requestId: session, cols: 80, rows: 24 });
      await until(() => running);
      const start = performance.now();
      await c.request('terminals.input', {
        sessionId: session,
        data: diagnosticCommand(),
      });
      await until(() => output.includes('\r\nALUNE_BENCH_DONE\r\n'));
      row.terminalOutput = performance.now() - start;
      row.terminalPhases = terminalPhases(session,start);
      if ((output.match(/X/g) || []).length < 65536) throw Error('Truncated PTY output');
      await c.request('terminals.close', { sessionId: session, confirmed: true });
      rows.push(row);
    }
    process.send({ rows, nodeMaxRssKiB: process.resourceUsage().maxRSS });
  } finally {
    process.off('SIGTERM', stop);
    c.close();
    await host.close();
  }
};
