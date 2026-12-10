'use strict';
(function(global){
const Art=global.LigaArenaArt, tau=Math.PI*2;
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
 setup(m,preview,t,scene='play'){
  const c=this.c,W=this.canvas.width,H=this.canvas.height,aspect=W/H;
  this.W=W;this.H=H;this.f=Math.min(H*1.1,W*.89);this.cx=W*.50;this.cy=H*.49;this.scene=scene;this.menu=preview;
  let eye,target;
  if(preview){
   const sw=Math.sin(t*.00022),cw=Math.cos(t*.00022),wide=aspect>1.17;
   this.cx=W*(wide?.747:.56);this.cy=H*(wide?.57:.34);this.f=Math.min(H*1.0,W*1.2);
   if(scene==='play'||scene==='arenas'){
    const a=sw*.34-.48,dist=m.n===3?29:scene==='arenas'?46:39;
    eye=v(Math.sin(a)*dist,(m.n===3?11.2:14.2)+cw*1.35,Math.cos(a)*dist);target=v(0,1.3,-1);
   }else{
    const a=sw*.34+.39,dist=scene==='squad'?Math.max(13,m.n*2.7):scene==='kit'?7.0:scene==='modes'?10.8:7.8;
    this.f=Math.min(H*(wide?1.31:.87),W*(wide?1.0:1.04));
    eye=v(Math.sin(a)*dist,scene==='squad'?4.2:3.05,Math.cos(a)*dist);target=v(0,scene==='squad'?1.42:1.55,0);
   }
  }else{
   const active=m.players[m.active],tx=m.ball.x*.69+active.x*.23,tz=m.ball.z*.27;
   this.cam.x+=(tx-this.cam.x)*.114;this.cam.z+=(tz-this.cam.z)*.098;
   const high=m.cfg.camera==='high',base=aspect<1.10?1.19:1;
   const off=high?53:38,ht=high?51:29;
   eye=v(this.cam.x-2,ht*base,this.cam.z+off*base);target=v(this.cam.x+1,0,this.cam.z-4);
   this.f=Math.min(H*(high?1.01:.985),W*.83);this.cy=H*.47;
   if(m.n===3){eye=v(this.cam.x-1,(high?36:20)*base,this.cam.z+(high?32:25)*base);target=v(m.ball.x*.53,0,this.cam.z-2);}
   if(m.drill){const p=m.players[m.active],b=m.ball;eye=v(p.x-8.5,high?13:7.6,p.z+11);target=v((p.x+m.field.x)*.5,1.1,m.drill.aim*2);this.cy=H*.53;this.f=Math.min(H*1.0,W*.9);}

  }
  this.eye=eye;
  const f=unit(sub(target,this.eye)),r=unit(cross(f,v(0,1,0))),u=cross(r,f);
  this.r=r;this.u=u;this.fw=f;this.queue=[];
  const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,m.arena.sky[0]);bg.addColorStop(.78,m.arena.sky[1]);bg.addColorStop(1,'#16262a');c.fillStyle=bg;c.fillRect(0,0,W,H);
  if(m.arena.style==='neon'||m.arena.style==='city'){
   c.fillStyle=m.arena.style==='city'?'#ffcd9b':'#f1deff';const sx=W*.83,sy=H*.21,S=m.arena.style==='city'?H*.10:H*.045;
   c.beginPath();c.arc(sx,sy,S,0,tau);c.fill();
   for(let i=0;i<80;i++){c.globalAlpha=.16+rng(i+14)*.45;c.fillRect(Math.floor(rng(i+50)*W),Math.floor(rng(i+200)*H*.42),i%13===0?2:1,1);}c.globalAlpha=1;
  }
 }
 camera(p){const a=sub(p,this.eye);return{x:dot(a,this.r),y:dot(a,this.u),z:dot(a,this.fw)};}
 project(p){const a=this.camera(p);return a.z>.4?this.pix(a):null;}
 pix(p){return{x:this.cx+p.x*this.f/p.z,y:this.cy-p.y*this.f/p.z,z:p.z};}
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
 flush(){this.queue.sort((a,b)=>b.depth-a.depth);this.queue.forEach(i=>i.ball?this.drawBall(i):i.text?this.label(i):this.drawPoly(i));this.queue=[];}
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
 field(m){
  const P=m.field,x=P.x,z=P.z,cl=m.n===3?'#dce9e9':'#deefdb';this.rect(-89,-64,89,54,-.27,'#27353a');
  this.rect(-x-10,-z-7,x+10,z+8,-.09,shade(m.arena.turf[1],.72));
  for(let i=0;i<12;i++)this.rect(-x+i*x/6,-z,-x+(i+1)*x/6,z,.003,m.arena.turf[i%2]);
  for(let i=0;i<160;i++){
   const a=this.project(v((rng(i+1084)-.5)*x*1.98,.012,(rng(i+983)-.5)*z*1.98));
   if(a){this.c.fillStyle=i%2?'#b4eeca29':'#081e2128';this.c.fillRect(a.x,a.y,Math.max(1,this.f/a.z*.09),1);}
  }
  this.light(0,0,47,'#bdffd52e');
  if(m.arena.style==='neon'){this.light(-27,-11,32,'#735dfe5a');this.light(29,-9,30,'#51aaff55');}
  const border=(x1,z1,x2,z2,w=.2)=>this.bar(v(x1,.04,z1),v(x2,.04,z2),w,cl,-999);
  border(-x,-z,x,-z);border(x,-z,x,z);border(x,z,-x,z);border(-x,z,-x,-z);border(0,-z,0,z);
  this.ring(0,0,x*.155,x*.155,0,tau,cl);this.disk(0,0,.24,.055,cl);
  for(const s of [-1,1]){
   const w=Math.min(z*.49,13),d=x*.23, sw=Math.min(z*.284,8),sd=x*.079;
   border(s*x,-w,s*(x-d),-w);border(s*(x-d),-w,s*(x-d),w);border(s*(x-d),w,s*x,w);
   border(s*x,-sw,s*(x-sd),-sw);border(s*(x-sd),-sw,s*(x-sd),sw);border(s*(x-sd),sw,s*x,sw);
   this.disk(s*(x-x*.167),0,.19,.055,cl);
   for(const k of [-1,1])this.ring(s*x,k*z,1.35,1.35,s>0?(k>0?Math.PI:Math.PI*.5):(k>0?Math.PI*1.5:0),s>0?(k>0?Math.PI*1.5:Math.PI):(k>0?tau:Math.PI*.5),cl,.16);
  }
 }
 goals(m){
  const P=m.field;for(const d of [-1,1]){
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
  if(m.n!==3)for(const x of [-P.x,P.x])for(const z of [-P.z,P.z]){
   this.box(x,0,z,.075,1.67,.075,'#e1e9e9');this.box(x+.32,1.10,z,.61,.48,.06,m.arena.trim);
  }
 }
 backdrop(m){
  const st=m.arena, a=st.trim;
  if(st.street){Art.street(this,m);return;}
  if(m.n===7){Art.stands(this,m);return;}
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
  this.box(0,-.4,-35.0,94,1.08,12,st.seats);
  for(let row=0;row<5;row++){
   const z=-28.3-row*2.05,y=.72+row*1.13;
   this.box(0,.15,z,91, y,1.85,row%2?shade(st.seats,.78):st.seats);
   for(let i=0;i<69;i++){
    if(i%17<2||rng(i+row*80)<.17)continue;
    const c=['#97bac5','#e3c2a6','#a2d0b9','#d18fa6',a,'#4e6892'][Math.floor(rng(i*4+row*11)*6)];
    let x=-43+i*1.26;this.box(x,y-.06,z,.48,.64+rng(i+row)*.42,.51,c);
   }
  }
  Art.stands(this,m);
  this.box(0,5.55,-35.3,96,.13,1.05,shade(st.trim,.76));
  for(const k of [-1,1]){
   const x=k*44.6;
   this.box(x,-.22,-9,5.8,1.6,39,shade(st.seats,.84));this.box(x+k*2,-.18,-9,4.2,3.8,37,st.seats);
   this.box(k*41.7,.32,-8,.19,.12,37,st.trim);
   for(let i=0;i<28;i++)if(i%7!==0)this.box(x+k*1.05,1.38,-26+i*1.31,.49,.63,.54,i%3===0?st.accent:'#8d9ba4');
  }
  this.box(0,0,-26.4,96,.82,.39,'#142d37');
  for(let i=0;i<12;i++){const x=-44+i*8;this.box(x,.811,-26.16,6.5,.096,.065,i%2?a:'#61e2bf');}
  for(const x of [-47,47]){
   this.box(x,-.1,-40,1.1,14.2,1.08,'#52696f');this.box(x,13.3,-39.4,5.4,1.4,1.0,'#2c4550');
   for(let i=-2;i<=2;i++)this.box(x+i*.9,13.7,-38.7,.67,.67,.09,'#f2edc0');
  }
 }
 player(m,p,preview){
  if(p.hidden)return;
  const isMine=p.side===0,gk=p.gk,jersey=gk?(isMine?'#edb554':'#6aaaf1'):(isMine?m.home.home:m.awayColor), alt=gk?'#fdf2d1':isMine?(m.home.alt||shade(jersey,1.38)):shade(jersey,1.40);
  const a=p.dir,r0=Math.cos(a),r1=Math.sin(a),q=p.profile||{};
  const scale=(q.height||180)/180,build=q.build||1,dive=Math.max(0,1-(m.t-(p.dive??-4))/.37),head=(p.y||0)+Math.sin(dive*Math.PI)*.23;
  const B=(x,y,z,w,h,d,c)=>this.box(x,y*scale,z,w*build,h*scale,d*build,c,a);
  const F=(x,y,z,w,h,d,c)=>this.facets(x,y*scale,z,w*build,h*scale,d*build,c,a,8);
  const skins=['#dfad85','#8e563d','#f3c8a9','#a76952','#c79369'],skin=skins[p.skin%skins.length], hair=q.hair??p.skin;
  const foot=(x,z)=>[p.x+r0*x-r1*z,p.z+r1*x+r0*z];
  const running=Math.min(1,Math.hypot(p.vx,p.vz)/6),cycle=m.t*(12+(q.pace||75)*.055)+p.wiggle,bounce=Math.sin(cycle)*.20*running;
  const kick=Math.max(0,1-(m.t-(p.kick??-3))/.31), swing=Math.sin(kick*Math.PI)*.52;
  const step=Math.sin(cycle)*.31*running, lean=Math.min(.13,running*.08);this.light(p.x,p.z,.92,'#051611bb');
  if(!preview&&m.active===p.id){this.ring(p.x,p.z,1.05,1.05,0,tau,'#ecffbf',.17);}
  for(const k of [-1,1]){
   const kickLeg=(q.foot==='L'?-1:1)===k?swing:0;
   const [x,z]=foot(k*step+kickLeg,.23*k*build),lift=Math.max(0,k*bounce)+kickLeg*.51;
   B(x,.09+lift,z,.30,.40,.29,alt);
   B(x,.45+lift,z,.34,.30,.32,skin);
   B(x+r0*.12,.07+lift,z+r1*.12,.47,.19,.33,q.boots||'#f6efe0');
   const [ax,az]=foot(-k*step*.75,.54*k*build);B(ax,.87+head,az,.28,.66,.28,skin);
   B(ax,1.45+head,az,.36,.33,.32,jersey);
  }
  B(p.x,.69+head,p.z,.73,.30,.87,'#162b40');
  B(p.x+r0*lean,1.02+head,p.z+r1*lean,.72,.76,1,jersey);
  const pat=isMine?m.home.pattern:'stripe';
  if(!Art.kit(this,{...p,visualScale:scale,visualBuild:build},jersey,alt,pat)){
   if(pat==='hoops'){const [jx,jz]=foot(.20,0);B(jx,1.29+head,jz,.45,.135,1.016,alt);}
   if(pat==='stripe'||pat==='split'){
    const [jx,jz]=foot(.18,(pat==='split'?.25:-.23)*build);B(jx,1.03+head,jz,.46,.74,pat==='split'?.49:.18,alt);
   }
  }
  B(p.x,1.69+head,p.z,.34,.22,.32,skin);
  F(p.x+r0*.044,2.03+head,p.z+r1*.044,.305,.315,.295,skin);
  const hc=['#242332','#251c24','#482e34','#211e2c','#422533','#885b40'][hair%6];
  F(p.x-r0*.045,2.23+head+(hair%3)*.035,p.z-r1*.045,.307+hair%2*.02,.116+hair%3*.045,.311,hc);
  if(hair===2||hair===4){const [x,z]=foot(-.258,.02);B(x,2.06+head,z,.12,.48,.41,hc);}
  const cameraFace=(this.eye.x-p.x)*r0+(this.eye.z-p.z)*r1;
  if(cameraFace>.35){
   for(const k of [-1,1]){const [x,z]=foot(.329,.111*k*build);B(x,2.078+head,z,.023,.032,.066,'#242b32');}
  }
  if((preview&&this.scene!=='play'&&this.scene!=='arenas')||m.drill||Math.hypot(p.x-this.eye.x,p.z-this.eye.z)<33)this.jerseyNo(p,a,scale,build,lean,head);
  if(!preview&&m.active===p.id){
   const marker=this.project(v(p.x,2.93*scale,p.z));if(marker)this.queue.push({text:'▼',pos:marker,depth:marker.z-.25,color:'#d8ff87',fs:12});
   const label=this.project(v(p.x,3.54*scale,p.z));if(label)this.queue.push({text:String(p.num)+' '+(m.cfg.lang==='en'?p.profile?.nameEn||p.name:p.name).split(' ').at(-1).toUpperCase(),pos:label,depth:label.z-.2,color:'#ecffd7',fs:10});
  }
 }
 jerseyNo(p,a,scale,build,lean,head=0){
  const co=Math.cos(a),si=Math.sin(a),face=(this.eye.x-p.x)*co+(this.eye.z-p.z)*si;
  if(Math.abs(face)<.18)return;
  const side=Math.sign(face),d=side*(.425*build)+lean;
  const lut=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
  const chars=String(p.num),w=.070*build, h=.068*scale;
  const point=(q,y)=>v(p.x+d*co-q*si,y,p.z+d*si+q*co);
  for(let i=0;i<chars.length;i++)for(let row=0;row<5;row++)for(let col=0;col<3;col++){
   if(lut[Number(chars[i])]?.[row*3+col]!=='1')continue;
   const x=(i*4+col-(chars.length*4-1)/2)*w*(side===1?1:-1),y=(1.575+head)*scale-row*h,xx=x+w*(side===1?1:-1);
   this.poly([point(x,y),point(xx,y),point(xx,y-h),point(x,y-h)],'#f5f8ee',false,-.08);
  }
 }
 aimArrow(m){
  if(!m.drill||m.drill.shot||m.drill.wait)return;
  const b=m.ball,targetX=m.field.x-.1,targetZ=m.drill.aim*(m.field.goal-.15),[dx,dz]=[targetX-b.x,targetZ-b.z];
  for(let i=0;i<12;i++){
   const j=i/13,k=j+.038;this.bar(v(b.x+dx*j,.06,b.z+dz*j),v(b.x+dx*k,.06,b.z+dz*k),.13,'#ecfff7',-999);
  }
  const theta=Math.atan2(dz,dx),px=Math.cos(theta),pz=Math.sin(theta);
  this.poly([v(targetX,.07,targetZ),v(targetX-px*.98-pz*.38,.07,targetZ-pz*.98+px*.38),v(targetX-px*.98+pz*.38,.07,targetZ-pz*.98-px*.38)],'#f7ffef',true);
 }
 label(o){let c=this.c;c.font='800 '+o.fs+'px monospace';c.textAlign='center';c.shadowColor='#080c11';c.shadowBlur=3;c.fillStyle=o.color;c.fillText(o.text,Math.round(o.pos.x),Math.round(o.pos.y));c.shadowBlur=0;}
 ball(m){
  const {x,y,z}=m.ball;this.light(x,z,.35+Math.max(0,y-.23)*.08,'#081818aa');
  const a=this.project(v(x,y,z));if(a)this.queue.push({ball:true,pos:a,depth:a.z-.045,fs:Math.min(36,Math.max(2.4,this.f/a.z*.256)),spin:m.t*Math.min(11,Math.hypot(m.ball.vx,m.ball.vz)+1.2)});
 }
 drawBall(o){
  const c=this.c,{x,y}=o.pos,r=o.fs,g=c.createRadialGradient(x-r*.35,y-r*.42,.2,x,y,r*1.15);
  g.addColorStop(0,'#ffffff');g.addColorStop(.61,'#ebefe3');g.addColorStop(1,'#879993');
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=g;c.fill();
  if(r>2.65){c.save();c.clip();c.fillStyle='#213237';for(let i=0;i<4;i++){const a=i*tau/4+o.spin;const sx=x+Math.sin(a)*r*.69,sy=y+Math.cos(a)*r*.71;c.beginPath();for(let j=0;j<5;j++){const h=a+j*tau/5;c.lineTo(sx+Math.sin(h)*r*.28,sy+Math.cos(h)*r*.27);}c.fill();}c.restore();}
 }
 showroom(m,scene,t){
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
  if(scene==='squad'){
   for(let i=0;i<m.n;i++){const p=m.players[i],mid=(m.n-1)/2,x=(i-mid)*2.02,z=Math.abs(i-mid)*-.37;
    this.player(m,{...p,x,z,dir:Math.PI*.50+(i-2)*.12,vx:0,vz:0},true);}
  }else if(scene==='kit'){
   const turn=t*.00078, p=m.players[m.n-1];
   this.player({...m,home:m.home},{...p,x:0,z:0,dir:turn,vx:0,vz:0},true);
  }else if(['club','store','exchange','collection'].includes(scene)){
   const g='#dbb35f';
   this.box(0,0,0,1.31,.24,1.16,'#17272d');this.box(0,.26,0,1.13,.14,1.08,g);
   this.facets(0,.84,0,.24,.46,.24,g,t*.00016,10);this.facets(0,1.61,0,.77,.71,.67,g,t*.00016,10);
   for(const k of [-1,1]){this.box(k*.78,1.52,0,.23,.48,.18,g,k*.2);this.box(k*.64,2.00,0,.46,.08,.23,g);}
   for(let i=0;i<3;i++){const a=t*.00047+i*tau/3;this.box(Math.cos(a)*1.78,1.32+Math.sin(a*2)*.28,Math.sin(a)*1.78,.70,1.17,.085,['#ca9e62','#687489',st.accent][i],-a);}
  }else if(scene==='modes'){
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
  this.field(m);this.aimArrow(m);this.backdrop(m);this.flush();this.goals(m);for(const p of m.players)this.player(m,p,preview);this.ball(m);this.flush();
 }
}
global.Liga3D=Draw3D;
})(window);
