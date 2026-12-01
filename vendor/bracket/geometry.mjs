// Relative dimensions fitted to the supplied isometric drawing.
export const W=6, D=4.28, H=7.05, base=1, wing=2.45, wall=1;
export const leftTower=1.35,rightTower=4.4,leftRib=2.4,rightRib=3.45;
export const shoulder=2.35,chamferLeft=1.15,chamferRight=4.85;
export const footprint=[[0,0],[W,0],[W,shoulder],[chamferRight,D],[chamferLeft,D],[0,shoulder]];
export const P=[leftRib,wall,H], Q=[leftRib,D,base];
const flat=(pairs,z)=>pairs.map(([x,y])=>[x,y,z]);
const upright=(pairs,y)=>pairs.map(([x,z])=>[x,y,z]);
const side=(pairs,x)=>pairs.map(([y,z])=>[x,y,z]);
const face=(points,n,kind)=>({points,n,kind});
const rear=[[0,0],[W,0],[W,wing],[rightTower,wing],[rightTower,H],[leftTower,H],[leftTower,wing],[0,wing]];
const nearSide=[[0,0],[shoulder,0],[shoulder,base],[wall,base],[wall,wing],[0,wing]];
const frontLeft=[[0,base],[leftRib,base],[leftRib,H],[leftTower,H],[leftTower,wing],[0,wing]];
const frontRight=[[rightRib,base],[W,base],[W,wing],[rightTower,wing],[rightTower,H],[rightRib,H]];
const rectangular=(l,r)=>[[l,0],[r,0],[r,wall],[l,wall]];
export const faces=[
 face(flat(footprint,0),[0,0,-1],'base'),
 face(upright(rear,0),[0,-1,0],'wall'),
 face(side(nearSide,0),[-1,0,0],'wall'),
 face(side(nearSide,W),[1,0,0],'wall'),
 face(upright(frontLeft,wall),[0,1,0],'wall'),
 face(upright(frontRight,wall),[0,1,0],'wall'),
 face(flat(rectangular(0,leftTower),wing),[0,0,1],'wall'),
 face(flat(rectangular(leftTower,rightTower),H),[0,0,1],'wall'),
 face(flat(rectangular(rightTower,W),wing),[0,0,1],'wall'),
 face(side([[0,wing],[wall,wing],[wall,H],[0,H]],leftTower),[-1,0,0],'wall'),
 face(side([[0,wing],[wall,wing],[wall,H],[0,H]],rightTower),[1,0,0],'wall'),
 face(flat([[0,wall],[leftRib,wall],[leftRib,D],[chamferLeft,D],[0,shoulder]],base),[0,0,1],'base'),
 face(flat([[rightRib,wall],[W,wall],[W,shoulder],[chamferRight,D],[rightRib,D]],base),[0,0,1],'base'),
 face(side([[wall,base],[D,base],[wall,H]],leftRib),[-1,0,0],'rib'),
 face(side([[wall,base],[D,base],[wall,H]],rightRib),[1,0,0],'rib'),
 face([P,Q,[rightRib,D,base],[rightRib,wall,H]],[0,(H-base)/(D-wall),1],'rib'),
 ...[2,3,4].map(i=>{
  const a=footprint[i],b=footprint[i+1];
  return face([...flat([a,b],0),...flat([b,a],base)],[b[1]-a[1],a[0]-b[0],0],'base');
 })
];
export const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const minus=(a,b)=>a.map((v,i)=>v-b[i]), cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const epsilon=1e-7;
function contains(p,polygon){
 let inside=false;
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length],ab=minus(b,a),ap=minus(p,a);
  if(Math.abs(cross(ab,ap))<epsilon&&dot(ap,ab)>=-epsilon&&dot(ap,ab)<=dot(ab,ab)+epsilon)return true;
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))inside=!inside;
 }
 return inside;
}
function sliceEdge(a,b,project,surfaces){
 const start=project(a),end=project(b),direction=minus(end,start);
 if(dot(direction,direction)<epsilon)return [];
 const stops=[0,1];
 function stop(t){if(t>epsilon&&t<1-epsilon)stops.push(t);}
 for(const f of surfaces){
  const depthA=dot(f.n,minus(f.points[0],a)),depthB=dot(f.n,minus(f.points[0],b));
  if(Math.abs(depthA-depthB)>epsilon)stop(depthA/(depthA-depthB));
  f.flat.forEach((p,i)=>{
   const edge=minus(f.flat[(i+1)%f.flat.length],p),offset=minus(p,start),den=cross(direction,edge);
   if(Math.abs(den)>epsilon){
    const along=cross(offset,direction)/den;
    if(along>=-epsilon&&along<=1+epsilon)stop(cross(offset,edge)/den);
   }else if(Math.abs(cross(offset,direction))<epsilon){
    stop(dot(offset,direction)/dot(direction,direction));
    stop(dot(minus(f.flat[(i+1)%f.flat.length],start),direction)/dot(direction,direction));
   }
  });
 }
 stops.sort((a,b)=>a-b);
 const result=[];
 for(let i=1;i<stops.length;i++){
  const lo=stops[i-1],hi=stops[i];
  if(hi-lo<epsilon)continue;
  const probe=mix(a,b,(lo+hi)*.5),flat=project(probe);
  const hidden=surfaces.some(f=>dot(f.n,minus(f.points[0],probe))/f.den>epsilon&&contains(flat,f.flat));
  if(result.at(-1)?.hidden===hidden)result.at(-1).hi=hi;
  else result.push({lo,hi,hidden});
 }
 return result.map(({lo,hi,hidden})=>({a:mix(start,end,lo),b:mix(start,end,hi),hidden}));
}
export function projectEdges(project,eye){
 const surfaces=faces.filter(f=>dot(f.n,eye)>epsilon).map(f=>({...f,den:dot(f.n,eye),flat:f.points.map(project)}));
 const seen=new Set();
 return faces.flatMap(f=>f.points.flatMap((a,i)=>{
  const b=f.points[(i+1)%f.points.length],key=[a.join(),b.join()].sort().join('|');
  if(seen.has(key))return [];
  seen.add(key);
  return sliceEdge(a,b,project,surfaces);
 })).sort((a,b)=>Number(b.hidden)-Number(a.hidden));
}
export const front=projectEdges(([x,,z])=>[x,z],[0,1,0]);
export const top=projectEdges(([x,y])=>[x,y],[0,0,1]);
export const profile=projectEdges(([,y,z])=>[y,z],[-1,0,0]);
export const isoProject=([x,y,z])=>[(x+y)*Math.sqrt(3)/2,(y-x)/2-z];
export const iso=projectEdges(isoProject,[-1,1,1]).filter(e=>!e.hidden);
