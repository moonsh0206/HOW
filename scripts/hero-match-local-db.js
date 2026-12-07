import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function createLocalMatchDB(file=':memory:'){
 const sqlite=new DatabaseSync(file);sqlite.exec(readFileSync(new URL('../workers/hero-match/migrations/0001_results.sql',import.meta.url),'utf8'));
 let queue=Promise.resolve();
 function prepare(sql){let values=[];const statement={write:/^\s*(INSERT|DELETE|UPDATE|REPLACE)\b/i.test(sql),bind(...args){values=args;return statement;},async first(){return sqlite.prepare(sql).get(...values)??null;},async all(){return {results:sqlite.prepare(sql).all(...values)};},async run(){const result=sqlite.prepare(sql).run(...values);return {success:true,meta:{changes:Number(result.changes)},results:[]};}};return statement;}
 return {prepare,batch(statements){const job=queue.then(async()=>{sqlite.exec('BEGIN');try{const results=[];for(const stmt of statements)results.push(stmt.write?await stmt.run():{...await stmt.all(),success:true,meta:{changes:0}});sqlite.exec('COMMIT');return results;}catch(error){sqlite.exec('ROLLBACK');throw error;}});queue=job.catch(()=>{});return job;},close(){sqlite.close();},sqlite};
}
