// self-play data: node gen.js seed games out [net]
const E=require('../src/engine.js'),AI=require('../src/ai.js'),X=require('../src/units.js'),fs=require('fs');
const [,,seed,games,out,nf]=process.argv;if(nf)AI.setNet(require('./net.js').load(nf));
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const r=rng(+seed*7919+13),K=Object.keys(X.U),TK=Object.keys(X.TR);
const ri=n=>Math.floor(r()*n);
function unit(){const t=K[ri(K.length)];const tr=[];const k=r()<.45?0:r()<.5?1:r()<.6?2:3;for(let i=0;i<k;i++){const q=TK[ri(TK.length)];if(!(X.TR[q].no||[]).includes(X.U[t].cls)&&(q!=='blade'||!tr.includes('blade')))tr.push(q);}const u=X.make({t,tr});if(r()<.3)u.hp=Math.max(2,u.hpMax-ri(5));return u;}
exports.battle=function(){const n0=5+ri(5),n1=Math.max(4,Math.min(9,n0+ri(4)-1));const o0=2+(r()<.25?1:0),o1=2+(r()<.25?1:0);
 return{units:[Array.from({length:n0},unit),Array.from({length:n1},unit)],ter:[0,0,0,0,0].map(()=>r()<.35?1+ri(4):0),orders:[o0,o1],freeRelief:[r()<.2?1:0,r()<.4?1:0]};};
const rows=[];let G=+games;const x=new Float32Array(AI.NIN);
for(let g=0;g<G;g++){const b=exports.battle();let s=E.setup(b,r()<.35?AI.randDep(b.units[0].length,r):AI.deploy(b,0,0,r),r()<.35?AI.randDep(b.units[1].length,r):AI.deploy(b,1,0,r));const hist=[];
 let guard=0;while(!s[E.OV]&&guard++<12){const q=AI.solve(b,s,{iters:4,width:5});hist.push([s,q.v]);const rnd=m=>{const A=E.actions(b,s,m);return A[ri(A.length)];};
  const pk=(A,p)=>{let z=r();for(let i=0;i<p.length;i++){z-=p[i];if(z<=0)return A[i];}return A[0];};
  s=E.step(b,s,r()<.1?rnd(0):pk(q.A,q.pa),r()<.1?rnd(1):pk(q.B,q.pb));}
 const z=AI.outcome(b,s);let tgt=z;for(let i=hist.length-1;i>=0;i--){AI.feats(b,hist[i][0],x);rows.push(Buffer.from(Float32Array.from(x).buffer));const t=Buffer.alloc(4);t.writeFloatLE(tgt);rows.push(t);tgt=nf?0.75*tgt+0.25*hist[i][1]:tgt;}
}
fs.writeFileSync(out,Buffer.concat(rows));
