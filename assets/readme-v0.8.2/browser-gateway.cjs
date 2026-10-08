// Screenshot-only loopback gateway. Requires an unpredictable session cookie for HTTP and WS.
const fs = require('node:fs');
const http = require('node:http');
const crypto = require('node:crypto');
const statePath = process.argv[2];
if (!statePath) throw new Error('Pass the fixture-state.json path from readme-fixture.cjs');
const state = JSON.parse(fs.readFileSync(statePath));
const key = crypto.randomBytes(32).toString('hex');
const upstream = new URL(state.url);
const authenticated = req => (req.headers.cookie || '').split('; ').includes(`alune_demo=${key}`);
function request(req) {
 return http.request({hostname:upstream.hostname,port:upstream.port,path:req.url,method:req.method,headers:{...req.headers,host:upstream.host,authorization:`Bearer ${state.token}`}});
}
const server = http.createServer((req,res)=>{
 if (req.url === `/__demo/${key}`) {
  res.writeHead(302,{'Set-Cookie':`alune_demo=${key}; HttpOnly; SameSite=Strict; Path=/`,Location:`/repositories/${state.local.id}`,'Cache-Control':'no-store'}); res.end(); return;
 }
 if (!authenticated(req)) {res.writeHead(401);res.end('Unauthorized');return;}
 const remote=request(req);remote.on('response',r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});remote.on('error',()=>{res.writeHead(502);res.end();});req.pipe(remote);
});
server.on('upgrade',(req,socket,head)=>{
 if(!authenticated(req)){socket.end('HTTP/1.1 401 Unauthorized\r\n\r\n');return;}
 const remote=request(req);
 remote.on('upgrade',(r,connection,upHead)=>{
  socket.write(`HTTP/1.1 ${r.statusCode} ${r.statusMessage}\r\n`+Object.entries(r.headers).map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');
  if(head.length) connection.write(head);if(upHead.length) socket.write(upHead);
  connection.pipe(socket);socket.pipe(connection);
  connection.on('error',()=>socket.destroy());socket.on('error',()=>connection.destroy());
 });remote.on('error',()=>socket.destroy());remote.end();
});
server.listen(0,'127.0.0.1',()=>{
 state.browserUrl=`http://127.0.0.1:${server.address().port}`;
 state.browserAuthUrl=`${state.browserUrl}/__demo/${key}`;
 fs.writeFileSync(statePath,JSON.stringify(state,null,2),{mode:0o600});
 console.log('Open this temporary demo session URL locally: '+state.browserAuthUrl);
});
