export function gray(data) {
  return Uint8Array.from({length:data.length/4},(_,i)=>(77*data[i*4]+150*data[i*4+1]+29*data[i*4+2])>>8);
}
export function hudVector(g,w,h) {
  const v=[];
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    const i=y*w+x;
    v.push(Math.max(0, Math.abs(g[i+1]-g[i-1])+Math.abs(g[i+w]-g[i-w])-36));
  }
  const norm=Math.hypot(...v);
  return norm>=180?v.map(n=>n/norm):null;
}
export function identify(v,references) {
  if(!v)return null;
  const scores=[...references].map(([id, samples])=>[id,Math.max(...samples.map(sample=>v.reduce((n,x,i)=>n+x*sample[i],0)))])
    .sort((a,b)=>b[1]-a[1]);
  return scores[0]?.[1]>=.88 && scores[0][1]-(scores[1]?.[1]??0)>=.075 ? scores[0][0] : null;
}
export function camera(old,now,w,h) {
  const anchors=[[.22,.28],[.48,.25],[.75,.30],[.27,.48],[.72,.49]];
  const votes=[];
  for (const [fx,fy] of anchors) {
    const x=Math.round(w*fx),y=Math.round(h*fy);
    let texture=0;
    for(let j=-5;j<=5;j++)for(let i=-7;i<=7;i++)
      texture+=Math.abs(old[(y+j)*w+x+i]-old[(y+j)*w+x+i+1]);
    if(texture/165<9)continue;
    let best=Infinity, second=Infinity,bx=0,by=0,center=0;
    for(let dy=-5;dy<=5;dy++)for(let dx=-9;dx<=9;dx++){
      let score=0;
      for(let j=-5;j<=5;j+=2)for(let i=-7;i<=7;i+=2)
        score+=Math.abs(old[(y+j)*w+x+i]-now[(y+j+dy)*w+x+i+dx]);
      score/=48;
      if(dx===0&&dy===0)center=score;
      if(score<best){second=best;best=score;bx=dx;by=dy;}else if(score<second)second=score;
    }
    if(best>18||second-best<2||center-best<4||Math.abs(bx)===9||Math.abs(by)===5)continue;
    votes.push([bx,by]);
  }
  const consensus=votes.map(([x,y])=>votes.filter(([a,b])=>Math.abs(a-x)<=1&&Math.abs(b-y)<=1)).sort((a,b)=>b.length-a.length)[0];
  if(!consensus||consensus.length<3)return null;
  return consensus[0].map((_,i)=>-consensus.reduce((s,p)=>s+p[i],0)/consensus.length);
}
