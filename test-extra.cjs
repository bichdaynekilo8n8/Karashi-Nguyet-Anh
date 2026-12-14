const assert=require('node:assert/strict');
const {Karashi:K}=require('./dist/engine'),{World:W}=require('./dist/world'),{Saves}=require('./dist/storage');
const map=new Map(),store={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,String(v))};
store.setItem('karashi.luna.1',JSON.stringify({open:2,best:[50,20,5],level:1}));
const slots=Saves.slots(store,K),d=slots.get(1);
assert.equal(d.level,1);assert.deepEqual(d.best,[50,20,5]);
slots.put(1,d);d.gold=99;slots.put(1,d);assert.equal(slots.get(2).gold,0);
store.setItem('karashi.luna.2.1','broken');assert.equal(slots.get(1).gold,0);
assert.equal(K.load(store).open,2);
assert.throws(()=>Saves.decode('{"version":2}'));
const state=K.make(0);
state.mobs[0].x=500;K.step(state,{},{attack:true});assert.equal(state.damage,0);
for(let i=0;i<8;i++)K.step(state);assert.equal(state.damage,25);
for(let i=0;i<6;i++)K.step(state);K.step(state,{},{attack:true});
for(let i=0;i<10;i++)K.step(state);assert.equal(state.damage,50);
state.events=[];d.checkpoint=state;slots.put(2,d);let cp=slots.get(2).checkpoint;
K.step(cp);K.step(state);assert.deepEqual(cp,state);
for(const action of ['guard','dash','none']){
 const s=K.make(0);Object.assign(s.mobs[0],{x:500,t:.01,state:'warn',nextMove:'cut',f:-1});
 K.step(s,{[action]:true},{[action]:true});
 if(action==='none')assert.ok(s.p.hp<100);
 else {assert.equal(s.p.hp,100);assert.ok(s.p.counter>0)}
}
let s=K.make(0);s.p.hp=40;K.step(s,{},{item0:true,spell0:true});assert.equal(s.p.hp,75);
assert.equal(s.p.items[0],2);assert.equal(s.p.chakra,80);K.step(s,{},{item0:true,spell0:true});assert.equal(s.p.items[0],2);assert.ok(s.p.chakra>=80);
for(const id of Object.keys(W.trials)){
 const d=W.fresh(),s=K.make(0,0,d,id);
 for(let i=0;i<12000&&s.status==='playing';i++){
  const near=s.mobs.slice().sort((a,b)=>Math.abs(a.x-s.p.x)-Math.abs(b.x-s.p.x))[0];
  const dx=(id==='explore'?[115,880,336,700][s.seals]:near?.x??500)-s.p.x;
  const range=id==='explore'?10:52;
  K.step(s,{attack:id!=='explore',left:dx< -range,right:dx>range},{burst:s.p.energy===100&&!!near,spell3:Math.abs(dx)<230&&i%40===0,spell2:s.p.hp<70&&i%50===0,item0:s.p.hp<60,jump:near?.state==='warn'&&near.t<.18});
  s.events.length=0;
  if(i%100===0&&s.status==='playing'){
   const obj={...d,items:s.p.items,checkpoint:s};
   assert.deepEqual(Saves.decode(JSON.stringify(obj)).checkpoint,JSON.parse(JSON.stringify(s)))
  }
  assert.ok(s.p.x>=32&&s.p.x<=968);
 }
 console.log(id,s.status,s.elapsed.toFixed(1),s.p.hp);
 assert.equal(s.status,'won');assert.ok(W.reward(d,s));let g=d.gold;W.reward(d,s);assert.equal(d.gold,g);
 K.finish(s,d);assert.equal(d.open,0);
}
console.log('Extended tests passed')
