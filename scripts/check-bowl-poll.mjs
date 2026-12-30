import assert from "node:assert/strict";
import {createBowlPollHandler} from "../api/busch-bowl-poll.js";
const files = new Map();
const storage = {
  async get(path) { return files.has(path) ? {statusCode:200,stream:new Blob([files.get(path)]).stream(),blob:{size:files.get(path).length}} : null; },
  async put(path,value) { if(files.has(path)) throw Error("exists"); files.set(path,value); },
  async list({prefix}) { return {blobs:[...files.keys()].filter(s=>s.startsWith(prefix)).map(pathname=>({pathname})),hasMore:false}; }
};
const handler=createBowlPollHandler({storage,environment:"preview"});
async function request(method, cookie, body, origin="https://example.test") {
  const out={headers:{},statusCode:0,body:null};
  const res={setHeader(k,v){out.headers[k]=v},status(n){out.statusCode=n;return this},json(v){out.body=v;return this}};
  await handler({method,headers:{host:"example.test",origin,"content-type":"application/json",...(cookie?{cookie}:{})},body},res);
  return out;
}
let a=await request("GET");
assert.equal(a.body.voted,false);
const ca=a.headers["Set-Cookie"].split(";")[0];
assert.match(ca,/^pedrr_busch_bowl_2026=/);
a=await request("POST",ca,{champion:"david"});
assert.deepEqual(a.body.results,{david:1,randy:0,total:1});
a=await request("POST",ca,{champion:"randy"});
assert.equal(a.body.picks.champion,"david");
assert.equal(a.body.results.total,1);
let b=await request("GET");
const cb=b.headers["Set-Cookie"].split(";")[0];
assert.equal(b.body.results,null);
b=await request("POST",cb,{champion:"randy"});
assert.deepEqual(b.body.results,{david:1,randy:1,total:2});
assert.equal((await request("POST",cb,{champion:"matt"})).statusCode,400);
assert.equal((await request("POST",cb,{champion:"randy"},"https://wrong.test")).statusCode,403);
assert.equal((await request("GET",ca)).body.results.total,2);
assert.equal(files.size,2);
assert.ok([...files.keys()].every(path=>path.startsWith("polls/busch-bowl-2026/preview/")));
console.log("Bowl poll: validated, duplicate-safe, isolated namespace, results after voting, same-origin enforced.");
