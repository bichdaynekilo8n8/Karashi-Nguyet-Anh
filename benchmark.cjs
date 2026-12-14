const K=require('./dist/engine.js').Karashi
for(let round=0;round<4;round++){
 let t=performance.now()
 for(let i=0;i<500;i++){
  const s=K.make(1)
  for(let j=0;j<300;j++){K.step(s,{right:j<90,left:j>=90,attack:true});s.events.length=0}
 }
 console.log('150000 ticks ms', Math.round(performance.now()-t))
}
