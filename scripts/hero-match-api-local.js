import http from 'node:http';
import {mkdirSync} from 'node:fs';
import {createLocalMatchDB} from './hero-match-local-db.js';
import {createHeroMatchWorker} from '../workers/hero-match/worker.js';
mkdirSync('.artifacts/hero-match',{recursive:true});const DB=createLocalMatchDB(process.env.HERO_MATCH_LOCAL_DB??'.artifacts/hero-match/local.sqlite');
const env={DB,ENVIRONMENT:'local',ALLOWED_ORIGINS:'http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:5282'};
const worker=createHeroMatchWorker(),server=http.createServer(async(req,res)=>{try{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>8192){res.writeHead(413).end();return;}chunks.push(chunk);}const request=new Request('http://127.0.0.1:8787'+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});const response=await worker.fetch(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch{res.writeHead(503).end();}});
server.listen(8787,'127.0.0.1',()=>console.log('Hero Match local API: http://127.0.0.1:8787 (local SQLite only; no Cloudflare connection)'));
function stop(){server.close(()=>{DB.close();process.exit(0);});}process.on('SIGINT',stop);process.on('SIGTERM',stop);
