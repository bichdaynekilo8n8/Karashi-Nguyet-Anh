'use strict';
const Music=(()=>{
 const motifs=[[220,329.63,440,493.88,392,329.63,293.66,246.94],[146.83,220,293.66,329.63,440,392,329.63,220],[164.81,246.94,329.63,246.94,196,293.66,369.99,293.66],[110,164.81,220,233.08,110,220,293.66,164.81]];
 let next=0,beat=0,last=-1,buses=[],foot=0;
 function tone(c,bus,hz,duration,volume){
  const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;
  o.frequency.value=hz;g.gain.value=.0001;g.gain.linearRampToValueAtTime(volume,t+.04);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(bus);o.start();o.stop(t+duration+.01)
 }
 function tick(c,d,s,paused){
  if(!c)return;
  const t=c.currentTime,id=paused||!d.sound?-1:!s?0:s.mobs.some(m=>m.boss)?3:s.trial==='explore'||s.next?1:2;
  if(!buses.length)for(const m of motifs){const g=c.createGain();g.gain.value=0;g.connect(c.destination);buses.push(g)}
  if(id!==last){buses.forEach((b,i)=>b.gain.setTargetAtTime(i===id?1:0,t,.19));beat=0;next=t;last=id}
  if(id<0)return;
  const v=d.prefs.master/10000;
  if(s?.p.move&&s.p.y===0&&t>foot){tone(c,buses[id],92,.09,.024*v*d.prefs.sfx);foot=t+(s.p.sprint?.18:.28)}
  if(t<next)return;
  const notes=motifs[id];tone(c,buses[id],notes[beat%8],1.5,.05*v*d.prefs.music);
  if(beat%4===0)tone(c,buses[id],notes[0]/2,2.6,.06*v*d.prefs.ambient);
  next=t+[.66,.5,.34,.265][id];beat++
 }
 return {tick}
})();
