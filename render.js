'use strict';
(function(global){
const Art=global.LigaArenaArt, tau=Math.PI*2;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const unit=a=>{let l=Math.hypot(a.x,a.y,a.z)||1;return{x:a.x/l,y:a.y/l,z:a.z/l};};
const v=(x,y,z)=>({x,y,z});
const sum=(a,b)=>v(a.x+b.x,a.y+b.y,a.z+b.z);
const mul=(a,n)=>v(a.x*n,a.y*n,a.z*n);
const lerp=(a,b,t)=>sum(mul(a,1-t),mul(b,t));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const angleZero=(a,b,t)=>turn(a,b,t);
// A single stance-to-recovery curve drives the entire keeper rig. Times are simulation seconds.
function keeperPose(t){
 if(t<=0||t>=.94)return {push:0,turn:0,travel:0,pivot:0,reach:0,drop:0};
 const load=ease(0,.12,t)*(1-ease(.132,.29,t)),push=ease(.10,.285,t),land=ease(.29,.50,t),getUp=ease(.56,.94,t);
 return {push:load,turn:(.98*push+.108*land)*(1-getUp),travel:push*(1-getUp),pivot:.27*push*(1-land),reach:ease(.095,.26,t)*(1-ease(.40,.73,t)),drop:.12*load+.60*land*(1-getUp)};
}
const rings=Object.fromEntries([5,6,8,10].map(n=>[n,Array.from({length:n},(_,i)=>[Math.cos(tau*i/n),Math.sin(tau*i/n)])]));
const colCache=new Map();
function shade(c,k){
 k=Math.round(k*32)/32; const key=c+':'+k;if(colCache.has(key))return colCache.get(key);
 if(c.length!==7||c[0]!=='#')return c;
 const a=[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k)));
 const out='rgb('+a.join(',')+')';colCache.set(key,out);return out;
}
const rng=i=>((Math.sin(i*42.138+7.13)*12751)%1+1)%1;
const lights={
 city:{sun:[-.66,.68,-.31],sky:'#f6bf94',haze:'#dca995'},
 port:{sun:[-.36,.85,-.54],sky:'#d5ebef',haze:'#9cb1c0'},
 neon:{sun:[-.54,.73,-.42],sky:'#afa8e9',haze:'#6e76b1'},
 summit:{sun:[.22,.91,-.40],sky:'#e9e9c2',haze:'#acc7bf'},
 metro:{sun:[-.51,.74,-.45],sky:'#cfbfed',haze:'#929fbc'},
 court:{sun:[-.64,.74,-.18],sky:'#f4dbb1',haze:'#c9ae99'},
 dockyard:{sun:[.40,.75,-.53],sky:'#b6d6e5',haze:'#9fa9bc'},
 alley:{sun:[-.58,.66,-.48],sky:'#ffd2a3',haze:'#d8ac9d'}
};
function mixColor(a,b,t){
 if(a[0]!=='#'||a.length!==7||b[0]!=='#'||b.length!==7)return a;
 const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);
 return '#'+[16,8,0].map(n=>Math.round(mix((A>>n)&255,(B>>n)&255,t)).toString(16).padStart(2,'0')).join('');
}
const morse=Array.from({length:400},(_,i)=>[rng(i*19+2),rng(i*19+3),rng(i*19+4),rng(i*19+5)]);
const jitter=i=>rng(i)-.5;
const inter={
 squad:{colors:['#12282a','#214343','#7ed7c5'],floor:'#1e363b',dist:13.9,height:4.7,y:1.55,az:.40},
 club:{colors:['#21162e','#3d2941','#f0c77c'],floor:'#312741',dist:9.4,height:3.60,y:1.66,az:.47},
 clubLine:{colors:['#112d2b','#21463f','#7dffcf'],floor:'#243f3d',dist:11.4,height:7.25,y:1.12,az:.56},
 store:{colors:['#151538','#272444','#a491ff'],floor:'#282d4a',dist:9.1,height:3.8,y:1.71,az:.44},
 exchange:{colors:['#082a38','#214b5c','#81bdff'],floor:'#1b374a',dist:10.1,height:4.5,y:1.45,az:.65},
 collection:{colors:['#2a192b','#49334d','#e9a1f2'],floor:'#34273c',dist:10.6,height:3.80,y:1.61,az:.54},
 objectives:{colors:['#172838','#304359','#7df3db'],floor:'#263a55',dist:9.8,height:4.20,y:1.56,az:.48},
 kit:{colors:['#231c39','#3a2f51','#d7b6fb'],floor:'#302a48',dist:7.35,height:3.0,y:1.55,az:.37}
};
class Draw3D{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.cam={x:0,z:0};this.view=null;this.lastT=null;this.poses=new Map();}
 setup(m,preview,t,scene='play'){
  const c=this.c,W=this.canvas.width,H=this.canvas.height,aspect=W/H;
  this.W=W;this.H=H;this.f=Math.min(H*1.1,W*.89);this.cx=W*.50;this.cy=H*.49;this.scene=scene;this.menu=preview;this.low=m.cfg.graphics==='low';this.interior=preview?inter[scene]:null;
  this.lights=lights[m.arena.style]||lights.port;this.sun=v(...this.lights.sun);
  this.atmosphere=!this.low&&!this.interior;
  this.distant=false;
  let eye,target;
  if(preview){
   const sw=Math.sin(t*.00022),cw=Math.cos(t*.00022),wide=aspect>1.17;
   this.cx=W*(wide?.747:.56);this.cy=H*(wide?.57:.34);this.f=Math.min(H*1.0,W*1.2);
   if(scene==='play'||scene==='arenas'){
    const a=sw*.34-.48,dist=m.n===3?29:scene==='arenas'?46:39;
    eye=v(Math.sin(a)*dist,(m.n===3?11.2:14.2)+cw*1.35,Math.cos(a)*dist);target=v(0,1.3,-1);
   }else{
    const set=this.interior,a=sw*(set?.18:.34)+(set?.az??.39),dist=set?.dist??(scene==='modes'?10.8:7.8);
    const space=scene==='squad'?Math.max(dist,m.n*2.7):dist;
    const floor=scene==='clubLine';
    this.f=Math.min(H*(wide?1.26:.87),W*(wide?1.04:1.04));
    this.cx=W*(wide?(floor?.745:.738):.56);
    this.cy=H*(wide?(floor?.58:.57):.34);
    eye=v(Math.sin(a)*space,(set?.height??3.05)+cw*.23,Math.cos(a)*space);target=v(0,set?.y??1.55,0);
   }
  }else{
   const active=m.players[m.active]||m.players[0],P=m.field,sq=m.n===3?.67:m.n===7?1.13:1;
   const dt=clamp((t-(this.lastT??t))/1000,.003,.067),snap=this.lastMatch!==m;
   if(snap){this.cam.x=m.ball.x*.80;this.cam.z=m.ball.z*.24;this.lastMatch=m;this.poses.clear();}
   this.lastT=t;
   const viewBall=m.goalBall||m.ball,tx=clamp(viewBall.x*(m.goalBall?.97:.76)+active.x*(m.goalBall?0:.14),-P.x*.94,P.x*.94),tz=clamp(viewBall.z*.32,-P.z*.35,P.z*.35);
   this.cam.x+=(tx-this.cam.x)*(1-Math.exp(-dt*4.5));this.cam.z+=(tz-this.cam.z)*(1-Math.exp(-dt*3.9));
   const base=aspect<1.10?1.19:1,zoom=clamp(Number(m.cfg.zoom??m.cfg.cameraZoom)||1,.80,1.20),pan=clamp(Number(m.cfg.pan??m.cfg.cameraPan)||0,-1,1)*P.z*.15;
   const X=this.cam.x,Z=this.cam.z+pan;
   const mode=m.cfg.camera||'tv';
   const FOV={
    tv:[v(X-2,30*sq*base,Z+39*sq*base),v(X+1,0,Z-4*sq),.985],
    high:[v(X-1.6,52*sq*base,Z+44*sq*base),v(X,0,Z-2*sq),1.01],
    close:[v(X-5*sq,15.4*sq*base,Z+24*sq*base),v(X+2,1.05,Z-2.5*sq),.96],
    end:[v(-P.x-13*sq*base,23.5*sq*base,clamp(m.ball.z*.45+pan,-P.z*.56,P.z*.56)+2),v(clamp(X,-P.x*.44,P.x*.62),.65,m.ball.z*.30),1.08]
   };
   let [nextEye,nextTarget,fov]=FOV[mode]||FOV.tv,cy=.47;
   if(m.drill){
    const p=m.players[m.active]||active,aim=(m.drill.aim||0)*P.goal*.47;
    const drillView={
     tv:[v(p.x-8.5,7.6,p.z+10.2),v((p.x+P.x)*.5,1.08,aim),1],
     high:[v(p.x-9.4,15.2,p.z+11.5),v((p.x+P.x)*.54,.48,aim),1.06],
     close:[v(p.x-7.7,4.85,p.z+5.85),v(p.x+(P.x-p.x)*.37,1.03,aim*.48+p.z*.20),.87],
     end:[v(P.x+8.7,7.3,clamp(P.goal+4.8+pan,6,12)),v((p.x+P.x)*.53,.81,aim*.72),1.04]
    };
    [nextEye,nextTarget,fov]=drillView[mode]||drillView.tv;
    nextEye.z+=pan*.45;cy=.53;
   }
   const nextF=Math.min(H*fov,W*(m.drill?.90:.83))*zoom,blend=1-Math.exp(-dt*6.6);
   if(snap||!this.view)this.view={eye:nextEye,target:nextTarget,f:nextF,cy};
   else{const q=this.view;q.eye=lerp(q.eye,nextEye,blend);q.target=lerp(q.target,nextTarget,blend);q.f+=(nextF-q.f)*blend;q.cy+=(cy-q.cy)*blend;}
   eye=this.view.eye;target=this.view.target;this.f=this.view.f;this.cy=H*this.view.cy;
  }
  this.eye=eye;
  const f=unit(sub(target,this.eye)),r=unit(cross(f,v(0,1,0))),u=cross(r,f);
  this.r=r;this.u=u;this.fw=f;this.queue=[];
  const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,this.interior?.colors[0]??m.arena.sky[0]);bg.addColorStop(.78,this.interior?.colors[1]??m.arena.sky[1]);bg.addColorStop(1,this.interior?.floor??'#16262a');c.fillStyle=bg;c.fillRect(0,0,W,H);
  if(!this.interior&&(m.arena.style==='neon'||m.arena.style==='city')){
   const day=m.arena.style==='city',sx=W*.80,sy=H*.21,S=day?H*.07:H*.031;
   if(!this.low){
    const glow=c.createRadialGradient(sx,sy,S*.05,sx,sy,S*4.8);
    glow.addColorStop(0,day?'#ffd3a6cf':'#dedaffbb');glow.addColorStop(.28,day?'#ffbf8854':'#c6baff31');
    glow.addColorStop(1,'#ffffff00');c.fillStyle=glow;c.fillRect(sx-S*4.8,sy-S*4.8,S*9.6,S*9.6);
   }
   c.fillStyle=day?'#ffe3bd':'#f1e7ff';c.beginPath();c.arc(sx,sy,S,0,tau);c.fill();
   if(!day)for(let i=0;i<(this.low?28:68);i++){c.globalAlpha=.16+rng(i+14)*.45;c.fillRect(rng(i+50)*W,rng(i+200)*H*.42,i%13===0?2:1,1);}c.globalAlpha=1;
  }

 }
 camera(p){const a=sub(p,this.eye);return{x:dot(a,this.r),y:dot(a,this.u),z:dot(a,this.fw)};}
 project(p){const a=this.camera(p);return a.z>.4?this.pix(a):null;}
 pix(p){return{x:this.cx+p.x*this.f/p.z,y:this.cy-p.y*this.f/p.z,z:p.z};}
 poly(points,color,immediate=false,depthOffset=0,stroke=null){
  if(points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z)))return;
  let a=points.map(p=>this.camera(p)),b=[];
  for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length],pin=p.z>=.45,qin=q.z>=.45;
   if(pin)b.push(p);if(pin!==qin){const t=(.45-p.z)/(q.z-p.z);b.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:.45});}
  }
  if(b.length<3)return;let pp=b.map(p=>this.pix(p));
  if(pp.every(p=>p.x<-.5)||pp.every(p=>p.x>this.W+.5)||pp.every(p=>p.y<-.5)||pp.every(p=>p.y>this.H+.5))return;
  const depth=b.reduce((s,p)=>s+p.z,0)/b.length+depthOffset;
  const shadeDistance=this.distant&&this.atmosphere?.31*ease(58,155,depth):0;
  const item={p:pp,color:shadeDistance?mixColor(color,this.lights.haze,shadeDistance):color,stroke,depth,seq:this.queue.length};if(immediate)this.drawPoly(item);else this.queue.push(item);
 }
 drawPoly(item){const c=this.c;let [a,...b]=item.p;c.beginPath();c.moveTo(a.x,a.y);for(const q of b)c.lineTo(q.x,q.y);c.closePath();c.fillStyle=item.color;c.fill();if(item.stroke){c.strokeStyle=item.stroke;c.lineWidth=.6;c.stroke();}}
 flush(){this.queue.sort((a,b)=>b.depth-a.depth||(a.seq??0)-(b.seq??0));this.queue.forEach(i=>i.line?this.drawStroke(i):i.ball?this.drawBall(i):i.text?this.label(i):this.drawPoly(i));this.queue=[];}
 stroke(points,color,width=.77,offset=0){
  let group=[],depth=0;
  const commit=()=>{if(group.length>1)this.queue.push({line:group,color,width,depth:depth/group.length+offset});group=[];depth=0;};
  for(const p of points){const q=this.project(p);if(!q){commit();continue;}group.push(q);depth+=q.z;}commit();
 }
 drawStroke(o){
  const c=this.c;c.lineJoin='round';c.lineCap='round';c.beginPath();c.moveTo(o.line[0].x,o.line[0].y);
  for(let i=1;i<o.line.length;i++)c.lineTo(o.line[i].x,o.line[i].y);c.lineWidth=o.width;c.strokeStyle=o.color;c.stroke();
 }
 limb(a,b,r0,r1,color,segments=6,flatten=1,axis=null,offset=0){
  const up=unit(sub(b,a));let right=axis?unit(sub(axis,mul(up,dot(axis,up)))):null;
  if(!right||Math.hypot(right.x,right.y,right.z)<.1)right=unit(cross(Math.abs(up.y)>.9?v(1,0,0):v(0,1,0),up));
  const across=cross(up,right),N=rings[segments],build=(o,r)=>N.map(([x,z])=>sum(o,sum(mul(right,x*r),mul(across,z*r*flatten))));
  const A=build(a,r0),B=build(b,r1);
  this.skinRings([A,B],color,offset);
 }
 skinRings(rows,color,offset=0,caps=true){
  const center=pts=>mul(pts.reduce(sum,v(0,0,0)),1/pts.length),centers=rows.map(center);
  const fill=(pts,around)=>{
   let n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]))),p=center(pts);
   if(dot(n,sub(p,around))<0)n=mul(n,-1);
   if(dot(n,sub(this.eye,p))<.001)return;
   const key=this.low?v(-.43,.78,.46):(this.sun||v(-.43,.78,.46));
   const lamp=Math.max(0,dot(n,key)),bounce=Math.max(0,dot(n,v(.38,.12,.87)));
   const S=this.low?.77+.27*lamp:.70+.37*lamp+.12*bounce;
   this.poly(pts,shade(color,S),false,offset);
  };
  for(let row=0;row<rows.length-1;row++){
   const A=rows[row],B=rows[row+1],axis=lerp(centers[row],centers[row+1],.5);
   for(let i=0;i<A.length;i++){const j=(i+1)%A.length;fill([A[i],B[i],B[j],A[j]],axis);}
  }
  if(caps){fill(rows[0],centers[1]);fill(rows.at(-1),centers.at(-2));}
 }
 rect(x1,z1,x2,z2,y,color,immediate=true){this.poly([v(x1,y,z1),v(x2,y,z1),v(x2,y,z2),v(x1,y,z2)],color,immediate);}
 bar(a,b,width,color,offset=0){
  let [x,z]=[b.x-a.x,b.z-a.z],l=Math.hypot(x,z)||1,dx=z/l*width*.5,dz=-x/l*width*.5;
  this.poly([v(a.x+dx,a.y,a.z+dz),v(a.x-dx,a.y,a.z-dz),v(b.x-dx,b.y,b.z-dz),v(b.x+dx,b.y,b.z+dz)],color,offset===-999,offset);
 }
 box(x,y,z,w,h,d,color,angle=0, offset=0){
  let C=Math.cos(angle),S=Math.sin(angle);const tr=(a,b,k)=>v(x+C*a-S*k,y+b,z+S*a+C*k),a=w*.5,b=d*.5;
  const a0=tr(-a,0,-b),a1=tr(a,0,-b),a2=tr(a,0,b),a3=tr(-a,0,b),b0=tr(-a,h,-b),b1=tr(a,h,-b),b2=tr(a,h,b),b3=tr(-a,h,b);
  const ex=this.eye.x-x,ez=this.eye.z-z,ax=ex*C+ez*S,az=-ex*S+ez*C;
  this.poly([b0,b1,b2,b3],shade(color,1.14),false,offset);
  this.poly(ax>0?[a1,a2,b2,b1]:[a0,a3,b3,b0],shade(color,.76),false,offset);
  this.poly(az>0?[a3,a2,b2,b3]:[a0,a1,b1,b0],shade(color,.94),false,offset);
 }
 disk(x,z,r,y,col){let a=[];for(let i=0;i<18;i++)a.push(v(x+Math.cos(i*tau/18)*r,y,z+Math.sin(i*tau/18)*r));this.poly(a,col,true);}
 facets(x,y,z,rx,ry,rz,color,angle=0,steps=9){
  const ring=(sy,r)=>Array.from({length:steps},(_,i)=>v(x+rx*r*Math.cos(tau*i/steps+angle),y+ry*sy,z+rz*r*Math.sin(tau*i/steps+angle)));
  const rows=[ring(-.96,.28),ring(-.54,.87),ring(.13,1),ring(.75,.72),ring(1,.21)];
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<steps;i++){
   const k=(i+1)%steps,a=rows[j][i],b=rows[j][k],d=rows[j+1][i],e=rows[j+1][k],az=tau*(i+.5)/steps+angle;
   const nx=Math.cos(az),nz=Math.sin(az), facing=(this.eye.x-x)*nx+(this.eye.z-z)*nz;
   if(facing<-.08&&j!==3)continue;
   this.poly([a,b,e,d],shade(color,.75+.27*Math.max(0,-nx*.38+nz*.65+(j-2)*.24)));
  }
  this.poly(rows.at(-1),shade(color,1.12));
 }
 light(x,z,r,color){
  const a=this.project(v(x,.05,z)),edge=this.project(v(x+r,.05,z));
  if(!a||!edge)return;
  const R=Math.max(2,Math.hypot(edge.x-a.x,edge.y-a.y)),c=this.c;
  c.save();c.translate(a.x,a.y);c.scale(1,.46);const g=c.createRadialGradient(0,0,1,0,0,R);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-R,-R,R*2,R*2);c.restore();
 }
 ring(cx,cz,rx,rz,a,b,col,w=.22){
  const count=Math.ceil(Math.abs(b-a)*10);for(let i=0;i<count;i++){const j=a+(b-a)*i/count,k=a+(b-a)*(i+1)/count;
   this.bar(v(cx+Math.cos(j)*rx,.035,cz+Math.sin(j)*rz),v(cx+Math.cos(k)*rx,.035,cz+Math.sin(k)*rz),w,col,-999);
  }
 }
 turfDetail(m,x,z){
  const c=this.c,near=m.n===3?.67:1,ground=m.n===3?'#ebd4c197':'#c4dfbc80';
  // Patches are world anchored; no one-pixel time-varying noise or coplanar alternating base faces.
  for(let i=0;i<morse.length;i++){
   const [u,vv,w,a]=morse[i],X=(u-.5)*x*1.969,Z=(vv-.5)*z*1.95;
   const at=this.project(v(X,.008,Z));if(!at)continue;
   const px=this.f/at.z,fade=ease(4,17,px);if(fade<.06)continue;
   const d=(.19+w*.44)*near,r=(.12+a*.38)*near;
   const rgb=i%3===0?(m.n===3?'#545263':'#183a25'):(i%3===1?ground.slice(0,7):'#709a67');
   const color=rgb+Math.round((i%3===2?24:31)*fade).toString(16).padStart(2,'0');
   this.poly([v(X-d,.009,Z),v(X-.16*d,.009,Z-r),v(X+d,.009,Z-r*.24),v(X+d*.68,.009,Z+r*.48),v(X-.18*d,.009,Z+r*.73)],color,true);
  }
  const corners=[v(-x,.010,-z),v(x,.010,-z),v(x,.010,z),v(-x,.010,z)].map(p=>this.project(p));if(corners.some(p=>!p))return;
  c.save();c.beginPath();c.moveTo(corners[0].x,corners[0].y);
  for(let i=1;i<corners.length;i++)c.lineTo(corners[i].x,corners[i].y);c.closePath();c.clip();
  const space=c.createLinearGradient(this.W*.14,this.H*.10,this.W*.77,this.H);
  space.addColorStop(0,'#293d5d34');space.addColorStop(.44,'#ffffff05');space.addColorStop(.68,'#edfdc71a');space.addColorStop(1,'#071c1825');
  c.fillStyle=space;c.fillRect(0,0,this.W,this.H);c.restore();
 }
 grassShadow(x,z,oc=.9,r=.3,length=1.28){
  const A=this.project(v(x,.034,z)),B=this.project(v(x-this.sun.x*length,.034,z-this.sun.z*length));
  const edge=this.project(v(x+r,.034,z));if(!A||!B||!edge)return;
  const w=Math.max(.65,Math.hypot(edge.x-A.x,edge.y-A.y)),stretch=Math.max(w,Math.hypot(B.x-A.x,B.y-A.y)+w*.67);
  const c=this.c,g=c.createRadialGradient(0,0,.03,0,0,1);
  g.addColorStop(0,'rgba(8,19,19,'+(.39*oc)+')');g.addColorStop(.48,'rgba(12,21,24,'+(.24*oc)+')');g.addColorStop(1,'rgba(8,19,19,0)');
  c.save();c.translate((A.x+B.x)*.5,(A.y+B.y)*.5);
  if(c.rotate)c.rotate(Math.atan2(B.y-A.y,B.x-A.x));c.scale(stretch,w*.68);
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 field(m){
  const P=m.field,x=P.x,z=P.z,cl=m.n===3?'#dce9e9d8':'#deefdbe0';this.rect(-900,-900,900,900,-.30,m.arena.ground||'#27353a');
  this.rect(-x-20,-z-17,x+20,z+20,-.23,shade(m.arena.turf[1],.66));
  this.rect(-x-7,-z-5,x+7,z+5,-.09,shade(m.arena.turf[1],.82));
  // Continuous base under alternate mowing stripes: adjoining antialiased strips no longer expose seams.
  this.rect(-x,-z,x,z,0,m.arena.turf[0]);
  const stripes=this.low?6:14,step=2*x/stripes;
  for(let i=1;i<stripes;i+=2)this.rect(-x+i*step,-z,-x+(i+1)*step,z,.003,m.arena.turf[1]);
  if(!this.low){
   this.turfDetail(m,x,z);
   this.light(0,0,x*1.25,'#d7ffe031');
   this.light(-x*.81,z*.72,x*.76,'#233a4b67');
   this.light(x*.75,-z*.72,x*.81,'#f8e3b82a');
   if(m.arena.style==='city'){this.light(-x*.48,-z*.43,x*.62,'#ffc09134');this.light(x*.44,z*.54,x*.65,'#536aa326');}
   if(m.arena.style==='port'||m.arena.style==='dockyard'){this.light(-x*.62,z*.40,x*.72,'#719dbb26');this.light(x*.56,-z*.52,x*.52,'#ecc09321');}
   if(m.arena.style==='summit')this.light(x*.77,-z*.46,x*.74,'#dfe9c032');
   if(m.arena.style==='alley')this.light(0,z*.43,x*.84,'#f6b77d42');
   if(m.arena.style==='neon'){this.light(-x*.69,-z*.46,x*.81,'#735dfe5a');this.light(x*.74,-z*.38,x*.77,'#51aaff55');}
  }
  const border=(x1,z1,x2,z2,w=.19)=>this.bar(v(x1,.038,z1),v(x2,.038,z2),w,cl,-999);
  border(-x,-z,x,-z);border(x,-z,x,z);border(x,z,-x,z);border(-x,z,-x,-z);border(0,-z,0,z);
  const ringWidth=clamp(this.f*.172/(this.project(v(0,.048,0))?.z||51),.83,2.1);
  const c=this.c, center=Array.from({length:49},(_,i)=>this.project(v(Math.cos(i*tau/48)*x*.155,.041,Math.sin(i*tau/48)*x*.155))).filter(Boolean);
  if(center.length>2){c.beginPath();c.moveTo(center[0].x,center[0].y);for(let i=1;i<center.length;i++)c.lineTo(center[i].x,center[i].y);c.closePath();c.lineWidth=ringWidth;c.strokeStyle=cl;c.stroke();}
  this.disk(0,0,.24,.055,cl);
  for(const s of [-1,1]){
   const w=Math.min(z*.49,13),d=x*.23, sw=Math.min(z*.284,8),sd=x*.079;
   border(s*x,-w,s*(x-d),-w);border(s*(x-d),-w,s*(x-d),w);border(s*(x-d),w,s*x,w);
   border(s*x,-sw,s*(x-sd),-sw);border(s*(x-sd),-sw,s*(x-sd),sw);border(s*(x-sd),sw,s*x,sw);
   this.disk(s*(x-x*.167),0,.19,.055,cl);
   if(m.n!==3){
    const rad=x*.147,line=x-d,point=x-x*.167,arc=Math.acos(clamp((point-line)/rad,0,1));
    this.ring(s*point,0,rad,rad,s>0?Math.PI-arc:-arc,s>0?Math.PI+arc:arc,cl,.152);
   }
   for(const k of [-1,1])this.ring(s*x,k*z,1.35,1.35,s>0?(k>0?Math.PI:Math.PI*.5):(k>0?Math.PI*1.5:0),s>0?(k>0?Math.PI*1.5:Math.PI):(k>0?tau:Math.PI*.5),cl,.16);
  }
 }
 goals(m){
  const P=m.field;for(const sign of [-1,1]){
   const x=sign*P.x,depth=m.n===3?1.72:2.90,g=P.goal,y=P.bar;
   const back=y*.85,post=m.n===3?.105:.135;
   const near=this.project(v(x,y*.6,0)),scale=this.f/(near?.z??125),alpha=Math.floor(mix(36,104,ease(3.2,20,scale))).toString(16).padStart(2,'0');
   const tint=(m.arena.style==='neon'?'#d8cbff':'#e2efe5')+alpha,lineWidth=mix(.76,1.08,ease(5,22,scale));
   const net=m.net,age=m.t-(net?.at??-10),react=net?.dir===sign&&age>=0&&age<1.55;
   const decay=react?Math.exp(-age*3.0)*Math.sin(age*12.7):0;
   const wire=(f,h,w)=>{
    const yy=h*y*(1-f*.15),zz=w*g,dist=(zz-(net?.z??0))**2*.23+(yy-(net?.y??0))**2*.52;
    const wave=decay*clamp((net?.power??28)/27,.40,1.55)*Math.exp(-dist)*f;
    return v(x+sign*(f*depth+wave),yy+wave*.18*h,zz+wave*.13*w);
   };
   for(const k of [-1,1]){
    this.limb(v(x,0,k*g),v(x,y,k*g),post,post,'#e4f0e9',6);
    this.limb(v(x+sign*depth,0,k*g),v(x+sign*depth,back,k*g),post*.59,post*.55,'#8aaba7',6);
    this.limb(v(x,y,k*g),v(x+sign*depth,back,k*g),post*.65,post*.56,'#b7d4ca',6);
   }
   this.limb(v(x,y,-g),v(x,y,g),post,post,'#e4f0e9',6);
   const detail=this.low?(m.n===3?5:7):(m.n===3?9:12);
   for(let i=0;i<=detail;i++){
    const w=2*i/detail-1;
    this.stroke(Array.from({length:7},(_,k)=>wire(k/6,1,w)),tint,lineWidth);
    this.stroke(Array.from({length:6},(_,k)=>wire(1,k/5,w)),tint,lineWidth);
   }
   for(let k=1;k<=5;k+=this.low?2:1){
    const h=k/5;
    this.stroke(Array.from({length:detail+1},(_,i)=>wire(1,h,2*i/detail-1)),tint,lineWidth);
    for(const dir of [-1,1])this.stroke(Array.from({length:8},(_,i)=>wire(i/7,h,dir)),tint,lineWidth);
   }
   for(let i=1;i<=5;i+=this.low?2:1){
    const f=i/5;
    this.stroke(Array.from({length:detail+1},(_,i)=>wire(f,1,2*i/detail-1)),tint,lineWidth);
    for(const dir of [-1,1])this.stroke(Array.from({length:7},(_,k)=>wire(f,k/6,dir)),tint,lineWidth);
   }
  }
  if(m.n!==3)for(const x of [-P.x,P.x])for(const z of [-P.z,P.z]){
   this.limb(v(x,0,z),v(x,1.67,z),.041,.039,'#e1e9e9',5);
   this.poly([v(x+.03,1.59,z),v(x+.70,1.54,z),v(x+.63,1.16,z),v(x+.03,1.18,z)],m.arena.trim);
  }
 }
 endStands(m){
  const A=m.arena,P=m.field;
  for(const side of [-1,1]){
   const rim=P.x+13.5;
   for(let row=0;row<4;row++){
    const x=side*(rim+row*2.15), level=.78+row*1.03;
    this.box(x,-.25,0,2.1,level,P.z*2.8,shade(A.seats,row%2?.87:1.04));
    for(let i=0;i<(this.low?0:24);i++){
     if((i%11===5)||rng(i+row*32+side*7)>.71)continue;
     const z=(i-15.5)*(P.z/13),h=.39+rng(i+row*154)*.28,tone=[A.trim,'#c7c7b1','#698b96','#9cabd0','#d6857f'][Math.floor(rng(i+row*40+side)*5)];
     this.box(x,level-.21,z,.39,h,.38,tone);
    }
   }
   this.box(side*(rim+8.4),3.7,0,1.0,.38,P.z*2.95,A.trim);
  }
  if(A.style==='summit'){
   for(let i=0;i<8;i++){
    const x=96+i*7,z=-92+i*26,h=8+rng(i+196)*26;
    this.poly([v(x,-.25,z-26),v(x-9,h,z-6),v(x+8,h*.46,z+6),v(x,-.25,z+28)],i%2?'#78999f':'#65828e');
   }
  }
 }
 backdrop(m){
  const st=m.arena, a=st.trim;
  if(st.street){Art.street(this,m);Art.surround(this,m);return;}
  Art.surround(this,m);this.endStands(m);
  if(m.n===7||st.style==='summit'||st.style==='metro'){Art.stands(this,m);this.grandstand(m);return;}
  // Far-side architecture lives in world space, not in the HUD.
  if(st.style==='city'){
   for(let i=0;i<23;i++){
    const x=-95+i*8.6,h=9+rng(i+50)*23,z=-68-rng(i+19)*12;
    this.box(x,-2,z,5+rng(i+1)*4,h,4+rng(i+2)*4,i%3===0?'#52395c':'#334061');
    for(let j=0;j<(this.low?2:4);j++)if(h>9+j*3){for(let k=-1;k<=1;k++)if(rng(i*9+j*3+k)>.47)this.box(x+k*1.33,4+j*3.25,z+2.6, .48,.54,.07,'#eeb597');}
   }
  }else if(st.style==='port'){
   for(let i=0;i<10;i++){let x=-55+i*12;for(let j=0;j<1+Math.floor(rng(i+90)*3);j++)this.box(x+j*.4,-.23+j*2.7,-48-i%2*4,9,2.4,4,['#435e7e','#46757c','#925a63','#89a3aa'][ (i+j)%4]);}
   const x=52;this.box(x,0,-65,3,23,3,'#d7e5df');this.box(x,21,-65,3.9,1.1,4,'#18445d');this.box(x,22.2,-65,2.9,2.1,3,'#f1d185');this.box(x,24.5,-65,4.35,.8,4.35,'#994650');
   for(const sx of [-50,18]){this.box(sx,0,-57,1.2,21,1.3,'#494c68');this.box(sx+7,20,-57,16,1,1.3,'#577182');this.box(sx+11,8,-57,.18,12,.18,'#395e78');}
  }else{
   for(let i=0;i<10;i++){
    const x=-51+i*11.4;this.box(x,0,-48,1.1,23,1.3,'#47476e');
    this.box(x,18,-34,1.0,1.0,29,'#49416e');
    for(let j=0;j<5;j++)this.box(x,17.70,-46+j*5.2,.32,.24,4.51,j%2?'#7697e3':'#bc84d9');
   }
   this.box(0,21,-38,105,1.7,1.4,'#3b3e64');this.box(0,21.15,-37.15,105,.21,.21,'#b482fd');
  }
  this.grandstand(m);
 }
 grandstand(m){
  const st=m.arena,P=m.field;
  const rows=this.low?3:st.style==='summit'?4:6,N=this.low?0:m.n===7?52:46;
  for(let r=0;r<rows;r++){
   const scale=this.low?1.52:1,y=.44+r*.58*scale,z=-P.z-3.7-r*1.14*scale,span=P.x+3.3;
   // Break up long coplanar faces. A single whole-stadium slab used to flicker in front of nearby spectators.
   for(let block=0;block<8;block++){
    const width=span/4,x=-span+width*(block+.5);
    this.box(x,y-.27,z,width-.13,.27,1.06,r%2?shade(st.seats,.84):st.seats);
    if(this.low)this.box(x,y-.048,z+.44,width-.39,.12,.17,st.accent+'60');
   }
   for(let i=0;i<N;i++){
    if(i%11===0||rng(i+r*117)<.19)continue;
    const x=-span+2*span*(i+.22)/N+jitter(i+r*53)*.21,h=.58+rng(i*3+r*153)*.22,w=.22+rng(i*8)*.16;
    const projected=this.project(v(x,y+h*.55,z));if(!projected)continue;
    const density=this.f*h/projected.z;
    // Keep each silhouette coherent in motion; small distant spectators become broad muted color dashes.
    const blend=ease(1.0,12,density),alpha=Math.round(mix(53,150,blend)).toString(16).padStart(2,'0');
    const cl=['#a8b8b2','#ad9980','#849eac','#ad8180',st.accent,'#687f8c'][Math.floor(rng(i*4+r*11)*6)];
    const shortY=y+h*.64,wTop=w*.55;
    this.poly([v(x-w,y+.035,z),v(x+w,y+.035,z),v(x+w*.87,y+h*.63,z),v(x+wTop,shortY,z),v(x+wTop*.78,y+h,z),v(x-wTop*.78,y+h,z),v(x-wTop,shortY,z),v(x-w*.86,y+h*.63,z)],cl+alpha,false,-.035);
   }
  }
  // Keep the end-camera lane open. These fixed low tiers never appear or disappear when changing view.
  for(const side of [-1,1]){
   const x=side*(P.x+5.0);
   for(let i=0;i<5;i++){
    const z=-P.z+(i+.5)*P.z*.15;
    this.box(x,.12,z,4.35,.76,P.z*.138,st.seats);
   }
  }
  const ad=-P.z-1.36;
  for(let i=0;i<13;i++){
   const w=P.x*2/13,x=-P.x+w*(i+.5);
   this.box(x,.09,ad,w-.19,.52,.28,'#152c36');
   this.box(x,.48,ad+.16,w-.37,.095,.075,i%2?st.trim:'#7ab8a7');
   this.box(x,.40,ad+.16,(w-.7)*(.3+(i%4)*.17),.045,.076,i%3?'#7aa7a7':st.accent);
  }
 }
 pose(m,p,preview){
  const key=p.official?'official':p.id,s=Math.hypot(p.vx||0,p.vz||0),dir=p.dir||0;
  if(preview)return {angle:dir,speed:s,phase:m.t*4.2+(p.wiggle||0)};
  let q=this.poses.get(key);
  if(!q||Math.hypot(p.x-q.x,p.z-q.z)>8||m.t<q.t){
   q={angle:dir,speed:s,phase:p.wiggle||0,x:p.x,z:p.z,t:m.t};this.poses.set(key,q);
  }
  const dt=clamp(m.t-q.t,0,.09);
  q.speed=mix(q.speed,s,1-Math.exp(-dt*10.4));
  q.angle=turn(q.angle,dir,1-Math.exp(-dt*(s<.38?8.3:12.0)));
  q.phase=(q.phase+q.speed*1.79*dt)%tau;
  q.x=p.x;q.z=p.z;q.t=m.t;return q;
 }
 headMesh(pelvis,skin,hc,hair){
  const N=rings[this.low?6:10],rings3=[];
  for(const [x,y,w,d] of [[.047,.79,.080,.093],[.057,.833,.124,.127],[.047,.913,.148,.150],[.028,.989,.15,.154]])
   rings3.push(N.map(([co,si])=>pelvis(x+co*d,y,si*w)));
  // A shared border between hair and skin, not intersecting overlapping closed eggs.
  const hairline=N.map(([co,si])=>{
   const part=hair===0?.025:hair===3?-.006:hair===4?.014:-.014;
   const floor=.974+.057*Math.max(0,co)-.040*Math.max(0,-co)+part;
   return pelvis(.025+co*.153,floor,si*.153);
  });
  const upper=N.map(([co,si])=>pelvis(.010+co*(hair===4?.124:.135),1.077+(hair%3)*.016,si*.122));
  const top=N.map(([co,si])=>pelvis(.004+co*(hair===4?.046:.072),1.120+(hair%3)*.013,si*.072));
  this.skinRings([...rings3.slice(0,3),hairline],skin,0,false);
  this.skinRings([hairline,upper,top],hc,-.012,false);
  // Upper cap closes the single head mesh and shares its outer vertices.
  this.poly(top,hc,false,-.018);
 }
 player(m,p,preview){
  if(p.hidden||p.sentOff)return;
  const ref=p.official,mine=p.side===0,gk=p.gk,q=p.profile||{};
  const jersey=ref?'#e4c745':gk?(mine?'#edb554':'#6aaaf1'):(mine?m.home.home:m.awayColor);
  const alt=ref?'#101e23':gk?'#fdf2d1':mine?(m.home.alt||shade(jersey,1.38)):shade(jersey,1.40),shorts=ref?'#20272d':gk?(mine?'#674039':'#213f51'):'#192b43';
  const skin=['#dfad85','#8e563d','#f3c8a9','#a76952','#c79369'][Math.abs(p.skin||0)%5],hair=q.hair??(p.skin||0),hc=['#242332','#251c24','#482e34','#211e2c','#422533','#885b40'][Math.abs(hair)%6];
  const scale=(q.height||180)/180,build=q.build||1;
  const image=this.project(v(p.x,1.05,p.z)),pixels=this.f/(image?.z??55),pose=this.pose(m,p,preview);
  const speed=pose.speed,run=ease(.06,7.8,speed),cycle=pose.phase;
  const dtSlide=m.t-(p.slideAt??-5),slide=ease(0,.135,dtSlide)*(1-ease(.38,.72,dtSlide));
  const dtDive=m.t-(p.dive??-4),g=keeperPose(dtDive),dive=g.turn;
  const dtKick=m.t-(p.kick??-3),kick=ease(0,.12,dtKick)*(1-ease(.148,.37,dtKick));
  const jump=clamp(Number(p.jumpHeight)||0,0,2);
  let a=pose.angle;
  if(slide&&Number.isFinite(p.slideDir))a=angleZero(a,p.slideDir,slide*.94);
  if(gk&&(dive||g.push))a=angleZero(a,p.side===0?0:Math.PI,Math.min(1,dive*1.25+g.push*.66));
  const forwardFlat=v(Math.cos(a),0,Math.sin(a)),rightFlat=v(-Math.sin(a),0,Math.cos(a)),up=v(0,1,0);
  const worldSide=Math.sign(p.diveDir)||1,dir=worldSide*(Math.cos(a)<0?-1:1);
  const lean=run*.13-slide*.72+g.push*.13;
  let torsoUp=unit(sum(mul(up,Math.cos(dive)),sum(mul(rightFlat,dir*Math.sin(dive)),mul(forwardFlat,lean))));
  const properRight=unit(cross(forwardFlat,torsoUp)),right=properRight;
  const forward=unit(cross(torsoUp,properRight));
  const skeletonY=1.09+jump+(1-Math.cos(cycle*2))*.021*run-.50*slide+g.pivot-g.drop;
  const base=v(p.x,p.y||0,p.z), hip=sum(base,sum(mul(up,skeletonY*scale),mul(rightFlat,g.travel*.39*dir)));
  const pelvis=(x,y,z)=>sum(hip,sum(mul(forward,x*build),sum(mul(torsoUp,y*scale),mul(right,z*build))));
  const ground=(x,y,z)=>sum(base,sum(mul(forwardFlat,x*build),sum(mul(up,y*scale),mul(rightFlat,z*build))));
  const foot=(x,y)=>v(x.x,Math.max(y,x.y),x.z);
  const ring=(x,y,w,d)=>rings[this.low?6:10].map(([co,si])=>pelvis(x+co*d,y,si*w));
  const part=(x,y,r1,r2,c)=>this.limb(x,y,r1*build,r2*build,c,this.low?6:8,.92,forward,-.005);
  if(this.low)this.disk(p.x,p.z,.52+.21*slide,.031,'#0e251d86');
  else if(this.interior)this.light(p.x,p.z,.80,'#111424a6');
  else {this.grassShadow(p.x,p.z,1-.21*jump,.35+.13*slide,(m.arena.style==='city'?2.10:1.28)*scale);this.light(p.x,p.z,.49,'#05161185');}
  if(!preview&&m.active===p.id&&!ref)this.ring(p.x,p.z,1.02,1.02,0,tau,'#ecffbf',.125);
  for(const k of [-1,1]){
   const f=Math.sin(cycle)*k,b=Math.cos(cycle)*k,back=Math.max(0,-f),swing=k===(q.foot==='L'?-1:1)?kick:0;
   const support=k===dir?0:1,bodyMix=ease(.06,.68,dive);
   const lift=Math.max(0,b)*(.16*run)+swing*.35+slide*.11+jump*.84;
   const grounded=ground(f*.40*run+swing*.72+(k===1?.83:.44)*slide-.16*g.push,.085+lift,k*(.145+.085*slide+.108*g.push));
   const tuck=.1*support*g.reach,airHeel=pelvis(-.05-.29*support,-.92+tuck,k*.15-.18*dir*g.reach);
   const heel=foot(lerp(grounded,airHeel,bodyMix),base.y+.062*scale);
   const toe=foot(sum(heel,mul(unit(lerp(forwardFlat,forward,bodyMix)),.285*build)),base.y+.066*scale);
   const walkKnee=ground(f*.21*run+.094+back*.105+swing*.26+slide*(k===1?.40:.22),.52+lift*.54-.20*slide-.12*g.push+jump*.17,k*.143);
   const diveKnee=pelvis(.038+.12*support,-.45,k*.136-.085*dir*g.reach);
   const knee=foot(lerp(walkKnee,diveKnee,bodyMix),base.y+.125*scale);
   const leg=pelvis(0,-.06,k*.145),cut=lerp(leg,knee,.55),sock=lerp(knee,heel,.39);
   part(leg,cut,.164,.133,shorts);part(cut,knee,.134,.102,skin);part(knee,sock,.111,.093,skin);
   part(sock,heel,.094,.069,alt);
   const boot=q.boots||'#edf0e3';
   this.limb(heel,toe,.116*build,.101*build,boot,this.low?6:8,.59,up,-.012);
   if(!this.low&&pixels>14){
    const tongue=sum(lerp(heel,toe,.54),mul(up,.073*scale)),soleEnd=sum(tongue,mul(forward,.086*build));
    this.limb(tongue,soleEnd,.039*build,.040*build,shade(boot,1.20),5,.44,up,-.031);
   }
   this.limb(sum(heel,mul(up,-.031)),sum(toe,mul(up,-.034)),.083,.076,'#303a3e',5,.59,up,-.014);
  }
  this.skinRings([ring(0,-.13,.263,.165),ring(-.008,.03,.277,.167),ring(-.01,.16,.265,.148)],shorts);
  this.skinRings([ring(-.008,.12,.255,.151),ring(-.006,.30,.238,.161),ring(0,.54,.291,.175),ring(.004,.66,.313,.143),ring(.007,.72,.210,.128)],jersey);
  const front=dot(sub(this.eye,hip),forward),face=front>=0?1:-1;
  const pattern=ref?'plain':mine?m.home.pattern:'stripe';
  if(pattern&&pattern!=='plain'&&Math.abs(front)>.10){
   const decal=(points)=>{
    const to=([y,z])=>{
     const x=face*(.178-Math.abs(z)*.31-(y>.60?(y-.60)*.20:0));
     return pelvis(x,y,z);
    };
    this.poly(points.map(to),alt,false,-.19);
   };
   if(pattern==='chevron')for(const q of [-1,1])decal([[.58,.22*q],[.52,.22*q],[.38,0],[.45,0]]);
   if(pattern==='pins')for(let i=-2;i<=2;i++)decal([[.18,i*.085-.009],[.68,i*.085-.011],[.68,i*.085+.01],[.18,i*.085+.010]]);
   if(pattern==='hoops')for(const y of [.24,.46])decal([[y,-.23],[y+.088,-.23],[y+.088,.23],[y,.23]]);
   if(pattern==='stripe')decal([[.17,-.15],[.685,-.15],[.685,-.062],[.17,-.062]]);
   if(pattern==='split')decal([[.16,0],[.686,0],[.686,.19],[.16,.19]]);
  }
  // The shirt sleeve, exposed arm, and palm use one connected skeletal chain.
  // 'signalsOfficially' must be boolean: undefined * offset was the cause of the invisible limbs.
  const goalElapsed=m.net?m.t-m.net.at:Infinity;
  const celebrating=!ref&&!gk&&!m.drill&&!preview&&m.goalBall&&p.side===(m.net?.dir>0?0:1)&&p.slot!==0;
  const cheer=celebrating?ease(0,.35,goalElapsed)*(1-ease(1.05,1.58,goalElapsed)):0;
  for(const k of [-1,1]){
   const f=Math.sin(cycle)*k,shoulder=pelvis(-.012,.625,k*.293),signalsOfficially=Boolean(ref&&p.signal&&k===1);
   const reach=g.reach*(k===dir?1:.64);
   const upPose=signalsOfficially?1:cheer,balance=slide*.59+kick*.30;
   const standardElbow=pelvis(-f*run*.235-.064-.07*slide+.035*upPose,.315+.34*upPose+.07*balance,k*(.429+.148*upPose+.116*balance));
   const standardWrist=pelvis(-f*run*.36+.052-.094*slide+.059*upPose,.080+.949*upPose+.11*balance,k*(.427+.152*upPose+.113*balance));
   const joint=(from,to,min,max,fallback)=>{
    const delta=sub(to,from),actual=Math.hypot(delta.x,delta.y,delta.z);
    const axis=actual>.040?mul(delta,1/actual):unit(fallback);
    return sum(from,mul(axis,clamp(actual,min*scale,max*scale)));
   };
   const outward=mul(right,k);
   const elbow=joint(shoulder,lerp(standardElbow,pelvis(.144,.825,k*.365+dir*.076),reach),.255,.397,outward);
   const wrist=joint(elbow,lerp(standardWrist,pelvis(.285,1.117,k*.389+dir*.100),reach),.216,.364,forward);
   const sleeve=lerp(shoulder,elbow,.445),armDirection=unit(sub(wrist,elbow)),hand=sum(wrist,mul(armDirection,(gk?.151:.128)*scale));
   const sleeveIn=lerp(shoulder,sleeve,.11),sleeveOut=lerp(sleeve,elbow,.038);
   const pInk=gk?'#e4efe8':skin;
   const limb=(from,to,r1,r2,color)=>this.limb(from,to,r1*build,r2*build,color,this.low?6:8,.95,forward,-.025);
   limb(sleeveIn,sleeveOut,.133,.119,jersey);
   if(!this.low&&pixels>10&&!ref){
    const collar=lerp(sleeveIn,sleeveOut,.83);
    this.limb(collar,sleeveOut,.123*build,.12*build,alt,6,.95,forward,-.029);
   }
   limb(sleeve,lerp(elbow,wrist,.075),.105,.087,skin);
   limb(lerp(elbow,sleeve,.034),lerp(wrist,hand,.085),.094,.064,skin);
   limb(wrist,hand,gk?.088:.077,gk?.063:.053,pInk);
   if(signalsOfficially&&['yellow','red'].includes(p.signal)){
    const card=p.signal==='red'?'#ff3f3d':'#fff34f',P=sum(hand,mul(up,.095));
    this.poly([sum(P,v(-.09,0,0)),sum(P,v(.09,0,0)),sum(P,v(.09,.24,0)),sum(P,v(-.09,.24,0))],card,false,-.085);
   }
  }
  part(pelvis(.008,.66,0),pelvis(.022,.85,0),.093,.079,skin);
  const head=pelvis(.041,.918,0);
  this.headMesh(pelvis,skin,hc,hair);
  if(hair===2||hair===4){const x=pelvis(-.14,1.01,0),end=pelvis(-.204,.79,0);part(x,end,.060,.038,hc);}
  const faceDetail=ease(7.5,26,pixels)*ease(.4,3.8,front);
  if(faceDetail>.024){
   for(const k of [-1,1]){
    const f=pelvis(.173,.932,k*.049),e=pelvis(.174,.930,k*.085);
    this.stroke([f,e],'#242b32'+Math.round(faceDetail*175).toString(16).padStart(2,'0'),mix(.72,1.27,faceDetail),-.063);
   }
  }
  const shirtDetail=ease(10.2,22,pixels)*ease(.17,2,Math.abs(front));
  if(!ref&&Number.isFinite(Number(p.num))&&shirtDetail>.025)this.jerseyNo(pelvis,p.num,face,shirtDetail);
  if(!preview&&!ref&&m.active===p.id){
   const marker=this.project(sum(head,mul(up,.46)));if(marker)this.queue.push({text:'▼',pos:marker,depth:marker.z-.25,color:'#d8ff87',fs:12});
   const label=this.project(sum(head,mul(up,.82)));if(label)this.queue.push({text:String(p.num)+' '+(m.cfg.lang==='en'?p.profile?.nameEn||p.name:p.name).split(' ').at(-1).toUpperCase(),pos:label,depth:label.z-.2,color:'#ecffd7',fs:10});
  }
 }
 referee(m){
  if(!m.ref||m.drill)return;
  const r=m.ref,signal=m.t<(r.until??-1)?r.signal:null;
  this.player(m,{...r,signal,official:true,skin:3,profile:{height:184,hair:1,build:.94,boots:'#263331'},wiggle:1.9},false);
 }
 jerseyNo(local,num,side,alpha=1){
  const lut=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
  const chars=String(num),w=chars.length===1?.038:.033,h=.055;
  const point=(z,y)=>local(side*(.188-Math.abs(z)*.35),y,z);
  for(let i=0;i<chars.length;i++)for(let row=0;row<5;row++)for(let col=0;col<3;col++){
   if(lut[Number(chars[i])]?.[row*3+col]!=='1')continue;
   const z=(i*4+col-(chars.length*4-1)/2)*w*(side===1?1:-1),y=.586-row*h,zz=z+w*(side===1?1:-1);
   this.poly([point(z,y),point(zz,y),point(zz,y-h),point(z,y-h)],'#f5f8ee'+Math.round(235*alpha).toString(16).padStart(2,'0'),false,-.23);
  }
 }
 aimArrow(m){
  if(!m.drill||m.drill.shot||m.drill.wait||m.drill.series?.turn===1)return;
  const b=m.ball,targetX=m.field.x-.1,targetZ=m.drill.aim*(m.field.goal-.15),[dx,dz]=[targetX-b.x,targetZ-b.z];
  for(let i=0;i<12;i++){
   const j=i/13,k=j+.038;this.bar(v(b.x+dx*j,.06,b.z+dz*j),v(b.x+dx*k,.06,b.z+dz*k),.13,'#ecfff7',-999);
  }
  const theta=Math.atan2(dz,dx),px=Math.cos(theta),pz=Math.sin(theta);
  this.poly([v(targetX,.07,targetZ),v(targetX-px*.98-pz*.38,.07,targetZ-pz*.98+px*.38),v(targetX-px*.98+pz*.38,.07,targetZ-pz*.98-px*.38)],'#f7ffef',true);
 }
 label(o){let c=this.c;c.font='800 '+o.fs+'px monospace';c.textAlign='center';c.shadowColor='#080c11';c.shadowBlur=3;c.fillStyle=o.color;c.fillText(o.text,Math.round(o.pos.x),Math.round(o.pos.y));c.shadowBlur=0;}
 ball(m){
  const displayed=m.goalBall||m.ball,{x,y,z}=displayed;if(this.low)this.disk(x,z,.23,.036,'#0e291e77');else this.grassShadow(x,z,1/(1+Math.max(0,y-.26)*.55),.22,.35+y*.64);
  const a=this.project(v(x,y,z));if(a)this.queue.push({ball:true,pos:a,depth:a.z-.045,fs:Math.min(36,Math.max(2.4,this.f/a.z*.256)),spin:Number(displayed.spin)||0});
 }
 drawBall(o){
  const c=this.c,{x,y}=o.pos,r=o.fs,g=c.createRadialGradient(x-r*.40,y-r*.48,.18,x,y,r*1.14);
  g.addColorStop(0,'#ffffff');g.addColorStop(.42,'#edeedd');g.addColorStop(.76,'#bfc4b7');g.addColorStop(1,'#667d7b');
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=g;c.fill();
  if(r>2.65){
   c.save();c.clip();
   const phase=Number(o.spin)||0, pitch=.31;
   const patterns=[[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,1],[0,0,-1],[.577,.577,.577],[-.577,-.577,-.577]];
   for(let i=0;i<(this.low?5:patterns.length);i++){
    const [u,v,w]=patterns[i],co=Math.cos(phase),si=Math.sin(phase),a=u*co-w*si,b=u*si+w*co;
    const nx=a,ny=v*Math.cos(pitch)+b*Math.sin(pitch),nz=-v*Math.sin(pitch)+b*Math.cos(pitch);
    if(nz<.23)continue;
    const sx=x+r*nx*.93,sy=y+r*ny*.93,sp=r*(.14+.09*nz);
    c.beginPath();for(let j=0;j<5;j++){const h=phase*.18+i*.9+j*tau/5;c.lineTo(sx+Math.sin(h)*sp,sy+Math.cos(h)*sp);}c.closePath();
    c.fillStyle=i%3===0?'#344759':'#314542';c.fill();
   }
   c.restore();
  }
 }
 scenePlatform(r,accent){
  this.disk(0,0,r,-.024,'#202e3f');this.ring(0,0,r-.04,r-.04,0,tau,accent,.088);
  if(!this.low)this.ring(0,0,r-.29,r-.29,0,tau,accent+'70',.043);
 }
 galleryRoom(set,scene,t){
  const A=set.colors[2],edge=set.colors[0],wall=set.colors[1];
  this.rect(-80,-70,80,54,-.22,set.floor);
  this.rect(-15,-12.3,15,12.0,-.17,edge);
  const lit=scene==='squad'||scene==='clubLine'||scene==='objectives';
  for(let i=-4;i<=4;i+=this.low?2:1){
   const x=i*3.35;
   this.box(x,0,-13,.25,6.52,.47,edge);
   this.box(x,0,-12.72,.10,6.37,.066,A+'8a');
   if(i<4)this.box(x+1.6,.01,-13.23,3.21,6.62,.31,wall);
   this.bar(v(x,-.155,-13),v(x,-.155,12.5),lit?.036:.058,A+'37',-999);
  }
  for(const z of [-8,-3.3,1.3,6.7])this.bar(v(-13.5,-.156,z),v(13.5,-.156,z),.035,A+'3f',-999);
  if(!this.low){
   this.light(-5.3,-4.2,8.7,A+'37');
   this.light(6.7,-2.5,7.8,A+'30');
   this.light(0,2,8.0,A+'2e');
  }
  this.box(0,6.5,-13,28.2,.19,.56,edge);
  for(const x of [-10.2,-4.2,4.2,10.2])this.box(x,5.51,-9,2.77,.061,6.9,A+'c0');
  if(scene==='store'||scene==='collection'||scene==='exchange'){
   for(const k of [-1,1]){
    this.box(k*8.46,.01,-7.7,.32,5.32,.41,edge);
    this.box(k*8.46,5.16,-7.7,1.08,.14,.95,A);
   }
  }
 }
 kiosk(x,y,z,w,h,ang,c,ink='#ecf2e7'){
  const pos=(u,hgt,o)=>v(x+u*Math.cos(ang)-o*Math.sin(ang),y+hgt,z+u*Math.sin(ang)+o*Math.cos(ang));
  const plate=(x1,y1,x2,y2,offset,col)=>this.poly([pos(x1,y1,offset),pos(x2,y1,offset),pos(x2,y2,offset),pos(x1,y2,offset)],col,false,-.05);
  this.box(x,y,z,w,h,.14,c,ang);
  const d=.080,r=w*.5,sign=dot(sub(this.eye,v(x,y,z)),v(-Math.sin(ang),0,Math.cos(ang)))>0?1:-1;
  plate(-r+.032,.04,r-.032,h-.04,sign*d,shade(c,1.14));
  plate(-r*.76,h*.11,r*.76,h*.15,sign*.096,ink+'af');
  plate(-r*.72,h*.205,r*.30,h*.23,sign*.096,ink+'8c');
  for(const k of [-1,1])this.stroke([pos(k*r*.82,h*.33,sign*.098),pos(0,h*.53,sign*.098),pos(k*r*.83,h*.74,sign*.098)],ink+'cd',1.22,-.11);
  this.poly([pos(0,h*.81,sign*.1),pos(r*.42,h*.58,sign*.1),pos(0,h*.37,sign*.1),pos(-r*.42,h*.58,sign*.1)],ink+'6c',false,-.086);
 }
 trophy(x,y,z,c,t,size=1){
  this.box(x,y,z,1.21*size,.21*size,1.03*size,'#172330');this.box(x,y+.22*size,z,1.05*size,.13*size,.91*size,c);
  this.facets(x,y+.61*size,z,.190*size,.34*size,.194*size,c,t*.00016,this.low?6:10);
  this.facets(x,y+1.26*size,z,.63*size,.63*size,.49*size,c,t*.00022,this.low?6:10);
  for(const k of [-1,1]){
   const C=shade(c,.90);
   this.limb(v(x+k*.42*size,y+1.67*size,z),v(x+k*.77*size,y+1.52*size,z),.071*size,.071*size,C,5);
   this.limb(v(x+k*.77*size,y+1.52*size,z),v(x+k*.66*size,y+1.20*size,z),.071*size,.071*size,C,5);
   this.limb(v(x+k*.66*size,y+1.20*size,z),v(x+k*.44*size,y+1.14*size,z),.071*size,.071*size,C,5);
  }
 }
 lounge(m,t,A){
  const G='#dbb35f';
  this.scenePlatform(4.1,A);
  this.box(0,0,0,2.40,.47,1.97,'#403547');
  this.box(0,.46,0,2.20,.12,1.79,A);
  this.trophy(0,.58,0,G,t,1.42);
  for(const k of [-1,1]){
   const x=k*4.3,z=-3.43;
   this.box(x,0,z,2.75,.71,2.2,'#443a4d');
   this.trophy(x,.72,z,k>0?'#abacbc':'#b77f70',t,.83);
   this.box(x,0,z+2.55,2.90,.57,1.14,'#5a4653',k*.17);
   this.box(x,.57,z+2.31,2.87,.42,.45,'#755261',k*.17);
   if(!this.low){this.light(x,z+1,3.5,A+'35');
    for(let i=0;i<8;i++){const a=i*tau/8;const h=.9+i%3*.42;
     this.box(x+Math.cos(a)*.24,2.1+.71*Math.sin(t*.0017+i)*.14+h,z-.82,.052,.11,.056,'#f3d19c');
    }
   }
  }
  const drift=.18+Math.sin(t*.0014)*.06;
  this.kiosk(0,2.95+drift,-1.62,1.52,.99,.14,'#856d4b','#f2d794');
 }
 lockers(m,t,A){
  this.scenePlatform(m.n===7?6.28:5.35,A);
  const banks=Math.max(5,m.n);
  for(let i=0;i<banks;i++){
   const x=(i-(banks-1)/2)*2.12,z=-4.06-.30*Math.abs(i-(banks-1)/2);
   this.box(x,0,z,1.97,3.54,.21,'#344e56');
   this.box(x,.18,z+.20,1.91,.37,1.24,'#596766');
   this.box(x,2.97,z+.19,1.92,.17,.59,'#5a6e78');
   this.box(x,.55,z+.18,.088,2.39,.075,A+'a8');
   if(!this.low){
    this.box(x+.46,1.85,z+.64,.66,.92,.16,i===0?'#9b7952':m.home.home);
    this.box(x+.46,2.52,z+.65,1.12,.25,.18,i===0?'#9b7952':m.home.home);
    this.box(x-.50,.57,z+.63,.39,.45,.43,'#3b5f65');
   }
  }
  for(let i=0;i<m.n;i++){
   const p=m.players[i],mid=(m.n-1)/2,x=(i-mid)*1.94,z=Math.abs(i-mid)*-.41;
   const sway=Math.sin(t*.00144+i)*.09;
   this.player(m,{...p,x,z,dir:Math.PI*.52+(i-mid)*.11+sway,vx:0,vz:0},true);
  }
  this.bar(v(-7.3,-.13,3.31),v(7.3,-.13,3.31),.11,A+'b2',-999);
 }
 tactics(m,t,A){
  this.box(0,0,0,8.40,.35,5.46,'#3b5a56');this.box(0,.34,0,8.24,.15,5.3,A+'97');
  this.box(0,.49,0,8.08,.07,5.16,'#23706a');
  const w=3.82,z=2.40,y=.58,ink='#b7ffe0';
  const seg=(x0,z0,x1,z1)=>this.bar(v(x0,y,z0),v(x1,y,z1),.044,ink,false);
  seg(-w,-z,w,-z);seg(w,-z,w,z);seg(w,z,-w,z);seg(-w,z,-w,-z);seg(0,-z,0,z);
  for(const k of [-1,1]){
   seg(k*w,-1.00,k*2.86,-1.00);seg(k*2.86,-1.0,k*2.86,1.0);seg(k*2.86,1.0,k*w,1.0);
   this.box(k*w,.60,0,.29,.26,1.03,'#8eecd6');
  }
  const q=m.players.slice(0,m.n),period=t*.0018,b={x:Math.cos(period)*1.54,z:Math.sin(period)*1.24};
  for(let i=0;i<q.length;i++){
   const p=q[i],x=(p.homeX??p.x)/m.field.x*3.15,zp=(p.homeZ??p.z)/m.field.z*1.95;
   const z=zp+.08*Math.sin(period+i),h=.77+.09*Math.sin(period+i);
   this.facets(x,h,z,.18,.18,.18,i===0?'#efc378':A,0,this.low?5:8);
   this.limb(v(x,.57,z),v(x,h+.19,z),.015,.021,A+'ab',5);
   if(i>0&&i%2===0){
    const old=q[i-1],px=(old.homeX??old.x)/m.field.x*3.15,pz=(old.homeZ??old.z)/m.field.z*1.95,y=h+.052;
    this.stroke([v(x,y,z),v((x+px)*.5,y+.22,(z+pz)*.5),v(px,y,pz)],A+'b8',1.05,-.08);
   }
  }
  this.facets(b.x,.86,b.z,.120,.120,.120,'#f3fff0',0,6);
  this.kiosk(-4.3,.32,-3.6,2.47,1.47,.37,'#356661','#a6f6d5');
  this.kiosk(4.2,.34,-3.2,2.11,1.22,-.25,'#355d5d','#9be2d6');
 }
 storefront(t,A,archive=false){
  const cols=archive?['#79586f','#bb93c3','#7c688d','#6d5988','#c280ad']:['#57668a','#8e79cb','#527c9b'];
  const n=cols.length,period=t*.0017;
  this.scenePlatform(4.05,A);
  for(let i=0;i<n;i++){
   const shift=i-(n-1)/2,x=shift*(archive?1.53:2.73),z=-Math.abs(shift)*.66,h=.80+Math.max(0,1.1-Math.abs(shift))*.25;
   this.box(x,0,z,archive?1.19:1.57,h,1.34,'#303451');
   this.box(x,h-.16,z,archive?1.14:1.48,.15,1.41,cols[i]);
   this.kiosk(x,h+.22+.112*Math.sin(period+i*.84),z,archive?.90:1.24,archive?1.44:1.78,-shift*.13+.11*Math.sin(period*.35+i),cols[i],i===1?'#e7d8ff':'#e5e9f9');
   if(!this.low){this.light(x,z+.6,2.29,A+'37');this.stroke([v(x-.72,h+.128,z+.70),v(x+.72,h+.128,z+.70)],A+'ab',1.4,-.052);}
  }
  for(const sg of [-1,1]){
   const x=sg*6.06,z=-4.40;
   this.box(x,0,z,2.03,3.98,.33,'#464056');
   for(let j=0;j<3;j++){
    const y=.73+j*1.19;
    this.box(x,y,z+.17,1.91,.12,.43,A+'a2');
    if(!this.low)this.kiosk(x,y+.19,z+.22,1.36,.74,sg*.1,archive?'#99728b':'#555785');
   }
  }
 }
 board(t,A,exchange=false){
  this.scenePlatform(3.41,A);
  this.box(0,0,0,4.37,.47,2.30,'#304b5b');this.box(0,.46,0,4.19,.10,2.10,A);
  for(let i=0;i<3;i++){
   const x=(i-1)*1.33,h=.76+Math.sin(t*.00245-i*.70)*.14,c=i===1?'#517c9d':'#3b536d';
   if(exchange)this.kiosk(x,h,-.14,i===1?1.38:1.08,i===1?1.91:1.44,i*.16-.14,c,A);
   else{
    const j=i*.31+.31;this.box(x,h,0,1.01,2.51,.18,c,.15);
    for(let a=0;a<4;a++){
     const y=h+.25+a*.59;
     this.box(x,y,.10,.55,.12,.086,a*j<.82?A+'d2':'#7b939f');
     if(!this.low)this.box(x-.17,y+.22,.10,.22,.076,.085,A+'9e');
    }
   }
  }
  this.ring(0,0,2.19,1.03,0,tau,A+'7a',.074);
 }
 interiorShow(m,scene,t,set){
  const a=set.colors[2];
  this.galleryRoom(set,scene,t);
  if(scene==='squad')this.lockers(m,t,a);
  else if(scene==='club')this.lounge(m,t,a);
  else if(scene==='clubLine')this.tactics(m,t,a);
  else if(scene==='store'||scene==='collection')this.storefront(t,a,scene==='collection');
  else if(scene==='exchange'||scene==='objectives')this.board(t,a,scene==='exchange');
  else if(scene==='kit'){
   this.scenePlatform(2.17,a);
   for(const x of [-2.7,2.7]){this.box(x,.1,-1.74,1.24,.76,.9,'#473a5a');this.box(x,.82,-1.77,1.25,.12,.94,a);}
   const p=m.players[m.n-1];
   this.player(m,{...p,x:0,z:0,dir:t*.00067,vx:0,vz:0},true);
  }
  this.flush();
 }
 showroom(m,scene,t){
  const set=inter[scene];if(set){this.interiorShow(m,scene,t,set);return;}
  const st=m.arena, tone=st.trim;
  this.rect(-80,-70,80,54,-.22,'#111a22');
  for(let i=-16;i<=16;i+=2){
   const col=(i%8===0)?'#455962':'#27343b';
   this.bar(v(i,-.18,-37),v(i,-.18,26),.035,col,-999);
   this.bar(v(-34,-.18,i),v(34,-.18,i),.035,col,-999);
  }
  for(const x of [-14,-7,7,14]){
   this.box(x,-.1,-13,.33,9.3,.51,'#202a3a');this.box(x,0,-12.66,.08,9.1,.035,tone);
   this.light(x,-8,7,st.accent+'44');
  }
  this.light(0,0,10,st.accent+'52');this.disk(0,0,scene==='squad'?5.4:2.55,-.03,'#263637');
  this.ring(0,0,scene==='squad'?5.32:2.51,scene==='squad'?5.32:2.51,0,tau,tone,.10);
  if(scene==='modes'){
   const x=Math.sin(t*.0016)*2.7,z=Math.cos(t*.0012)*1.25,b={x,y:.38+Math.abs(Math.sin(t*.005))*.46,z,vx:3,vz:3};
   for(let i=0;i<3;i++){const p=m.players[i+1],a=t*.0004+i*tau/3;this.player(m,{...p,x:Math.cos(a)*2.4,z:Math.sin(a)*2.1,dir:a+Math.PI*.52,vx:1.9,vz:1.3},true);}
   this.ball({...m,ball:b});
  }else{
   if(scene==='training')for(let i=0;i<7;i++){const a=i*tau/7;this.facets(2.1*Math.cos(a),.33,2.1*Math.sin(a),.28,.35,.28,'#efaa5a',a,5);}
   this.box(0,0,0,1.52,.62,1.52,'#30424d',t*.00018);
   this.facets(0,1.46+Math.sin(t*.0016)*.18,0,.56,.56,.56,'#ecf3db',t*.0011,10);
   for(let i=0;i<7;i++){const a=t*.0005+i*tau/7;this.box(1.62*Math.cos(a),.62+(i%3)*.35,1.62*Math.sin(a),.42,.19,.3,tone,a);}
  }
  this.flush();
 }
 render(m,preview,t,scene='play'){
  if(!this.c)return;this.setup(m,preview,t,scene);
  if(preview&&scene!=='play'&&scene!=='arenas'){this.showroom(m,scene,t);return;}
  this.field(m);this.aimArrow(m);this.distant=true;this.backdrop(m);this.distant=false;this.flush();this.goals(m);for(const p of m.players)this.player(m,p,preview);if(!preview)this.referee(m);this.ball(m);this.flush();
 }
}
Draw3D.keeperPose=keeperPose;
global.Liga3D=Draw3D;
})(window);
