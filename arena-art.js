'use strict';
(function(root,factory){
 const art=factory();
 if(typeof module==='object'&&module.exports)module.exports=art;
 else root.LigaArenaArt=art;
})(globalThis,function(){
 const tau=Math.PI*2;
 const v=(x,y,z)=>({x,y,z});
 const range=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
 const noise=n=>((Math.sin(n*41.837+.81)*17417.17)%1+1)%1;
 // A rotated horizontal/vertical timber with full volume; center coordinates are in world units.
 function rail(d,a,b,h,w,color){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  if(l>.001)d.box((a[0]+b[0])/2,h,(a[1]+b[1])/2,l,.13,w,color,Math.atan2(dz,dx));
 }
 // The decorative cage mesh remains visible in near views but is softened before wires become subpixel.
 function wireInk(d,x,y,z,color,w){
  if(typeof d.project!=='function'||typeof d.f!=='number'||color.length!==9)return color;
  const px=d.project(v(x,y,z));if(!px)return color;
  const density=d.f*w/Math.max(1,px.z),u=Math.max(0,Math.min(1,(density-.28)/1.08));
  const alpha=Math.round(parseInt(color.slice(7,9),16)*(.31+.69*u*u*(3-2*u)));
  return color.slice(0,7)+alpha.toString(16).padStart(2,'0');
 }
 function line(d,x0,y0,x1,y1,z,w,color){
  const l=Math.hypot(x1-x0,y1-y0)||1,ox=(y1-y0)*w/(l*2),oy=(x0-x1)*w/(l*2);
  d.poly([v(x0+ox,y0+oy,z),v(x1+ox,y1+oy,z),v(x1-ox,y1-oy,z),v(x0-ox,y0-oy,z)],wireInk(d,(x0+x1)/2,(y0+y1)/2,z,color,w));
 }
 function endline(d,z0,y0,z1,y1,x,w,color){
  const l=Math.hypot(z1-z0,y1-y0)||1,oz=(y1-y0)*w/(l*2),oy=(z0-z1)*w/(l*2);
  d.poly([v(x,y0+oy,z0+oz),v(x,y1+oy,z1+oz),v(x,y1-oy,z1-oz),v(x,y0-oy,z0-oz)],wireInk(d,x,(y0+y1)/2,(z0+z1)/2,color,w));
 }
 const smallText={
  A:['010','101','111','101','101'],R:['110','101','110','101','101'],
  E:['111','100','110','100','111'], N:['101','111','111','111','101'],
  C:['111','100','100','100','111'], O:['111','101','101','101','111'],
  U:['101','101','101','101','111'], T:['111','010','010','010','010'],
  D:['110','101','101','101','110'], K:['101','101','110','101','101'],
  Y:['101','101','010','010','010'], '3':['111','001','111','001','111'],
  'X':['101','101','010','101','101'], '1':['010','110','010','010','111'],
  '2':['111','001','111','100','111']
 };
 function wallText(d,s,x,y,z,size,color){
  let x0=x-(s.length*4-1)*size/2;
  for(const char of s){
   const glyph=smallText[char];if(glyph)for(let row=0;row<5;row++){
    for(let i=0;i<3;i++)if(glyph[row][i]==='1'){
     const a=x0+i*size,b=y+(4-row)*size;
     d.poly([v(a,b,z),v(a+size*1.01,b,z),v(a+size*1.01,b+size*1.01,z),v(a,b+size*1.01,z)],color,false,-.02);
    }
   }
   x0+=size*4;
  }
 }
 function streetFence(d,f,industrial){
  const x=f.x+2.7,z=-f.z-2.0,base=industrial?.84:.68,top=industrial?3.5:5.0;
  const post=industrial?'#42586d':'#3e5e58', trim=industrial?'#f4b65c':'#8fcbb6', mesh=industrial?'#607786a7':'#649b83a6';
  const baseColor=industrial?'#243e4d':'#2e5144';
  d.box(0,0,z,2*x,.69,.38,baseColor);
  d.box(0,base,z,2*x,.11,.14,post);d.box(0,top-.1,z,2*x,.14,.12,trim);
  range(13,i=>{
   const a=-x+i*2*x/12;
   d.box(a,0,z,.16,top+.16,.17,post);
   if(i<12){
    const b=a+2*x/12;
    if(industrial){
      line(d,a,1.96,b,1.96,z+.04,.063,mesh);line(d,a,2.77,b,2.77,z+.04,.063,mesh);
      range(5,j=>line(d,a+(j+1)*(b-a)/6,base,a+(j+1)*(b-a)/6,top,z+.04,.052,mesh));
    }else{
      range(4,j=>{
       const y=base+.05+j*(top-base)/5.8;
       line(d,a,y,b,Math.min(top,y+1.30),z+.04,.052,mesh);
       line(d,a,Math.min(top,y+1.30),b,y,z+.04,.052,mesh);
      });
    }
   }
  });
  for(const sign of [-1,1]){
   const gx=sign*x;
   // A proper low wall by the goals; taller wire at the rear corners does not block the camera.
   d.box(gx,0,-1,.37,.87,2*f.z+2.8,baseColor);
   d.box(gx,.85,-1,.39,.09,2*f.z+2.8,trim);
   range(4,i=>{
    const a=z+i*3.1;
    d.box(gx,0,a,.17,3.55,.17,post);
    if(i<3){const b=a+3.1;rail(d,[gx,a],[gx,b],3.44,.15,post);
     endline(d,a,.98,b,2.72,gx-sign*.01,.055,mesh);
     endline(d,a,2.72,b,.98,gx-sign*.01,.055,mesh);
    }
   });
   // The short segments closest to the camera stay below ball height.
   d.box(sign*(x-3.1),0,f.z+2.25,5.9,.49,.42,baseColor);
   d.box(sign*(x-3.1),.47,f.z+2.25,5.9,.08,.42,trim);
  }
  for(const sx of [-f.x-1.6,f.x+1.6]){
   const zi=z-1.65;
   d.box(sx,-.10,zi,.24,7.55,.24,post);
   d.box(sx,7.2,zi+.28,2.65,.42,.86,post);
   range(4,i=>d.box(sx-1.02+i*.68,7.30,zi+.75,.54,.22,.07,industrial?'#ffde9d':'#d6fbe8'));
  }
 }
 function asphalt(d,f,industrial){
  const base=industrial?'#242c37':'#534a50', trim=industrial?'#d2a967':'#ba9477';
  const edge=f.x+15,F=f.z;
  d.rect(-edge,-F-12,edge,-F-.12,.009,base);
  d.rect(-edge,F+.11,edge,F+9,.009,base);
  d.rect(-edge,-F,-f.x-.1,F,.009,base);
  d.rect(f.x+.1,-F,edge,F,.009,base);
  d.rect(-edge,F+4.0,edge,F+4.12,.024,trim);
  range(13,i=>{
   const x=(i-6)*4.7;
   d.rect(x-.08,F+.25,x+.08,F+4,.02,industrial?'#6a7580':'#74646c');
   d.rect(x+.50,-F-3,x+2.57,-F-2.86,.02,trim);
  });
  const col=industrial?'#9cc8f028':'#ffb1702a';
  d.light(-f.x+7,-F+3,17,col);d.light(f.x-4,-F+2,18,col);
 }
 function court(d,f){
  streetFence(d,f,false);
  const x0=-35,z=-f.z-9.5;
  d.box(0,0,z,63,2.48,1.1,'#744f4d');
  d.box(0,2.42,z,63,.24,1.34,'#957168');
  range(6,i=>{
   const x=x0+i*13.9,w=9.9+(i%3)*1.5,h=9+noise(90+i)*8;
   const color=['#6c4a4b','#796267','#775d52','#574a5f','#674b51','#626775'][i];
   const q=z-3.3-(i%2)*1.1;
   d.box(x,-.1,q,w,h,4.0,color);d.box(x,h-.16,q,w+.55,.26,4.31,'#4e444b');
   const cols=i%2===0?4:3;
   range(cols,j=>range(3,k=>{
    const xx=x+(j-(cols-1)/2)*w/(cols+1),y=3.0+k*2.18;
    d.box(xx,y,q+2.03,1.23,1.36,.1,noise(i*8+k*7+j)>.38?'#d7ad71':'#474958');
    d.box(xx,y-.11,q+2.11,1.39,.10,.27,'#403f45');
   }));
  });
  // Painted brick in mural colors behind the wire, and low neighborhood seating.
  const cz=z+.585;
  for(const [x,y,w,h,c] of [[-13,.31,8,.35,'#b56355'],[-16,.84,3.4,.42,'#eb9677'],[-13,1.30,5.6,.33,'#ad5d74'],[-10,1.79,4.5,.20,'#d7a278'],[13,.31,10,.29,'#548c86'],[11,.73,5.7,.35,'#519ea0'],[15,1.22,5.5,.27,'#5e8b99'],[13,1.68,6.6,.30,'#95b0ac']])
   d.poly([v(x-w/2,y,cz),v(x+w/2,y,cz),v(x+w/2-.65,y+h,cz),v(x-w/2+.50,y+h,cz)],c);
  d.box(0,.52,z+.66,13,1.5,.12,'#42343a');wallText(d,'COURT 3X3',0,.86,z+.77,.17,'#eac88d');
  for(const x of [-14,3,14]){
   d.box(x,.13,-f.z-4.1,5.6,.45,.72,'#62515b');
   d.box(x,.56,-f.z-4.1,5.95,.16,.9,'#a56b53');
   range(4,i=>{if(i%3!==0||x===3)fan(d,x-1.9+i*1.26,.68,-f.z-4.25,i,x+49,['#9c5e65','#6e9a97','#d6ac75']);});
  }
 }
 function fan(d,x,y,z,i,seed,palette){
  d.box(x,y,z,.42,.62,.34,palette[Math.floor(noise(i+seed)*palette.length)]);
  d.box(x,y+.60,z+.02,.25,.24,.25,i%3===0?'#ab765e':'#d9aa87');
 }
 function dock(d,f){
  streetFence(d,f,true);
  const z=-f.z-10.4;
  d.rect(-75,z-22,72,z+3,-.08,'#263f57');
  range(20,i=>{
   const a=-68+i*7.1,b=z-5.0-noise(i+9)*19.5;
   d.rect(a,b,a+2.8+noise(i+2)*3,b+.16,-.02,i%2?'#3e5f76':'#526d7c');
  });
  d.box(-8,.01,z+2,78,.32,5.1,'#3f4f59');
  const colors=['#875550','#315f6a','#506682','#855f4f','#9a7957'];
  for(const [x,j,zoff] of [[-32,2,0],[-21,1,-1],[-12,2,-1],[11,1,-4],[21,3,0],[32,2,0]]){
   range(j+1,i=>{
    const a=z+zoff-(i%2)*.22,y=.34+i*2.26,c=colors[(i+j+6)%colors.length];
    d.box(x,y,a,8.6,2.10,3.76,c);
    range(6,k=>d.box(x-3.70+k*1.45,y+.23,a+1.9,.045,1.63,.085,'#39495b'));
    d.box(x,y+.13,a+1.91,8.55,.11,.12,'#2d3b49');
   });
  }
  // An angular orange loading crane and a red-and-white waterside signal mast.
  const craneX=5,craneZ=z-8;
  d.box(craneX,0,craneZ,1.08,13.2,1.04,'#996850');
  d.box(craneX+3.7,12.58,craneZ,10.4,.72,.68,'#b58555');
  line(d,craneX-1,12.9,craneX-.50,16,craneZ+.39,.26,'#ce9a66');
  line(d,craneX-.50,16,craneX+8.5,12.95,craneZ+.39,.16,'#ce9a66');
  d.box(craneX+7.6,7.3,craneZ,.09,5.1,.09,'#76878b');
  d.box(craneX+7.6,7.04,craneZ,.34,.37,.26,'#ad7f54');
  for(let i=0;i<4;i++)d.box(37,3.15*i,z-7,1.85,3.15,1.85,i%2?'#b9a094':'#8b5a56');
  d.box(37,12.52,z-7,2.8,.51,2.82,'#3b4e60');d.box(37,13.03,z-7,1.4,1.13,1.41,'#fece8b');
  d.box(37,14.18,z-7,2.24,.39,2.19,'#775752');
  const bz=z+2.9;
  d.box(0,1.62,bz,11.4,1.78,.37,'#263b4a');wallText(d,'DOCKYARD',0,2,bz+.22,.22,'#ecc078');
  for(const x of [-15,15]){
   d.box(x,.01,-f.z-3.85,8.1,.52,1.1,'#35516b');
   range(5,i=>fan(d,x-3+i*1.45,.54,-f.z-4.05,i,x+43,['#b98860','#5d7791','#9d6a64']));
  }
 }
 function alley(d,f){
  streetFence(d,f,false);
  const z=-f.z-10.0,facade='#716450';
  for(let i=0;i<7;i++){
   const x=-35+i*11.7,w=10.4+(i%3)*.65,h=9+noise(371+i)*9,q=z-2.1-(i%2)*2.8;
   const wall=['#685c56','#8a735e','#795d54','#9b7d60','#656564','#7f6c64','#6b605c'][i];
   d.box(x,-.15,q,w,h,4.8,wall);
   const pz=q+2.42;
   d.box(x,h-.41,q,w+.35,.36,5.08,'#594e52');
   for(let j=0;j<3;j++){
    const sx=x-2.8+j*2.8;
    for(let k=0;k<4;k++){
     const y=2.1+k*2.7;
     if(y+1.6>h)continue;
     d.box(sx,y,pz,1.43,1.55,.085,i%3===0?'#d7c58c':'#57525d');
     d.box(sx,y-.11,pz+.13,1.64,.13,.31,facade);
     if((i+j+k)%4===0){
      d.box(sx,y+.01,pz+.36,1.27,.42,.49,'#675c54');
      d.box(sx-.26,y+.39,pz+.36,.28,.14,.27,'#788550');
     }
    }
   }
  }
  const shopZ=-f.z-5.8;
  for(let i=0;i<3;i++){
   const x=(i-1)*11;
   d.box(x,0,shopZ,8.8,2.44,2.38,['#705345','#4c6564','#715c5d'][i]);
   awning(d,x-4.4,x+4.4,shopZ+1.25,2.37,2.68,1.96,['#b9855c','#81a796','#9a6866'][i]);
   for(let j=0;j<5;j++)d.box(x-3.54+j*1.76,1.96,shopZ+3.45,.75,.115,.22,'#d7b674');
   d.box(x,0,shopZ+1.24,2.9,1.74,.07,'#4c4542');
   d.box(x,2.55,shopZ+1.49,4.9,.51,.09,'#423e3d');
  }
  for(const x of [-21,18]){
   d.box(x,.02,-f.z-3.16,4.40,.50,.94,'#6c6860');
   d.box(x,.50,-f.z-3.26,4.70,.22,1.03,'#8e9b71');
   range(4,i=>{const xx=x-1.6+i*1.08;d.box(xx,.66,-f.z-3.27,.58,.48+(i%2)*.28,.66,'#787f54');});
  }
 }
 function street(d,m){
  const f=m.field||{x:22,z:14};
  const industrial=m.arena.style==='dockyard';
  asphalt(d,f,industrial);
  if(industrial)dock(d,f);else if(m.arena.style==='alley')alley(d,f);else court(d,f);
 }
 function awning(d,a,b,z,depth,h0,h1,color){
  d.poly([v(a,h0,z),v(b,h0,z),v(b,h1,z+depth),v(a,h1,z+depth)],color,false);
  d.poly([v(a,h1,z+depth),v(b,h1,z+depth),v(b,h1-.26,z+depth),v(a,h1-.26,z+depth)],'#68737b',false);
 }
 function skyline(d,P,style,trim){
  const z=-P.z-23;
  if(style==='metro'){
   // An elevated rail gallery sits well behind the last occupied row, with open track below.
   for(let i=0;i<9;i++){
    const x=-P.x-12+i*(2*P.x+24)/8;
    d.box(x,0,z,1.05,9.8,1.34,'#5b6674');
    if(i>0){const prev=x-(2*P.x+24)/8;const len=x-prev;
     d.box((prev+x)*.5,8.78,z,len,.72,4.12,'#586474');
     d.box((prev+x)*.5,9.42,z+1.9,len,.24,.31,trim);
    }
   }
   for(let i=0;i<8;i++){
    const x=-P.x-5+i*(2*P.x+10)/7,h=12+noise(173+i)*18,z2=z-16-(i%2)*7;
    d.box(x,-.2,z2,7+noise(i)*8,h,6.1,['#364250','#55525f','#424d61'][i%3]);
    range(4,j=>{const y=4+j*3.1;if(h>y+1.05){
     for(const a of [-1,0,1])d.box(x+a*1.65,y,z2+3.1,.71,1.02,.08,noise(i*7+j+a)>.43?'#d2aa84':'#65738c');
    }});
   }
   for(let i=0;i<5;i++){
    const x=-P.x*.41+i*5.15,q=z+.12;
    d.box(x,9.66,q,4.94,1.65,2.54,i%2?'#8f8fa5':'#767a94');
    for(let j=0;j<3;j++)d.box(x-1.50+j*1.5,10.66,q+1.28,1.0,.41,.13,'#c9b29a');
    d.box(x,10.17,q+1.28,4.68,.22,.07,trim);
   }
   for(const x of [-P.x*.65,P.x*.65]){
    d.box(x,0,-P.z-14,.34,6.54,.35,'#535a6b');
    d.box(x,6.45,-P.z-13.77,3.8,.26,.56,'#5b6275');
    d.box(x,6.52,-P.z-13.41,3.35,.17,.10,'#b8d5ea');
   }
  }else{
   // Layered closed mountain silhouettes and a timber press hut; no giant plane over the spectators.
   const palette=['#688191','#768f95','#567783','#597076'];
   range(9,i=>{
    const x=(-1+i*.265)*(P.x+60),w=28+noise(i+9)*19,h=14+noise(i+13)*22,q=z-25-(i%3)*6;
    const a=v(x-w,-1,q+7),b=v(x+w,-1,q+8),c=v(x+2,h,q-2),t=v(x+7,h*.76,q+1),mid=v(x+12,-1,q+10);
    d.poly([a,c,t,mid],palette[i%4]);d.poly([mid,t,c,b],palette[(i+2)%4]);
    const snow=v(x-.8,h*.75+1,q+.1),snowB=v(x+9,h*.73,q+3.45);
    d.poly([c,t,snowB,snow],i%2?'#dae7d8':'#c3dbe0');
   });
   for(let i=0;i<14;i++){
    const x=-P.x-12+i*(P.x*2+24)/13,q=z+4+i%3*3,h=4.0+noise(i+61)*3.8;
    d.box(x,0,q,.26,h*.78,.29,'#5b6157');
    for(let k=0;k<3;k++){
     const y=(k*.23+.25)*h,w=(.2-k*.045)*h;
     for(const t of [-1,1])d.poly([v(x-w,y,q),v(x+w,y,q),v(x,y+h*.34,q-t*.15)],['#32564e','#41675a','#567366'][k]);
    }
   }
   const q=-P.z-14,x=-P.x*.44;
   d.box(x,0,q,9.8,3.67,4.8,'#7f7060');
   awning(d,x-5.25,x+5.25,q-2.64,5.91,4.34,3.78,'#5d6e65');
   d.box(x,2.09,q+2.44,7.88,.89,.12,'#9baca4');
   for(let i=0;i<4;i++)d.box(x-2.7+i*1.8,1.81,q+2.51,.13,1.28,.13,'#59605a');
  }
 }
 function stands(d,m){
  const st=m.arena,trim=st.trim||st.accent||'#afb494';
  if(st.style==='metro'||st.style==='summit'){skyline(d,m.field||{x:39,z:24},st.style,trim);
  }else if(st.style==='city'){
   // An open, asymmetric rooftop stand: broad canopy to the right, left terrace open to the skyline.
   const z=-42;
   for(const x of [6,18,30,42,49])d.box(x,0,z,.25,9.17,.31,'#736078');
   awning(d,5.2,50.2,z,7.0,8.86,7.42,'#a27787');
   rail(d,[5.2,z+7.0],[50.2,z+7.0],7.45,.29,trim);
   for(const x of [7,20,33,48]){
    d.box(x,6.86,z+3.90,9.5,.25,.37,'#56546a');
    range(4,i=>d.box(x-3.6+i*2.4,6.87,z+4.13,.97,.16,.12,'#fbd1aa'));
   }
   for(const x of [-46,-35,-24,-13,0])d.box(x,5.36,-39,.14,1.50,.17,'#ae8292');
   rail(d,[-46,-39],[0,-39],6.78,.19,'#b78591');
  }else if(st.style==='port'){
   // The port enclosure is a covered set of separate low bleacher blocks with a segmented sawtooth roof.
   const z=-41.8;
   for(const x of [-45,-28,-11,6,23,40,47]){
    d.box(x,0,z,.65,8.24,.65,'#536477');d.box(x,7.9,z+1,.43,.32,4.3,'#46747e');
   }
   for(const x of [-44,-27,-10,7,24,41]){
    awning(d,x-3.0,x+4.0,z,5.2,8.14,9.42,'#566779');
    awning(d,x+4.04,x+12.6,z,5.2,8.16,7.81,'#7f8e98');
   }
   for(const x of [-27,8,36]){
    d.box(x,.14,-40,4.9,4.35,1.5,'#526575');
    d.box(x,1.02,-39.16,3.65,2.61,.12,'#35424c');
   }
  }else if(st.style==='neon'){
   // Inclined architectural ribs meet a high fascia; brighter lips make the dome unmistakable.
   const z=-41.7;
   for(const x of [-48,-32,-16,0,16,32,48]){
    d.poly([v(x-.44,3.5,z),v(x+.44,3.5,z),v(x+.70,15.2,z+7.6),v(x-.70,15.2,z+7.6)],'#644a85');
    d.poly([v(x-.09,4,z+.25),v(x+.09,4,z+.25),v(x+.14,15,z+7.55),v(x-.14,15,z+7.55)],'#c280fa');
   }
   for(const [y,zz] of [[10,-39.5],[13.2,-37.4],[15.2,-34.2]]){
    d.box(0,y,zz,101,.26,.23,'#7859ad');d.box(0,y+.04,zz+.14,100,.10,.14,y===13.2?'#9076ec':'#d499fa');
   }
   for(const x of [-25,25]){
    d.box(x,5.8,-33.5,9.8,2.20,.36,'#473761');
    d.box(x,7.92,-33.24,10.15,.12,.17,trim);
    d.box(x,5.88,-33.23,9.22,.19,.09,'#818cf0');
   }
  }
 }
 // Broad textured-by-geometry concourses, floor signage, and stadium-scale objects.
 // The technical areas are deliberately shallow to keep all gameplay cameras unobstructed.
 function surround(d,m){
  const A=m.arena,P=m.field||{x:39,z:24},x=P.x,z=P.z,street=A.street;
  const accent=A.trim||A.accent||'#a5c4ba';
  if(street){
   const lane=z+3.45;
   const industrial=A.style==='dockyard',asphalt=industrial?'#384650':'#604f50';
   for(const sg of [-1,1]){
    d.rect(sg<0?-x-10:x+1.6,lane-.74,sg<0?-x-1.6:x+10,lane+3.95,.016,asphalt);
    const p=sg*(x+3.7);
    for(let i=0;i<5;i++){
     const l=p+sg*i*.79,L=Math.min(l,l+.39*sg),R=Math.max(l,l+.39*sg);
     d.rect(L,lane-.13,R,lane+.18,.027,industrial?'#ac8c55':'#84716b');
    }
    for(let i=0;i<4;i++){const a=p+sg*(1.1+i*.82);
     d.box(a,0,lane+.91,.10,.45,.10,industrial?'#926c48':'#635751');
    }
   }
   for(const p of [-x*.57,0,x*.57]){
    const q=-z-3.10,c=industrial?'#837251':'#66555c';
    d.box(p,.08,q,3.54,.28,.45,c);
    d.box(p,.32,q,3.42,.09,.46,accent);
   }
   return;
  }
  // Near touchline: two low dugouts and route markings. Behind the field, add a stepped entry and walkway.
  d.rect(-x-6,z+2.32,x+6,z+9.0,-.038,'#2d3f41');
  d.rect(-x-6,z+8.95,x+6,z+9.48,-.032,'#48605d');
  d.rect(-x-6,-z-4.9,x+6,-z-2.02,-.023,'#2d3e42');
  const marking=A.style==='city'?'#c29783':A.style==='port'?'#aab8a0':'#8ca6a1';
  for(let i=0;i<17;i++){
   const a=-x+(i+.36)*2*x/17;
   d.rect(a,z+3.28,a+(2*x/17)*.48,z+3.40,-.011,marking);
  }
  for(const sign of [-1,1]){
   const a=sign*x*.32,q=z+5.73;
   d.box(a,0,q,9.3,.32,2.14,'#536465');
   d.box(a,.30,q+.26,8.48,.31,.71,'#293b45');
   d.box(a,.60,q+.63,8.53,.39,.17,'#425762');
   // Long team-color stripe, not separate thin pieces that shimmer when moving.
   d.box(a,.34,q-.48,8.95,.14,.12,accent);
   for(const sx of [-1,1])d.box(a+sx*4.52,.04,q,.13,.61,1.76,'#344952');
  }
  const b=-z-2.83;
  for(const x0 of [-x*.62,x*.62]){
   // Small tunnel read at turf level from end and broadcast camera alike.
   d.box(x0,.02,b,3.75,.28,1.10,'#202e34');
   d.box(x0-.84,.25,b,.31,1.06,1.15,'#465861');
   d.box(x0+.84,.25,b,.31,1.06,1.15,'#465861');
   d.box(x0,1.28,b,2.04,.21,1.17,'#506676');
   d.box(x0,1.41,b+.60,1.75,.11,.08,accent);
  }
 }
 function kit(d,p,jersey,alt,pattern){
  if(pattern!=='chevron'&&pattern!=='pins')return false;
  const angle=p.dir||0,r0=Math.cos(angle),r1=Math.sin(angle);
  const sc=Number.isFinite(p.visualScale)?p.visualScale:1, build=Number.isFinite(p.visualBuild)?p.visualBuild:1;
  const top=(p.y||0),running=Math.min(1,Math.hypot(p.vx||0,p.vz||0)/6),lean=running*.08;
  const modelX=p.x+lean*r0,modelZ=p.z+lean*r1;
  const pt=(side,height,width)=>v(modelX+r0*side*.368*build-r1*width*build,top+height*sc,modelZ+r1*side*.368*build+r0*width*build);
  for(const side of [-1,1]){
   const cameraX=(d.eye?.x??p.x)-p.x,cameraZ=(d.eye?.z??p.z)-p.z;
   if(side*(cameraX*r0+cameraZ*r1)<-.05)continue;
   if(pattern==='pins'){
    for(let i=-2;i<=2;i++){const w1=i*.173-.020,w2=i*.173+.020;
     d.poly([pt(side,1.07,w1),pt(side,1.73,w1),pt(side,1.73,w2),pt(side,1.07,w2)],alt,false,-.012);
    }
   }else{
    for(const dir of [-1,1]){
     d.poly([pt(side,1.53,dir*.44),pt(side,1.41,dir*.44),pt(side,1.23,0),pt(side,1.35,0)],alt,false,-.012);
     d.poly([pt(side,1.68,dir*.41),pt(side,1.63,dir*.41),pt(side,1.45,0),pt(side,1.50,0)],alt,false,-.012);
    }
   }
  }
  return true;
 }
 return {street,stands,surround,kit};
});
