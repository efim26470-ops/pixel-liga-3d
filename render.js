'use strict';
(function(global){
const P=global.LIGA.pitch, tau=Math.PI*2;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const unit=a=>{let l=Math.hypot(a.x,a.y,a.z)||1;return{x:a.x/l,y:a.y/l,z:a.z/l};};
const v=(x,y,z)=>({x,y,z});
const colCache=new Map();
function shade(c,k){
 const key=c+':'+k;if(colCache.has(key))return colCache.get(key);
 if(c.length!==7||c[0]!=='#')return c;
 const a=[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k)));
 const out='rgb('+a.join(',')+')';colCache.set(key,out);return out;
}
const rng=i=>((Math.sin(i*42.138+7.13)*12751)%1+1)%1;
class Draw3D{
 constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.cam={x:0,z:0};}
 setup(m,preview,t){
  const c=this.c,W=this.canvas.width,H=this.canvas.height;
  this.W=W;this.H=H;this.f=H*.93;
  const targetX=preview?Math.sin(t*.00014)*6:m.ball.x*.47+m.players[m.active].x*.24,targetZ=preview?0:m.ball.z*.21;
  this.cam.x+=(targetX-this.cam.x)*.075;this.cam.z+=(targetZ-this.cam.z)*.07;
  const narrow=W/H<1.38;
  const view=m.cfg.camera||'tv';
  const base=narrow?1.13:1;
  this.eye=v(this.cam.x-9,(view==='high'?52:35)*base,this.cam.z+(view==='high'?52:44)*base);
  const target=v(this.cam.x+3,0,this.cam.z-2),f=unit(sub(target,this.eye)),r=unit(cross(f,v(0,1,0))),u=cross(r,f);
  this.r=r;this.u=u;this.fw=f;this.queue=[];
  const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,m.arena.sky[0]);bg.addColorStop(.70,m.arena.sky[1]);bg.addColorStop(1,'#192526');c.fillStyle=bg;c.fillRect(0,0,W,H);
  if(m.arena.style==='neon'||m.arena.style==='city'){
   c.fillStyle=m.arena.style==='city'?'#ffcd9b':'#f1deff';const sx=W*.77,sy=H*.18,S=m.arena.style==='city'?H*.10:H*.045;
   c.beginPath();c.arc(sx,sy,S,0,tau);c.fill();
   for(let i=0;i<80;i++){c.globalAlpha=.16+rng(i+14)*.45;c.fillRect(Math.floor(rng(i+50)*W),Math.floor(rng(i+200)*H*.42),i%13===0?2:1,1);}c.globalAlpha=1;
  }
 }
 camera(p){const a=sub(p,this.eye);return{x:dot(a,this.r),y:dot(a,this.u),z:dot(a,this.fw)};}
 project(p){const a=this.camera(p);return a.z>.4?this.pix(a):null;}
 pix(p){return{x:this.W*.50+p.x*this.f/p.z,y:this.H*.49-p.y*this.f/p.z,z:p.z};}
 poly(points,color,immediate=false,depthOffset=0,stroke=null){
  let a=points.map(p=>this.camera(p)),b=[];
  for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length],pin=p.z>=.45,qin=q.z>=.45;
   if(pin)b.push(p);if(pin!==qin){const t=(.45-p.z)/(q.z-p.z);b.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:.45});}
  }
  if(b.length<3)return;let pp=b.map(p=>this.pix(p));
  if(pp.every(p=>p.x<-.5)||pp.every(p=>p.x>this.W+.5)||pp.every(p=>p.y<-.5)||pp.every(p=>p.y>this.H+.5))return;
  const item={p:pp,color,stroke,depth:b.reduce((s,p)=>s+p.z,0)/b.length+depthOffset};if(immediate)this.drawPoly(item);else this.queue.push(item);
 }
 drawPoly(item){const c=this.c;let [a,...b]=item.p;c.beginPath();c.moveTo(a.x,a.y);for(const q of b)c.lineTo(q.x,q.y);c.closePath();c.fillStyle=item.color;c.fill();if(item.stroke){c.strokeStyle=item.stroke;c.lineWidth=.6;c.stroke();}}
 flush(){this.queue.sort((a,b)=>b.depth-a.depth);this.queue.forEach(i=>i.text?this.label(i):this.drawPoly(i));this.queue=[];}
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
 ring(cx,cz,rx,rz,a,b,col,w=.22){
  const count=Math.ceil(Math.abs(b-a)*10);for(let i=0;i<count;i++){const j=a+(b-a)*i/count,k=a+(b-a)*(i+1)/count;
   this.bar(v(cx+Math.cos(j)*rx,.035,cz+Math.sin(j)*rz),v(cx+Math.cos(k)*rx,.035,cz+Math.sin(k)*rz),w,col,-999);
  }
 }
 field(m){
  const x=P.x,z=P.z,cl='#deefdb';this.rect(-89,-64,89,54,-.27,'#27353a');
  this.rect(-49,-31,49,32,-.09,shade(m.arena.turf[1],.72));
  for(let i=0;i<12;i++)this.rect(-x+i*x/6,-z,-x+(i+1)*x/6,z,.003,m.arena.turf[i%2]);
  const border=(x1,z1,x2,z2,w=.2)=>this.bar(v(x1,.04,z1),v(x2,.04,z2),w,cl,-999);
  border(-x,-z,x,-z);border(x,-z,x,z);border(x,z,-x,z);border(-x,z,-x,-z);border(0,-z,0,z);
  this.ring(0,0,6.1,6.1,0,tau,cl);this.disk(0,0,.24,.055,cl);
  for(const s of [-1,1]){
   border(s*x,-11.8,s*(x-9),-11.8);border(s*(x-9),-11.8,s*(x-9),11.8);border(s*(x-9),11.8,s*x,11.8);
   border(s*x,-6.8,s*(x-3.1),-6.8);border(s*(x-3.1),-6.8,s*(x-3.1),6.8);border(s*(x-3.1),6.8,s*x,6.8);
   this.disk(s*(x-6.5),0,.19,.055,cl);
   for(const k of [-1,1])this.ring(s*x,k*z,1.35,1.35,s>0?(k>0?Math.PI:Math.PI*.5):(k>0?Math.PI*1.5:0),s>0?(k>0?Math.PI*1.5:Math.PI):(k>0?tau:Math.PI*.5),cl,.16);
  }
 }
 goals(m){
  for(const d of [-1,1]){
   const x=d*P.x,back=x+d*3.1,g=P.goal,y=P.bar;
   for(const s of [-1,1]){
    this.box(x,0,s*g,.24,y,.24,'#edf4f2');
    this.box(back,0,s*g,.11,y-.55,.11,'#9babb0');
    this.box((x+back)/2,y-.10,s*g,3.15,.10,.10,'#c3d6d3');
   }
   this.box(x,y-.07,0,.24,.21,2*g+.18,'#edf4f2');
   this.box(back,y-.56,0,.12,.12,2*g,'#9babb0');
   const c=m.arena.style==='neon'?'#8278a6':'#8ca9a6';
   for(let k=0;k<=14;k++)this.box(back,0,-g+k*g/7,.036,y-.55,.038,c);
   for(let k=0;k<5;k++)this.box(back,k*.52,0,.035,.038,2*g,c);
   for(let k=1;k<5;k++){const kx=x+(back-x)*k/5;for(const s of [-1,1])this.box(kx,0,s*g,.039,y-.11*k,.039,c);}
  }
  for(const x of [-39,39])for(const z of [-24,24]){
   this.box(x,0,z,.075,1.67,.075,'#e1e9e9');this.box(x+.32,1.10,z,.61,.48,.06,m.arena.trim);
  }
 }
 backdrop(m){
  const st=m.arena, a=st.trim;
  // Far-side architecture lives in world space, not in the HUD.
  if(st.style==='city'){
   for(let i=0;i<23;i++){
    const x=-95+i*8.6,h=9+rng(i+50)*23,z=-68-rng(i+19)*12;
    this.box(x,-2,z,5+rng(i+1)*4,h,4+rng(i+2)*4,i%3===0?'#52395c':'#334061');
    for(let j=0;j<4;j++)if(h>9+j*3){for(let k=-1;k<=1;k++)if(rng(i*9+j*3+k)>.47)this.box(x+k*1.33,4+j*3.25,z+2.6, .48,.54,.07,'#eeb597');}
   }
  }else if(st.style==='port'){
   for(let i=0;i<10;i++){let x=-55+i*12;for(let j=0;j<1+Math.floor(rng(i+90)*3);j++)this.box(x+j*.4,-.23+j*2.7,-48-i%2*4,9,2.4,4,['#435e7e','#46757c','#925a63','#89a3aa'][ (i+j)%4]);}
   const x=52;this.box(x,0,-65,3,23,3,'#d7e5df');this.box(x,21,-65,3.9,1.1,4,'#18445d');this.box(x,22.2,-65,2.9,2.1,3,'#f1d185');this.box(x,24.5,-65,4.35,.8,4.35,'#994650');
   for(const sx of [-50,18]){this.box(sx,0,-57,1.2,21,1.3,'#494c68');this.box(sx+7,20,-57,16,1,1.3,'#577182');this.box(sx+11,8,-57,.18,12,.18,'#395e78');}
  }else{
   for(let i=0;i<10;i++){
    const x=-51+i*11.4;this.box(x,0,-48,1.1,23,1.3,'#47476e');
    this.box(x,18,-34,1.0,1.0,29,'#49416e');
    for(let j=0;j<5;j++)this.box(x,17.75,-46+j*5.2,.23,.22,4.45,j%2?'#7b9cff':'#d99cff');
   }
   this.box(0,21,-38,105,1.7,1.4,'#3b3e64');this.box(0,21.15,-37.15,105,.21,.21,'#b482fd');
  }
  this.box(0,-.4,-35.0,94,5.8,12,st.seats);
  for(let row=0;row<5;row++){
   const z=-28.3-row*2.05,y=.72+row*1.13;
   this.box(0,.15,z,91, y,1.85,row%2?shade(st.seats,.78):st.seats);
   for(let i=0;i<69;i++){
    if(i%17<2||rng(i+row*80)<.17)continue;
    const c=['#97bac5','#e3c2a6','#a2d0b9','#d18fa6',a,'#4e6892'][Math.floor(rng(i*4+row*11)*6)];
    let x=-43+i*1.26;this.box(x,y-.06,z,.48,.64+rng(i+row)*.42,.51,c);
   }
  }
  this.box(0,0,-26.4,96,.82,.39,'#142d37');
  for(let i=0;i<12;i++){const x=-44+i*8;this.box(x,.811,-26.16,6.5,.096,.065,i%2?a:'#61e2bf');}
  for(const x of [-47,47]){
   this.box(x,-.1,-40,1.1,14.2,1.08,'#52696f');this.box(x,13.3,-39.4,5.4,1.4,1.0,'#2c4550');
   for(let i=-2;i<=2;i++)this.box(x+i*.9,13.7,-38.7,.67,.67,.09,'#f2edc0');
  }
 }
 player(m,p,preview){
  const isMine=p.side===0,gk=p.gk,jersey=gk?(isMine?'#edb554':'#6aaaf1'):(isMine?m.home.home:m.awayColor), alt=gk?'#fdf2d1':isMine?(m.home.alt||shade(jersey,1.38)):shade(jersey,1.40);
  const skins=['#dfad85','#8e563d','#f3c8a9','#a76952','#c79369'],skin=skins[p.skin],head=p.y||0;
  let a=p.dir,r0=Math.cos(a),r1=Math.sin(a);
  const foot=(x,z)=>[p.x+r0*x-r1*z,p.z+r1*x+r0*z];
  const running=Math.min(1,Math.hypot(p.vx,p.vz)/6),bounce=Math.sin(m.t*16+p.wiggle)*.17*running;
  const step=Math.sin(m.t*16+p.wiggle)*.27*running, lean=Math.min(.11,running*.08);this.disk(p.x,p.z,.67,.048,'#1c483c');
  if(!preview&&m.active===p.id){this.ring(p.x,p.z,1.05,1.05,0,tau,'#ecffbf',.17);}
  for(const k of [-1,1]){
   const [x,z]=foot(k*step,.23*k);this.box(x,.09+Math.max(0,k*bounce),z,.34,.69,.32,'#172a43',a);
   this.box(x+r0*.12,.07+Math.max(0,k*bounce),z+r1*.12,.47,.19,.33,'#f6efe0',a);
   const [ax,az]=foot(-k*step*.63,.58*k);this.box(ax,.87+head,az,.28,.66,.28,skin,a);
   this.box(ax,1.45+head,az,.36,.33,.32,jersey,a);
  }
  this.box(p.x,.69+head,p.z,.73,.30,.87,'#162b40',a);
  this.box(p.x+r0*lean,1.02+head,p.z+r1*lean,.72,.76,1.0,jersey,a);
  const pat=isMine?m.home.pattern:'stripe';
  if(pat!=='plain'){
   if(pat==='hoops'){const [jx,jz]=foot(.20,0);this.box(jx,1.29+head,jz,.45,.135,1.016,alt,a);}
   else{const [jx,jz]=foot(.18,pat==='split'?.25:-.23);this.box(jx,1.03+head,jz,.46,.74,pat==='split'?.49:.18,alt,a);}
  }
  this.box(p.x+r0*.066,1.74+head,p.z+r1*.066,.65,.59,.63,skin,a);
  this.box(p.x+r0*.013,2.20+head,p.z+r1*.013,.72,.22,.69,['#242332','#251c24','#482e34','#211e2c','#422533'][p.skin],a);
  if(!preview&&m.active===p.id){
   const marker=this.project(v(p.x,2.93,p.z));if(marker)this.queue.push({text:'▼',pos:marker,depth:marker.z-.25,color:'#d8ff87',fs:12});
   const label=this.project(v(p.x,3.66,p.z));if(label)this.queue.push({text:String(p.num)+' '+p.name.split(' ').at(-1).toUpperCase(),pos:label,depth:label.z-.2,color:'#ecffd7',fs:9});
  }
 }
 label(o){let c=this.c;c.font='800 '+o.fs+'px monospace';c.textAlign='center';c.shadowColor='#080c11';c.shadowBlur=3;c.fillStyle=o.color;c.fillText(o.text,Math.round(o.pos.x),Math.round(o.pos.y));c.shadowBlur=0;}
 ball(m){
  const {x,y,z}=m.ball;this.disk(x,z,.29,.05,'#1f463e');
  const a=this.project(v(x,y,z));if(a){this.queue.push({text:'●',pos:{x:a.x,y:a.y+Math.max(2,Math.min(6,160/a.z))/3},depth:a.z-.045,color:'#fbf6db',fs:Math.max(6,Math.min(15,370/a.z))});}
 }
 render(m,preview,t){if(!this.c)return;this.setup(m,preview,t);this.field(m);this.backdrop(m);this.flush();this.goals(m);for(const p of m.players)this.player(m,p,preview);this.ball(m);this.flush();}
}
global.Liga3D=Draw3D;
})(window);
