const fs=require('fs');
exports.load=f=>{const j=JSON.parse(fs.readFileSync(f));for(const k of['w1','w2','w3','b1','b2','b3'])j[k]=Float32Array.from(j[k]);return j;};
exports.save=(f,n)=>{const j={n1:n.n1,n2:n.n2};for(const k of['w1','w2','w3','b1','b2','b3'])j[k]=Array.from(n[k],v=>+v.toFixed(4));fs.writeFileSync(f,JSON.stringify(j));};
