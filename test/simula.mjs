import * as G from '../game.js';
function life(q){const s=G.fresh(new Date(2026,11,26,9).getTime());let forms=[],i=0;for(;i<60*1440&&s.stage!=='dead';i++){const e=G.minute(s);if(e==='evolve'||e==='hatch')forms.push(s.form);
 if(G.alive(s)&&Math.random()<q){ if(s.sleep){if(s.light)G.act.light(s,false)}else{ if(s.call?.k==='capriccio')G.act.scold(s); while(s.sick)G.act.medicine(s); if(s.poop)G.act.clean(s); let g=0; while(s.hunger<4&&g++<9)G.act.meal(s); if(s.happy<3||(s.weight>25&&s.weight>G.STAGES[s.stage].min+3))G.act.played(s,3)}}
 for(const k of['hunger','happy'])if(s[k]<0||s[k]>4||Number.isNaN(s[k]))throw k}
 return [forms.join('>'),s.cause,'anni',s.age,'err',s.mistakes,'kg',s.weight].join(' ')}
for(const q of[1,.15,.05,.02,.008,0])console.log(q,'|',life(q),'\n     |',life(q));
const s=G.fresh(Date.now()-3*864e5);console.log('offline 3g',G.catchUp(s,Date.now()),s.stage,s.cause);
