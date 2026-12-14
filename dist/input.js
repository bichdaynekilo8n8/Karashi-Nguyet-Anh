'use strict';
const Input=(()=>{
 const defaults={left:'KeyA',right:'KeyD',jump:'KeyW',guard:'KeyS',attack:'KeyJ',heavy:'KeyH',dash:'Space',sprint:'ShiftLeft',lock:'Tab',burst:'KeyT',
 spell0:'KeyQ',spell1:'KeyE',spell2:'KeyR',spell3:'KeyF',item0:'Digit1',item1:'Digit2',item2:'Digit3',item3:'Digit4',bag:'KeyI',tree:'KeyK',map:'KeyM',pause:'KeyP'};
 const labels={left:'Trái',right:'Phải',jump:'Nhảy',guard:'Đỡ',attack:'Đánh',heavy:'Đòn nặng',dash:'Lướt',sprint:'Chạy',lock:'Khóa mục tiêu',burst:'Tuyệt kỹ',bag:'Hành trang',tree:'Kỹ năng',map:'Bản đồ',pause:'Dừng'};
 World.spells.forEach(([name],i)=>labels['spell'+i]=name);
 World.items.forEach((name,i)=>labels['item'+i]=name);
 function mapping(bindings){
  const codes={...defaults},keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'guard',ShiftRight:'sprint',KeyL:'burst'};
  for(const k of Object.keys(codes)){
   if(/^(Key[A-Z]|Digit[0-9]|Shift(Left|Right)|Space|Tab|Arrow(Up|Down|Left|Right))$/.test(bindings[k]))codes[k]=bindings[k];
   keys[codes[k]]=k
  }
  return {codes,keys}
 }
 function gamepad(){
  const g=navigator.getGamepads?.()?.[0];if(!g)return '';
  let a=[];
  if(g.axes[0]<-.24)a.push('left');if(g.axes[0]>.24)a.push('right');
  ['jump','dash','attack','heavy','guard','sprint','spell0','spell1','lock','pause','spell2','spell3','burst','item0','left','right'].forEach((v,i)=>{if(g.buttons[i]?.pressed)a.push(v)});
  return a.join(' ')
 }
 return {mapping,labels,gamepad}
})();
