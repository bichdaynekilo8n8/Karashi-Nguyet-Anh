// Transport contract only. Test fixtures never run in the browser build.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {Saves}=require('./dist/storage'),{World}=require('./dist/world')
const requests=[],replies=[];
const ctx={window:{cloudConfig:{url:'https://example.invalid',key:'test'}},sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},location:{hash:''},URLSearchParams,AbortSignal,Saves,
 fetch:async(path,req)=>{
  requests.push({path,...req});const next=replies.shift();if(!next)throw new TypeError('offline');
  return new Response(JSON.stringify(next[1]),{status:next[0]})
 }}
const api=vm.runInNewContext(fs.readFileSync('dist/cloud.js','utf8')+';Cloud',ctx)
async function run(){
 const d=World.fresh()
 await assert.rejects(api.push(1,0,d),/đăng nhập/)
 replies.push([200,{access_token:'a',refresh_token:'r'}],[200,1],[409,{}],[401,{}],[200,{access_token:'b',refresh_token:'c'}],[200,[{revision:2,payload:d}]])
 await api.account('login','player@example.invalid','test')
 assert.equal(await api.push(1,0,d),1);assert.deepEqual(JSON.parse(requests.at(-1).body),{n:1,expected:0,doc:d})
 await assert.rejects(api.push(1,0,d),/Xung đột/)
 const row=await api.pull(1);assert.equal(row.rev,2);assert.deepEqual(row.data,d)
 assert.equal(requests.at(-1).headers.Authorization,'Bearer b')
 await assert.rejects(api.pull(2),/offline/)
 await assert.rejects(api.account('logout'),/offline/);assert.equal(api.logged(),false)
 console.log('Cloud transport contract passed (offline fixtures)')
}
run().catch(e=>{console.error(e);process.exitCode=1})
