'use strict';
const Art=(()=>{
  const get=id=>document.getElementById(id).getContext('2d');
  const bg=get('scene'),a=get('actors'),l=get('leaves'),pi=Math.PI;
  let W,H,S,F,D,ox,world;
  let seed=33,quality=2,calm=false,cam=0;
  function options(q,r){quality=q;calm=r;document.documentElement.classList.toggle('calm',r)}
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function path(c,pts,col,stroke=0){
    c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    if(stroke){c.strokeStyle=col;c.lineWidth=stroke;c.stroke();}else{c.fillStyle=col;c.fill();}
  }
  function disk(c,x,y,r,col,ry=r){
    if(r<=0||ry<=0)return;
    c.beginPath();c.ellipse(x,y,r,ry,0,0,2*pi);c.fillStyle=col;c.fill();
  }
  function halo(c,x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');disk(c,x,y,r,g)}
  function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function line(c,pts,col,t){path(c,pts,col,t)}
  function drawTemple(x,y,s,n,col,bright){
    const c=bg;c.save();c.translate(x,y);c.scale(s,s);
    rect(c,-19,-32,38,34,col);
    for(let i=0;i<n;i++){
      let h=-(i*31+25),w=35-i*3;
      rect(c,-w*.61,h,w*1.22,24,col);
      for(let j=0;j<6;j++){if(rnd()>.26)rect(c,-w*.5+w*.18*j,h+9,2.8,6,bright)}
      path(c,[-w*1.45,h-8,-w*1.2,h-1,-w*.7,h-6,0,h-26,w*.7,h-6,w*1.2,h-1,w*1.45,h-8,w*1.22,h+4,w*.7,h+8,-w*.7,h+8,-w*1.22,h+4],col);
      line(c,[-w*1.45,h-8,-w*1.22,h,-w*.75,h-5,0,h-26,w*.75,h-5,w*1.22,h,w*1.45,h-8],'#b4def143',1.4);
    }
    rect(c,-1.5,-n*31-45,3,34,col);disk(c,0,-n*31-38,3,col);c.restore();
  }
  function bamboo(x,y,h,slope,width,col){
    let c=bg;c.save();c.translate(x,y);c.rotate(slope);rect(c,-width/2,-h,width,h,col);
    for(let j=0;j<h;j+=h/8){
      rect(c,-width*.72,-j,width*1.4,3,col);
      line(c,[-width/2,-j+5,-width/2,-j+h/9],'#93cfd522',2);
      let sign=rnd()>.5?1:-1,tx=sign*(30+rnd()*58),ty=-j-rnd()*45;
      line(c,[0,-j,tx*.48,ty+2,tx,ty],col,2);
      for(let k=0;k<8;k++){
        let px=tx*(.5+rnd()*.5),py=ty+rnd()*8,dx=sign*(14+rnd()*38),dy=(rnd()-.41)*60;
        path(c,[px,py,px+dx*.74,py+dy*.35-6,px+dx,py+dy,px+dx*.44,py+dy*.45+4],col);
      }
    }c.restore();
  }
  function lamp(x,y,s){
    let c=bg;c.save();c.translate(x,y);c.scale(s,s);halo(c,0,0,58,'#ff742e91');line(c,[0,-48,0,40],'#280e21',2);
    disk(c,0,0,13,'#9d192a',19);disk(c,0,0,9,'#ff6334',18);disk(c,-1,-1,4.7,'#ffc578',15);
    for(let i=-3;i<=3;i++)rect(c,-11,i*4,22,1,'#8e19274a');
    rect(c,-7,-20,14,4,'#361424');rect(c,-7,16,14,4,'#381626');rect(c,-1.4,21,2.8,12,'#e54236');c.restore();
  }
  function layout(level){
    world=level;seed=104;cam=0;bg.canvas.style.transform='';
    W=innerWidth;H=innerHeight;D=Math.min([1,1.25,2,3][quality],devicePixelRatio||1);S=Math.min(W/1000,H/420);F=H*(W/H<.92?.625:H<510?.65:.77);ox=(W-1000*S)/2;
    for(const c of [bg,a,l]){c.canvas.width=Math.round(W*D);c.canvas.height=Math.round(H*D);c.setTransform(D,0,0,D,0,0);c.lineJoin='round';c.lineCap='round';}
    const c=bg,menu=level<0,woods=level===0,town=level===1,hill=level===2;
    const palette=woods?['#07151c','#1c5361','#91ccd2']:town?['#1a112b','#723346','#efa172']:hill?['#100e27','#423868','#b292bc']:['#08091f','#353364','#9ba4e4'];
    const grad=c.createLinearGradient(0,0,0,F+75);palette.forEach((x,i)=>grad.addColorStop(i/2,x));rect(c,0,0,W,H,grad);
    for(let i=0;i<210;i++)disk(c,rnd()*W,rnd()*F,rnd()*1.2,'#e5eaff80');
    const mx=menu?W*(W/H<.86?.51:.705):W*.54,my=menu?H*(W/H<.86?.238:.372):F*.38;
    let r=menu?Math.min(H*.31,W*.214):hill?Math.min(H*.194,W*.19):Math.min(H*.118,W*.12);
    if(menu&&W/H<.86)r=W*.325;
    const hue=hill?'#f5c4e8':town?'#ffc9a7':'#aef4fe';
    halo(c,mx,my,r*2.1,hue+'75');halo(c,mx,my,r*1.33,hue+'80');
    let mg=c.createLinearGradient(mx-r,my-r,mx+r,my+r);mg.addColorStop(0,'#ffffea');mg.addColorStop(1,hue);
    disk(c,mx,my,r,mg);
    c.save();c.clip();
    for(let i=0;i<260;i++){
      let angle=rnd()*6.28,rad=rnd()*r;
      disk(c,mx+Math.cos(angle)*rad,my+Math.sin(angle)*rad,r*rnd()**3*.19,'#2455850a');
    }c.restore();
    for(let j=0;j<28;j++){
      let x=rnd()*W,y=rnd()*F*.82,w=rnd()*W*.27;
      path(c,[x-w,y+3,x-w*.31,y,x,y-2,x+w*.32,y,x+w,y+1,x,y+2],'#cceeff2e');
    }
    for(let i=0;i<9;i++){
      let x=mx-r*(1.23+rnd()*.74),y=my+r*(rnd()-.83),v=3+rnd()*8;
      path(c,[x-v,y-4,x,y-1,x+v,y-6,x+v*.43,y,x,y+3,x-v*.3,y],'#13263e');
    }
    for(let j=0;j<5;j++){
      let range=Math.min(160,H*.2),base=F*(.63+.083*j),phase=rnd()*6.28;
      let pts=[-40,H],step=Math.max(W/72,5);
      for(let x=-40;x<W+step;x+=step){
        let y=base+range*(Math.sin(x/W*9+phase)*.29+Math.cos(x/W*19+phase)*.12+rnd()*.15);
        pts.push(x,y);
      }
      pts.push(W+40,H);
      let col=(hill?['#60527b88','#433257ac','#352946','#231a39','#150e27']:town?['#9858658a','#733d55af','#55273d','#311d35','#190f25']:['#39618478','#284861ac','#14334b','#10263a','#07162a'])[j];
      path(c,pts,col);
      if(j===1)drawTemple(W*(menu?.29:.23),base+30,Math.min(W/800,H/586)*.95,4,col,'#ffd1847f');
      if(j===2||j===3){
        for(let k=2;k<pts.length-2;k+=2){
          const x=pts[k],y=pts[k+1],h=(.3+rnd())*Math.min(H/14,70);
          path(c,[x-h*.34,y+9,x-h*.12,y-h*.44,x-h*.24,y-h*.36,x,y-h,x+h*.24,y-h*.36,x+h*.11,y-h*.44,x+h*.34,y+11],col);
        }
      }
    }
    if(woods){
      for(let i=0;i<20;i++){let x=rnd()*W;if(Math.abs(x-W*.5)<W*.23)continue;bamboo(x,F,H,(rnd()-.5)*.65,3+rnd()*9,'#102c40c5');}
    }
    if(menu||town){
      for(let i=0;i<W;i+=49+Math.floor(rnd()*68)){
        const h=F-rnd()*H*.13;
        drawTemple(i,h+60,Math.min(H/590,1.24)*(.63+rnd()*.55),Math.floor(1+rnd()*(town?2:1)),'#111c30','#ee9356c9');
      }
      drawTemple(W*(menu?.47:.85),F+4,Math.min(W/880,H/625)*1.26,5,town?'#2d182a':'#101b30','#fac17e');
      if(town){
        for(let j=0;j<2;j++){
          let pts=[];for(let k=0;k<=16;k++){
            let x=W*k/16,y=F*(.32+j*.11+Math.sin(k/16*6.28+j*.5)*.085);
            pts.push(x,y);if(k%2===1)lamp(x,y+21,Math.min(.84,W/980));
          }line(c,pts,'#321b32',2.5);
        }
      }
    }
    if(hill){
      c.save();c.translate(W/2,F+5);c.scale(S,S);
      for(let i of [-1,1]){rect(c,i*235-10,-280,20,286,'#35192e');rect(c,i*235-11,-52,22,60,'#161326');lamp(i*175,-181,.88);}
      rect(c,-296,-239,592,12,'#451e37');rect(c,-21,-278,42,43,'#381c36');
      path(c,[-352,-306,-264,-288,264,-288,352,-306,312,-274,-312,-274],'#141628');
      line(c,[-340,-282,-273,-266,274,-266,335,-282],'#652339',11);c.restore();
    }
    if(woods||menu){
      for(let i=0;i<5;i++){
        bamboo(rnd()*W*.1,F,H,(rnd()-.35)*.5,7+rnd()*15,'#081324');
        bamboo(W-rnd()*W*.08,F,H,(rnd()-.65)*.5,8+rnd()*15,'#091225');
      }
    }
    const ground=c.createLinearGradient(0,F,0,H);ground.addColorStop(0,town?'#6a3947':hill?'#5a4765':'#304e60');ground.addColorStop(.5,'#0a1326');ground.addColorStop(1,'#040914');rect(c,0,F,W,H-F,ground);
    line(c,[0,F,W,F],town?'#e59a7a':'#8aafbb',2);
    for(let j=0;j<90;j++){let x=rnd()*W,y=F+rnd()*(H-F)*.66;rect(c,x,y,5+rnd()*100,.6+rnd()*1.8,'#d5ecf21b');}
    for(let j=0;j<13;j++){
      let x=j/12*W;line(c,[x,F,x+(x-W/2)*.25,H],'#09182d88',1.6);
    }
    if(woods||hill||menu){
      for(let j=0;j<235;j++){
        const x=rnd()*W,y=H-rnd()*30;
        path(c,[x,y+35,x-3,y-11,x+(rnd()-.5)*75,y-rnd()**2*62,x+7,y,x+9,y+30],'#040b16c0');
      }
    }
    let shade=c.createRadialGradient(W*.53,H*.44,H*.1,W*.5,H*.5,Math.hypot(H,W)*.6);shade.addColorStop(0,'#080a1500');shade.addColorStop(1,'#03040f99');rect(c,0,0,W,H,shade);
    for(let i=0;i<W*H/(quality?68:260);i++)rect(c,rnd()*W,rnd()*H,1.1,1.1,'#c6dfef16');
  }
  function wind(t){
    let c=l;c.clearRect(0,0,W,H);let isMenu=world<0;
    for(let i=1;i<(isMenu?24+quality*12:10+quality*6);i++){
      let j=(i*7837%61)/61,sz=isMenu?2+(i%12):1+i%5;
      let x=((1+j)*W*1.1-t*(45+67*j))%(W+48);if(x<0)x+=W+48;
      let y=(i*147.32+t*(25+42*j)+Math.sin(i+t*1.6)*11)%(H+25);
      c.save();c.translate(x-24,y-12);c.rotate(t+i*3.31);c.scale(sz,sz*(.6+.45*Math.sin(t*2+i)));
      if(i%5===0)disk(c,0,0,.34,'#ffe2a6');
      else path(c,[-1,0,-.15,-.4,.57,-.27,1,0,.16,.33,-.38,.27],i%2?'#d83e36bb':'#ff7948a6');
      c.restore();
    }
  }
  function figure(c,m,t,hero){
    let flip=m.f,b=m.boss,r=m.ranger,body=hero?'#182b46':b?'#321847':r?'#5e3933':'#26213e',light=hero?'#6eabc9':b?'#c792ff':r?'#ffb56f':'#7c6d9b';
    if(m.type==='a'){light='#fa6d87';body='#5d1433'}
    if(m.type==='t'){light='#e5b383';body='#514035'}
    if(m.type==='h'){light='#9efbd8';body='#135451'}
    if(hero&&m.gear)light='#ffc277';
    let stride=Math.sin(m.run)*(hero?(m.move?1:0):m.state==='walk'?.68:0);
    let h=m.y||0,air=h<0;
    c.save();c.translate(m.x,0);disk(c,0,2,b?62:37,'#03081bac',7);c.translate(0,h);c.scale(flip*(b?1.65:1),b?1.65:1);
    const attack=hero?m.atk>0:m.state==='charge'||(m.state==='recover'&&m.t>.53&&!b);
    if(hero&&(m.shield||m.guard||m.counter)){
      halo(c,0,-36,69,m.counter?'#ffde7f88':'#93eaff60');
      c.strokeStyle=m.parry?'#fff9a1':'#bdefff';c.lineWidth=m.parry?6:2;
      c.beginPath();c.arc(0,-38,48,m.guard?-1.15:0,m.guard?1.15:2*pi);c.stroke()
    }
    if(m.stun>0)c.rotate(-.23);
    if(hero&&m.wind)c.rotate(-.14);
    if(hero&&m.guard)c.transform(1,0,-.18,.84,0,0);
    if(hero&&m.dash)c.transform(1,0,-.38,.72,0,0);
    let bend=air?.5:stride;
    const hip=attack?-24:-27;
    for(let k of [-1,1]){
      let foot=k*17+bend*k*13,fy=-(air&&k<0?12:Math.max(0,k*stride*11));
      line(c,[k*4,hip,foot*.69+5,-13+fy*.68,foot,fy-3,foot+6,fy-3],'#060c1a',12);
      line(c,[foot*.69+5,-13+fy*.68,foot-1,fy-6],body,6);
      line(c,[foot-2,fy-4,foot+6,fy-4],light,1.3);
    }
    if(hero){
      let flap=Math.sin(t*8)*7;
      path(c,[-5,-55,-20,-60,-41,-52+flap,-66,-60+flap,-50,-48+flap,-36,-47+flap,-20,-51,0,-47],'#d92337');
      path(c,[-14,-53,-33,-45+flap*.55,-57,-45+flap*.65,-38,-40+flap,-23,-46+flap,0,-50],'#812442');
    }
    path(c,[-11,-52,12,-51,15,-34,24,-20,-5,-18,-29,-12,-18,-34],body);
    path(c,[-11,-52,-20,-37,-24,-23,-14,-28,-5,-49,15,-46,6,-53],light);
    path(c,[-9,-46,15,-49,2,-28,-19,-18,-13,-36],'#0b1124');
    line(c,[-14,-31,11,-34],hero?'#c4526a':'#b79bad',4);
    line(c,[-10,-44,-22,-34,-8,-29],'#080d21',9);
    if(b){
      path(c,[-22,-58,-26,-74,-10,-63,5,-64,23,-75,17,-60,10,-50,-15,-53],'#c070fe');
      path(c,[-17,-66,-21,-78,-8,-65,10,-65,21,-81,18,-62,13,-53,-14,-53],'#fff0bd');
    }
    disk(c,0,-62,14,hero?'#060d20':'#121126',14);
    if(hero){
      path(c,[-16,-57,-28,-64,-15,-65,-25,-77,-6,-72,-8,-84,3,-75,12,-80,13,-72,23,-71,11,-61,1,-65,-2,-56,-5,-64],'#071120');
      line(c,[-23,-77,-8,-73,-8,-80,2,-75,10,-79],'#6597bf',1.4);
    }
    path(c,[1,-66,16,-66,14,-60,0,-61],hero?'#deb9a5':b?'#ffe2de':'#817288');
    line(c,[7,-64,13,-63],hero?'#ff1e29':'#ffcf4c',2.6);
    line(c,[-12,-54,11,-52],hero?'#ec3641':b?'#ad5ae1':light,5);
    if(r){
      c.strokeStyle='#f5b381';c.lineWidth=2.5;c.beginPath();c.arc(19,-36,21,-1.24,1.24);c.stroke();
      line(c,[26,-56,19,-36,26,-17],'#d69e74',1);line(c,[1,-40,31,-34],light,6);
    }else{
      let ax=attack?30:18,ay=attack?-42:-29;
      line(c,[5,-44,14,-37,ax,ay],'#080c1b',10);line(c,[7,-46,16,-40,ax,ay-3],light,3);
      let ex=attack?86:43,ey=attack?-55:-69;
      if(m.wind){ex=-15;ey=-95}
      if(m.guard){ex=28;ey=-85}
      if(hero&&m.gear)line(c,[ax,ay,ex,ey],'#f5a451',8);
      line(c,[ax,ay,ex,ey],hero?'#a1ecff':b?'#edabff':'#aaa6cd',3.2);line(c,[ax,ay,ex,ey],'#fffbf2',1.3);
      line(c,[ax-3,ay-6,ax+5,ay+4],'#d5a55e',3.3);
    }
    if(hero&&m.atk>0){
      const z=1-m.atk/.21;const rr=m.heavy?160:m.chain===3?131:110;
      c.save();c.translate(2,-34);c.scale(1,.55);c.rotate(-1.3+z*2.25);
      c.beginPath();c.arc(0,0,rr,-1.55,.55);c.arc(0,0,rr-13,.55,-1.55,true);c.closePath();
      c.fillStyle=m.chain===3?'#ffd091dd':'#9ff5ffcc';c.fill();
      c.beginPath();c.arc(0,0,rr,-1.5,.62);c.lineWidth=3;c.strokeStyle='white';c.stroke();c.restore();
    }
    c.restore();
  }
  function draw(s,t,effects,shake){
    let c=a;c.clearRect(0,0,W,H);if(!s)return;c.save();c.translate(ox+Math.sin(t*117)*shake,F+Math.cos(t*94)*shake);c.scale(S,S);
    const p=s.p;
    if(!calm&&quality){
      cam+=((p.x-500)*.018-cam)*.08;
      bg.canvas.style.transform='translateX('+(-cam*S*.55)+'px) scale(1.015)';
      if(p.ult){const zoom=1+.06*Math.sin(pi*p.ult/.57);c.translate(p.x,0);c.scale(zoom,zoom);c.translate(-p.x,0)}
      if(quality>=2){
        for(let i=0;i<3;i++)halo(c,160+350*i+Math.cos(t*.24+i)*90,-75,195,'#d0b9ff15');
        rect(c,-500,-1400,2000,1800,'rgba(40,16,79,'+(.075+.065*Math.cos(t*.055))+')');
        if(world===2)for(let i=0;i<48;i++){
          let x=(i*87+t*76)%1120-60,y=(i*181+t*418)%620-540;
          line(c,[x,y,x+3,y+15],'#bad9ff47',1)
        }
      }
    }
    if(s.trial==='explore'){
      const x=[115,880,336,700][s.seals];
      halo(c,x,-44,76,'#feed9c88');
      if(s.seals===3){figure(c,{type:'h',x,y:0,f:-1,run:0},t,false);disk(c,x-34,-35,9,'#ffad43',14)}
      else{
        const y=-46+Math.sin(t*3)*5;
        path(c,[x,y-24,x+13,y,x,y+24,x-13,y],'#fff2bd');
        path(c,[x,y-17,x+9,y,x,y+17,x-9,y],'#8663b8');disk(c,x,y,4,'white')
      }
    }
    for(const m of s.mobs){
      if(m.type==='d'){
        rect(c,m.x-5,-85,10,86,'#b8905a');line(c,[m.x-25,-47,m.x+25,-47],'#926043',8);
        for(let i=3;i>0;i--)disk(c,m.x,-49,8*i,i%2?'#bb3e44':'#ffeece');
        continue
      }
      if(m.id===p.lock)path(c,[m.x-9,-113,m.x+9,-113,m.x,-101],'#fff590');
      if(m.stun>0||m.burn>0)halo(c,m.x,-38,50,m.stun>0?'#ae7affbb':'#ff6e25cb');

      if(m.state==='warn'){
        let z=1-m.t/m.warnTime;
        if(m.nextMove==='ring'){
          disk(c,m.aim,-2,126,'#ce6aff44',24);
          c.strokeStyle='#ed94ff';c.lineWidth=4;c.beginPath();c.ellipse(m.aim,-5,126*(1-z)+6,22,0,2*pi);c.stroke();
          line(c,[m.aim-126,0,m.aim+126,0],'#f8a8ff',4);
        } else if(m.nextMove==='rush'){
          rect(c,m.x,-68,m.f*412,68,'#ff373336');line(c,[m.x,-8,m.x+m.f*412,-8],'#ff6d64',4);
        } else if(m.nextMove==='arrow'){
          c.setLineDash([8,9]);line(c,[m.x,-42,m.aim,m.aimY],'#ffb564',3);c.setLineDash([]);
        } else if(m.nextMove==='fan'){
          for(let j of [-1,1])for(let v of [-.48,-.08,.23])line(c,[m.x,-63,m.x+Math.cos(v)*j*340,-63+Math.sin(v)*340],'#e99cfc80',2);
        } else disk(c,m.x+37*m.f,-8,46,'#ff634a6a',11);
        let sy=m.boss?-162:-108;disk(c,m.x,sy,13+3*z,'#dc3544');c.fillStyle='white';c.font='bold 20px system-ui';c.textAlign='center';c.fillText('!',m.x,sy+7);
      }
      if(!m.boss){rect(c,m.x-22,-90,44,4,'#1c1838');rect(c,m.x-22,-90,44*m.hp/m.max,4,'#fc7162');}
      c.save();if(m.flash)c.globalAlpha=.58;figure(c,m,t,false);c.restore();
    }
    for(const b of s.shots){let col=b.boss?'#f891ff':'#ffac53';line(c,[b.x-b.vx*.11,b.y-b.vy*.11,b.x,b.y],col+'aa',5);halo(c,b.x,b.y,22,col);disk(c,b.x,b.y,b.r,col);disk(c,b.x,b.y,b.r*.52,'#fff5d7')}
    if(p.dash&&!calm){for(let i=1;i<=3;i++){c.save();c.globalAlpha=.44-i*.1;c.translate(-i*p.f*30,0);figure(c,p,t,true);c.restore();}}
    c.save();if(p.inv&&Math.cos(t*32)<0)c.globalAlpha=.65;figure(c,p,t,true);c.restore();
    if(p.ult&&!calm){
      let v=1-p.ult/.57;c.save();c.translate(p.x,p.y-24);c.scale(1,.38);c.strokeStyle='#91f7ff';c.lineWidth=13*(1-v);c.beginPath();c.arc(0,0,12+v*940,0,Math.PI*2);c.stroke();c.restore();
      rect(c,-500,-1200,2200,2400,'rgba(130,238,255,'+(.25*(1-v))+')');
    }
    for(const f of effects){
      c.globalAlpha= Math.max(0,f.life/f.max);
      if(f.ring){
        const phase=1-f.life/f.max,radius=12+(f.range||64)*phase;
        c.save();c.translate(f.x,f.y);c.scale(f.dir||1,1);
        if(f.i===0){line(c,[0,0,radius,-3],f.col,5);halo(c,radius,0,38,f.col)}
        else if(f.i===3){
          for(let k=-2;k<=2;k++){const x=k*radius*.5;line(c,[x,-140,x-22,-69,x+8,-81,x,28],f.col,4)}
        }else{
          c.lineWidth=4;c.strokeStyle=f.col;c.beginPath();c.ellipse(0,0,radius,Math.min(radius,54),0,0,2*pi);c.stroke();
          if(f.i===2){rect(c,-4,-20,8,40,f.col);rect(c,-20,-4,40,8,f.col)}
        }
        c.restore()
      }else if(f.label){c.font='800 24px system-ui';c.fillStyle=f.col;c.textAlign='center';c.fillText(f.label,f.x,f.y);}
      else line(c,[f.x,f.y,f.x-f.dx*.033,f.y-f.dy*.033],f.col,f.r);
    }
    c.restore();
    if(W>850&&H>510){
      const x=W-188,y=H-40;
      rect(c,x,y,144,2,'#bed8ff88');
      for(const m of s.mobs)disk(c,x+m.x*.144,y,3,m.boss?'#f198ff':'#ff8277');
      if(s.trial==='explore')disk(c,x+[115,880,336,700][s.seals]*.144,y,4,'#ffe49c');
      disk(c,x+p.x*.144,y,4,'#acfff5')
    }
  }
  return {layout,wind,draw,options};
})();
