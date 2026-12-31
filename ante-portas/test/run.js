// whole marches by a bot. node run.js cmd tier n [playerIters] ; prints win rate, where it dies, lengths
const C=require('../src/campaign.js'),E=require('../src/engine.js'),AI=require('../src/ai.js'),X=require('../src/units.js');
AI.setNet(require('./net.js').load(process.env.NET||__dirname+'/../net.json'));
const [,,cmd,tier,n,plv]=process.argv;const HB=require('./habit.js');const PL=+(plv||2);
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
if(process.env.BUD){const B=JSON.parse(process.env.BUD);for(let i=0;i<3;i++)C.BUD[i]=B[i];}let acost={};
let re=0,rem=[0,0];let wins=0,died={},bat=0,rounds=0,ros=[],perB={},vet=0,think=0,maxT=0,dec=0;
for(let g=0;g<+n;g++){const r=rng(g*31+7);const R=C.start(cmd,+tier,g*1009+17);let guard=0;const hab=AI.newHabits();
 while(R.phase!=='won'&&R.phase!=='lost'&&guard++<400){
  if(R.phase==='line'){const b=C.battleOf(R);const dep=AI.deploy(b,0,2,r);C.begin(R,dep);
   const tag=R.leg+R.fight.kind[0]+(R.col===0?'0':'');{const k=R.leg+(R.fight.kind==="boss"?"c":R.col===0?"a":"b");(acost[k]=acost[k]||[0,0,0]);acost[k][0]+=R.roster.reduce((t,u)=>t+C.cost(u)*u.hp/C.full(u),0);acost[k][1]+=R.fight.foe.reduce((t,u)=>t+C.cost(u),0);acost[k][2]++;}perB[tag]=perB[tag]||[0,0];
   while(!R.fight.s[E.OV]){const b=C.battleOf(R),s=Int8Array.from(R.fight.s);const a=PL===9?{a:HB(b,s,0,r)}:AI.choose(b,s,0,PL,r,null);const t=Date.now();const c=AI.choose(b,s,1,R.fight.lv,r,R.fight.study?hab:null);const dt=Date.now()-t;think+=dt;dec++;maxT=Math.max(maxT,dt);AI.learn(hab,b,s,0,a.a);C.round(R,a.a,c.a);}
   vet+=R.fight.foe.filter(u=>u.b>0).length;const rep=C.finish(R);if(re){rem[rep.won?0:1]++;re=0;}bat++;rounds+=rep.rounds;perB[tag][rep.won?0:1]++;if(R.phase==='lost')died[tag]=(died[tag]||0)+1;continue;}
  const q=C.next(R);
  if(!q){if(R.phase==='map'){const o=C.options(R);const hurt=R.roster.reduce((t,u)=>t+u.hp/C.full(u),0)/R.roster.length;const sc=i=>{const k=R.map[R.col+1][i].k;return k==='camp'?(hurt<.7?3:1):k==='town'?2:k==='event'?1.5:k==='elite'?(hurt>.8&&R.roster.length>6?2.5:0):1;};o.sort((a,b)=>sc(b)-sc(a));C.go(R,o[0]);}continue;}
  if(q.k==='rank'){const c=C.rankChoices(R,q);if(c){const pr=['blade','flk','thick','chg','brc'];const k=pr.find(p=>c.L.includes(p))||c.L[0];C.takeTrait(R,q,k);}C.done(R);}
  else if(q.k==='boon'){const pr=['horns','shields','bullets','heart','surgeon','drill','standard','cadre'];C.takeBoon(R,pr.find(p=>q.L.includes(p))||q.L[0]);C.done(R);}
  else if(q.k==='town'||q.k==='spoils'){const hurt=R.roster.reduce((t,u)=>t+u.hp/C.full(u),0)/R.roster.length;if(q.k==='spoils'&&(R.roster.length>=9||hurt<.55))C.rest(R,4);else if(R.roster.length<9)C.recruit(R,q.L.slice().sort((a,b)=>X.U[b].cost-X.U[a].cost)[0],null,q.xp);C.done(R);}
  else if(q.k==='camp'){C.rest(R);C.done(R);}
  else if(q.k==='event'){const e=C.EVENTS.find(x=>x.id===q.id);C.done(R);(r()<.5?e.a:e.b)[2](R);}
  else if(q.k==='leg'){C.done(R);C.nextLeg(R);R.phase='map';}
  else if(q.k==='again'){C.done(R);re=1;C.prepare(R,q.kind);}
 }
 if(R.phase==='won')wins++;ros.push(R.roster.length);}
console.log(cmd,'tier',tier,'won',wins+'/'+n,'died',JSON.stringify(died),'battles/run',(bat/n).toFixed(1),'rounds/battle',(rounds/bat).toFixed(1),'returning Romans/battle',(vet/bat).toFixed(2),'think avg',(think/dec).toFixed(0),'max',maxT);
console.log(Object.entries(perB).sort().map(([k,v])=>k+' '+Math.round(100*v[0]/(v[0]+v[1]))+'%('+(v[0]+v[1])+')').join('  '));
console.log("cost you:rome",Object.entries(acost).sort().map(([k,v])=>k+" "+(v[0]/v[2]).toFixed(0)+":"+(v[1]/v[2]).toFixed(0)).join("  "));

console.log("rematches won-lost",rem.join("-"));
