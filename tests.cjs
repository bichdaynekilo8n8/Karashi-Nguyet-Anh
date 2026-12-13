const assert=require("node:assert/strict");
const K=require('./dist/engine.js').Karashi;
let store={setItem(k,v){this.v=v},getItem(){return this.v}};
let data=K.load(store);
assert.deepEqual(data.best,[0,0,0]);assert.equal(data.open,0);
let t=K.make(0);for(let i=0;i<50;i++)K.step(t,{right:true},i===0?{jump:true}:{});
assert.ok(t.p.x>500);assert.ok(t.p.y<0);K.step(t,{}, {dash:true});assert.ok(t.p.dc>0);
let idle=K.make(0);for(let i=0;i<6000;i++)K.step(idle);
assert.equal(idle.status,'lost');const time=idle.elapsed;K.step(idle);assert.equal(time,idle.elapsed);
for(const mode of [0,1,2]){
for(let index=0;index<3;index++){
 let s=K.make(index,mode),f=0,phase=0,waves=0;
 while(f++<9000&&s.status==='playing'){
   let near=s.mobs.slice().sort((a,b)=>Math.abs(a.x-s.p.x)-Math.abs(b.x-s.p.x))[0];
   let dx=(near?.x??500)-s.p.x;
   K.step(s,{left:dx< -55,right:dx>55,attack:true},{burst:s.p.energy===100&&!!near,jump:near?.state==='warn'&&near.t<.15,dash:near?.state==='warn'&&near.t<.12&&near.nextMove==='rush'});
   for(let e of s.events){if(e.type==='phase')phase++;if(e.type==='wave')waves++}s.events.length=0;
 }
 console.log(mode,index,s.status,'score',s.score,'hp',s.p.hp,'phase',phase,'waves',waves);
 assert.equal(s.status,'won');assert.equal(waves,index===2?1:2);assert.equal(phase,index===2?1:0);
 K.finish(s,data);assert.equal(data.open,Math.min(index+1,2));K.save(store,data);assert.deepEqual(K.load(store),data);
}
data=K.load({});
}
console.log("Tests passed");
