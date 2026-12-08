const g=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
function run(cfg,N=200000){
  const {acc=0.8, sd=0.23, walk=2.6, spot=0.7, pen=6, dead=0, missW=60/9, sb=5, win=90} = cfg;
  let w=0, s=0, pa=0, m9=0;
  for(let i=0;i<N;i++){
    let match=0; for(let k=0;k<9;k++) if(Math.random()<acc) match++;
    if(match===9) m9++;
    let pose=0; for(let k=0;k<3;k++){ const e=g()*sd; let t=walk*spot+e; if(t>walk*1.08||t<0){continue;} const dist=Math.abs(e/walk)*100; pose+=Math.max(0,Math.round(100-Math.max(0,dist-dead)*pen)); }
    pose=Math.round(pose/3); pa+=pose;
    const base=60-(9-match)*missW+pose*0.3+5+sb;
    let J=0; for(let j=0;j<3;j++) J+=Math.max(0,Math.min(100,Math.round(base+(Math.random()*6-3))));
    const sc=Math.round(J/3); s+=sc; if(sc>=win) w++;
  }
  return {win:(w/N*100).toFixed(1)+'%', avg:(s/N).toFixed(1), pose:(pa/N).toFixed(1), all9:(m9/N*100).toFixed(1)+'%'};
}
const C=[
 ['now',{}],
 ['pen4',{pen:4}],
 ['pen4 dead2',{pen:4,dead:2}],
 ['pen3 dead3',{pen:3,dead:3}],
 ['walk3.2',{walk:3.2}],
 ['walk3.2 pen4',{walk:3.2,pen:4}],
 ['miss4',{missW:4}],
 ['miss4 pen4',{missW:4,pen:4}],
 ['miss4 pen4 dead2',{missW:4,pen:4,dead:2}],
 ['miss3 pen4',{missW:3,pen:4}],
 ['miss3.5 pen4 dead2',{missW:3.5,pen:4,dead:2}],
 ['miss4 pen3.5 dead2',{missW:4,pen:3.5,dead:2}],
];
for(const [n,c] of C) console.log(n.padEnd(22), JSON.stringify(run(c)), 'acc.9', run({...c,acc:0.9},50000).win, 'sd.15', run({...c,sd:0.15},50000).win, 'sb3', run({...c,sb:3},50000).win);
