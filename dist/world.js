'use strict';
(function(root){
const trials={
 train:['Luyện tập','Thử sức trong 30 giây • đạt 350 sát thương',0,['d'],10],
 explore:['Khám phá','Thu thập ba ấn bạc rồi gặp người gác đèn',0,[''],25],
 arena:['Đấu trường','Hạ đội hộ vệ tinh nhuệ',0,['atr'],35],
 survival:['Sinh tồn','Sống sót qua 6 đợt',1,['mm','mr','amr','tam','rhmm','atarm'],100],
 dungeon:['Hầm nguyệt','Vượt ba phòng liên tiếp với một thanh máu',1,['ar','thm','b'],120],
 rush:['Boss Rush','Hạ hai Quỷ Trăng liên tiếp',3,['b','b'],160],
 plus:['New Game+','Vượt lại cả ba khu vực với địch cường hóa',3,['mm','amm','mrm','rthr','b'],200]
};
for(const [i,w] of ['mm','ar','tam','trah','ab'].entries())
 trials['job'+i]=['Nhiệm vụ '+ 'DCBAS'[i],'Dọn sạch khu vực trong '+(55-i*5)+' giây',Math.floor(i/2),[w],20+i*15,55-i*5]
const quests=[['kills',15,'Hạ 15 kẻ địch'],['parries',3,'Phản đòn 3 lần'],['chests',3,'Tìm đủ ba ấn bạc']];
const items=['Dược thảo','Suối lam','Trà hồi sức','Bùa hộ thân'];
const spells=[['Nguyệt quang',20,3,330,42,'#7ffaff'],['Hỏa ấn',30,5,195,65,'#ff9655'],['Tĩnh tâm',35,9,0,0,'#86ffbd'],['Lôi chấn',40,7,275,52,'#cea5ff']];
const fresh=()=>({version:2,open:0,level:0,mode:1,finished:false,sound:true,best:[0,0,0],badges:[0,0,0],xp:0,gold:0,gear:0,forge:0,owned:false,
 items:[3,2,2,1],talents:[0,0,0],stats:[0,0],kills:0,parries:0,chests:0,claimed:[],wins:{},checkpoint:null,
 prefs:{quality:2,reduced:false,aim:true,shake:true,music:25,master:70,sfx:70,ambient:20,bindings:{},fps:0,scale:100}});
const level=d=>Math.min(30,1+Math.floor(Math.sqrt(d.xp/60)));
function reward(d,s){
 if(s.status!=='won'||s.paid)return;
 s.paid=true;
 const id=s.trial||'story'+s.level, repeated=d.wins[id]||0;
 const base=trials[id]?.[4]||[40,60,95][s.level];
 const gold=Math.floor(base*(1+s.mode*.15)/(repeated?3:1)), xp=gold*2;
 d.wins[id]=repeated+1; d.gold=Math.min(1e6,d.gold+gold);d.xp=Math.min(1e6,d.xp+xp);
 d.kills+=s.kills; d.parries+=s.parries;d.chests=Math.max(d.chests,s.seals);
 return '+'+xp+' EXP · +'+gold+' bạc';
}
root.World={trials,quests,items,spells,fresh,level,reward};
})(typeof module==='undefined'?window:module.exports)
