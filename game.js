// DEAD ZONE — REBUILD 008: visual overhaul based on supplied reference
// Purpose-built city grid: fixed road corridors, separate parcels, collision-first movement.
const $=id=>document.getElementById(id);
const canvas=document.createElement('canvas');
const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
$('game').replaceChildren(canvas);
const MOBILE=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||innerWidth<760;
let W=innerWidth,H=innerHeight,DPR=1;
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,MOBILE?1.35:1.75);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hypot=Math.hypot;
const WORLD=6200,GRID=620,ROAD=176,SIDEWALK=34,HALF=WORLD/2;
let seed=90210;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function range(a,b){return a+(b-a)*random()}
const buildings=[],cars=[],streetProps=[];
const roofColors=['#59615d','#62645b','#505c5b','#6c665b','#555d61'];
// Every intersection is on a 620-unit grid. Each block contains a single bounded building parcel.
for(let gx=-5;gx<=4;gx++)for(let gy=-5;gy<=4;gy++){
 const cx=(gx+.5)*GRID,cy=(gy+.5)*GRID;
 const w=range(300,350),h=range(300,350);
 buildings.push({x:cx,y:cy,w,h,roof:roofColors[Math.floor(random()*roofColors.length)],seed:random(),kind:(Math.abs(gx*7+gy*11)%5)});
 // Sidewalk furniture occupies the sidewalk strip, never the road or building.
 for(const side of [-1,1]){
  streetProps.push({x:cx+range(-115,115),y:gy*GRID+side*(ROAD/2+SIDEWALK/2),kind:random()>.55?'lamp':'tree',scale:range(.8,1.12)});
  streetProps.push({x:gx*GRID+side*(ROAD/2+SIDEWALK/2),y:cy+range(-115,115),kind:'debris',scale:range(.8,1.1)});
 }
}
// Vehicle coordinates are deterministic and always on a road lane.
for(let k=-5;k<=4;k++)for(let n=-4;n<=4;n++){
 if((k+n)%3!==0)continue;
 const vertical=(k+n)%2===0,offset=(n%2===0? -43:43),along=n*GRID+range(-150,150);
 cars.push({x:vertical?k*GRID+offset:along,y:vertical?along:k*GRID+offset,a:vertical?0:Math.PI/2,color:['#4b595c','#62594f','#59615d','#424e55'][(k+n+20)%4]});
}
const player={x:0,y:0,a:0,hp:100,ammo:12,reserve:48,invuln:0};
const weapons=[
 {id:'pistol',name:'کلت ۹ میلی‌متری',magSize:12,ammo:12,reserve:48,damage:1,rate:.24,pellets:1,spread:.012,range:650,reload:1.05},
 {id:'shotgun',name:'شاتگان',magSize:6,ammo:6,reserve:24,damage:1,rate:.72,pellets:6,spread:.19,range:390,reload:1.45},
 {id:'smg',name:'مسلسل سبک',magSize:30,ammo:30,reserve:120,damage:1,rate:.085,pellets:1,spread:.045,range:540,reload:1.3}
];
let weaponIndex=0;
function currentWeapon(){return weapons[weaponIndex]}
function syncWeapon(){const w=currentWeapon();player.ammo=w.ammo;player.reserve=w.reserve;updateAmmo()}
const zombies=[];
const corpses=[];
const ACTOR=13;
const ZOMBIE_SPACING=54;
function circleRect(x,y,r,b){const qx=clamp(x,b.x-b.w/2,b.x+b.w/2),qy=clamp(y,b.y-b.h/2,b.y+b.h/2);return (x-qx)**2+(y-qy)**2<r*r}
function buildingAt(x,y,r=0){for(const b of buildings){if(Math.abs(x-b.x)>b.w/2+r||Math.abs(y-b.y)>b.h/2+r)continue;if(circleRect(x,y,r,b))return b}return null}
function carAt(x,y,r=0){for(const c of cars){const dx=x-c.x,dy=y-c.y;const a=-c.a,rx=dx*Math.cos(a)-dy*Math.sin(a),ry=dx*Math.sin(a)+dy*Math.cos(a);if(Math.abs(rx)<24+r&&Math.abs(ry)<43+r)return c}return null}
function blocked(x,y,r=ACTOR){return !!buildingAt(x,y,r)||!!carAt(x,y,r)}
function moveActor(o,dx,dy,r=ACTOR){const nx=clamp(o.x+dx,-HALF+30,HALF-30),ny=clamp(o.y+dy,-HALF+30,HALF-30);if(!blocked(nx,o.y,r))o.x=nx;if(!blocked(o.x,ny,r))o.y=ny}
function roadPoint(x,y){const dx=Math.abs(x-Math.round(x/GRID)*GRID),dy=Math.abs(y-Math.round(y/GRID)*GRID);return Math.min(dx,dy)<ROAD*.5-25}
function openSpawn(x,y){if(!blocked(x,y,ACTOR))return{x,y};for(let r=1;r<24;r++)for(let a=0;a<Math.PI*2;a+=Math.PI/8){const px=x+Math.cos(a)*r*22,py=y+Math.sin(a)*r*22;if(!blocked(px,py,ACTOR))return{x:px,y:py}}return{x:0,y:0}}
function spawnZombie(x,y,type=0){
 let p=openSpawn(x,y),tries=0;
 while(tries++<36&&zombies.some(z=>z.alive&&hypot(z.x-p.x,z.y-p.y)<ZOMBIE_SPACING*2)){
  const a=range(0,Math.PI*2),r=range(65,150);p=openSpawn(x+Math.cos(a)*r,y+Math.sin(a)*r)
 }
 zombies.push({x:p.x,y:p.y,a:0,type,hp:type===2?5:3,speed:type===1?98:type===2?49:69,alive:true,hit:0,attack:0,stun:0})
}
for(let n=0;n<19;n++){
 let x,y,tries=0;
 do{x=range(-1500,1500);y=range(-1500,1500);tries++}
 while((!roadPoint(x,y)||hypot(x-player.x,y-player.y)<380||blocked(x,y,ACTOR)||zombies.some(z=>hypot(z.x-x,z.y-y)<ZOMBIE_SPACING*2.5))&&tries<240);
 spawnZombie(x,y,n%11===0?2:n%4===0?1:0)
}
let started=false,dead=false,kills=0,shotDelay=0,reloadTime=0,fireHeld=false,fireId=null,moveX=0,moveY=0,mouseAim=false,mouseAngle=0;
const keys={},particles=[],stains=[],tracers=[],casings=[];
let camX=0,camY=0,last=performance.now(),elapsed=0,toastTime=0;
function toast(s){$('toast').textContent=s;$('toast').style.opacity=1;toastTime=1.15}
function updateAmmo(){const w=currentWeapon();$('ammoCount').innerHTML=player.ammo+' <span>/ '+player.reserve+'</span>';$('weaponName').textContent=w.name}
function switchWeapon(){if(!started||dead||reloadTime)return;weaponIndex=(weaponIndex+1)%weapons.length;syncWeapon();toast(currentWeapon().name)}
function reload(){const w=currentWeapon();if(!started||dead||reloadTime||player.ammo>=w.magSize||player.reserve<=0)return;reloadTime=w.reload;toast('در حال خشاب‌گذاری')}
function rayBoxDistance(ox,oy,dx,dy,max,b){let lo=0,hi=max;for(const [o,d,min,edge] of [[ox,dx,b.x-b.w/2,b.x+b.w/2],[oy,dy,b.y-b.h/2,b.y+b.h/2]]){if(Math.abs(d)<1e-8){if(o<min||o>edge)return Infinity;continue}let a=(min-o)/d,z=(edge-o)/d;if(a>z)[a,z]=[z,a];lo=Math.max(lo,a);hi=Math.min(hi,z);if(lo>hi)return Infinity}return lo>=0&&lo<=max?lo:Infinity}
function rayCarDistance(ox,oy,dx,dy,max,c){const ca=Math.cos(-c.a),sa=Math.sin(-c.a),rx=ox-c.x,ry=oy-c.y,localX=rx*ca-ry*sa,localY=rx*sa+ry*ca,ldx=dx*ca-dy*sa,ldy=dx*sa+dy*ca;return rayBoxDistance(localX,localY,ldx,ldy,max,{x:0,y:0,w:48,h:86})}
function firstWorldBlock(ox,oy,dx,dy,max){let nearest=max;for(const b of buildings){if(Math.abs(b.x-ox)>max+b.w||Math.abs(b.y-oy)>max+b.h)continue;nearest=Math.min(nearest,rayBoxDistance(ox,oy,dx,dy,nearest,b))}for(const c of cars){if(Math.abs(c.x-ox)>max+50||Math.abs(c.y-oy)>max+50)continue;nearest=Math.min(nearest,rayCarDistance(ox,oy,dx,dy,nearest,c))}return nearest}
function firePellet(a,w,ox,oy){const dx=Math.sin(a),dy=-Math.cos(a),block=firstWorldBlock(ox,oy,dx,dy,w.range);let hit=null,nearest=block;for(const z of zombies){if(!z.alive)continue;const vx=z.x-ox,vy=z.y-oy,along=vx*dx+vy*dy,side=Math.abs(vx*dy-vy*dx);if(along>10&&along<nearest&&side<=(w.id==='shotgun'?21:19)){nearest=along;hit=z}}const ex=ox+dx*nearest,ey=oy+dy*nearest;tracers.push({x:ox,y:oy,ex,ey,t:w.id==='shotgun'?.14:.095});if(hit){hit.hp-=w.damage;hit.hit=.18;hit.stun=Math.max(hit.stun||0,.16);hit.x-=dx*5;hit.y-=dy*5;stains.push({x:hit.x,y:hit.y,r:range(7,13)});for(let n=0;n<(w.id==='shotgun'?5:7);n++)particles.push({x:hit.x,y:hit.y,vx:range(-105,105),vy:range(-105,105),t:range(.2,.48),type:'blood'});if(hit.hp<=0){hit.alive=false;corpses.push({x:hit.x,y:hit.y,a:hit.a,type:hit.type,age:0,seed:random()});if(corpses.length>70)corpses.shift();kills++;$('kills').textContent=String(kills).padStart(2,'0')}}else if(nearest<w.range-1){for(let n=0;n<3;n++)particles.push({x:ex,y:ey,vx:range(-35,35),vy:range(-35,35),t:range(.08,.2),type:'spark'})}}
function shoot(){if(!started||dead||shotDelay>0||reloadTime)return;const w=currentWeapon();if(player.ammo<=0){toast('خشاب خالی است');return}player.ammo--;w.ammo=player.ammo;w.reserve=player.reserve;shotDelay=w.rate;updateAmmo();const a=mouseAim?mouseAngle:player.a,dx=Math.sin(a),dy=-Math.cos(a),sx=player.x+dx*20,sy=player.y+dy*20;particles.push({x:sx,y:sy,t:.13,type:'flash'});casings.push({x:sx,y:sy,vx:range(-65,65),vy:range(-80,35),rot:random()*6.28,vr:range(-12,12),t:1.6});if(casings.length>55)casings.shift();for(let n=0;n<w.pellets;n++)firePellet(a+(random()-.5)*w.spread,w,sx,sy)}
$('play').addEventListener('click',()=>{started=true;$('start').style.display='none';toast('مراقب اطرافت باش')});
$('reload').addEventListener('pointerdown',e=>{e.preventDefault();reload()});
$('weapon').addEventListener('pointerdown',e=>{e.preventDefault();switchWeapon()});
syncWeapon();
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'){e.preventDefault();shoot()}if(e.code==='KeyR')reload()});
addEventListener('keyup',e=>keys[e.code]=false);
const stick=$('stick'),nub=$('nub');let stickId=null;
function setStick(e){const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,rad=r.width*.35,len=hypot(dx,dy),scale=len>rad?rad/len:1;let x=dx/rad*scale,y=dy/rad*scale,m=hypot(x,y);if(m<.1)x=y=0;else{const k=(m-.1)/(.9*m);x*=k;y*=k}moveX=x;moveY=y;nub.style.left=(50+x*35)+'%';nub.style.top=(50+y*35)+'%'}
stick.addEventListener('pointerdown',e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(stickId);setStick(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)setStick(e)});
function releaseStick(e){if(e.pointerId!==stickId)return;stickId=null;moveX=moveY=0;nub.style.left='50%';nub.style.top='50%'}
stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);stick.addEventListener('lostpointercapture',releaseStick);
const fire=$('fire');
fire.addEventListener('pointerdown',e=>{if(fireId!==null)return;e.preventDefault();fireId=e.pointerId;fireHeld=true;fire.setPointerCapture(fireId);mouseAim=false;shoot()});
function releaseFire(e){if(e.pointerId===fireId){fireId=null;fireHeld=false}}
fire.addEventListener('pointerup',releaseFire);fire.addEventListener('pointercancel',releaseFire);fire.addEventListener('lostpointercapture',()=>{fireId=null;fireHeld=false});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){const r=canvas.getBoundingClientRect();mouseAngle=Math.atan2(e.clientX-r.width/2,-(e.clientY-r.height/2));mouseAim=true}});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons){const r=canvas.getBoundingClientRect();mouseAngle=Math.atan2(e.clientX-r.width/2,-(e.clientY-r.height/2));mouseAim=true}});
function roundRect(x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill)ctx.fill();else ctx.stroke()}
function sx(x){return x-camX+W/2}function sy(y){return y-camY+H/2}
function drawGround(){
 ctx.fillStyle='#77796f';ctx.fillRect(0,0,W,H);
 const minX=camX-W/2-ROAD,maxX=camX+W/2+ROAD,minY=camY-H/2-ROAD,maxY=camY+H/2+ROAD;
 const gx0=Math.floor(minX/GRID)-1,gx1=Math.ceil(maxX/GRID)+1,gy0=Math.floor(minY/GRID)-1,gy1=Math.ceil(maxY/GRID)+1;
 // Parcel paving and boundary lines.
 ctx.fillStyle='#858477';
 for(let gx=gx0;gx<=gx1;gx++)for(let gy=gy0;gy<=gy1;gy++){const x=sx((gx+.5)*GRID),y=sy((gy+.5)*GRID);ctx.fillRect(x-GRID/2+ROAD/2,y-GRID/2+ROAD/2,GRID-ROAD,GRID-ROAD);ctx.strokeStyle='#c1bba4';ctx.globalAlpha=.35;ctx.lineWidth=2;ctx.strokeRect(x-GRID/2+ROAD/2+8,y-GRID/2+ROAD/2+8,GRID-ROAD-16,GRID-ROAD-16);ctx.globalAlpha=1}
 // Road strips, asphalt shoulders, curbs and dashed lane markings.
 for(let gx=gx0;gx<=gx1;gx++){const x=sx(gx*GRID);ctx.fillStyle='#62655f';ctx.fillRect(x-ROAD/2-12,0,ROAD+24,H);ctx.fillStyle='#292f31';ctx.fillRect(x-ROAD/2,0,ROAD,H);ctx.fillStyle='#a8a38e';ctx.fillRect(x-ROAD/2-3,0,3,H);ctx.fillRect(x+ROAD/2,0,3,H);ctx.fillStyle='#c5bda3';for(let y=-((camY-H/2)%118);y<H;y+=118){ctx.fillRect(x-1,y,2,34);ctx.fillRect(x-ROAD/2+13,y,2,20);ctx.fillRect(x+ROAD/2-15,y,2,20)}}
 for(let gy=gy0;gy<=gy1;gy++){const y=sy(gy*GRID);ctx.fillStyle='#62655f';ctx.fillRect(0,y-ROAD/2-12,W,ROAD+24);ctx.fillStyle='#292f31';ctx.fillRect(0,y-ROAD/2,W,ROAD);ctx.fillStyle='#a8a38e';ctx.fillRect(0,y-ROAD/2-3,W,3);ctx.fillRect(0,y+ROAD/2,W,3);ctx.fillStyle='#c5bda3';for(let x=-((camX-W/2)%118);x<W;x+=118){ctx.fillRect(x,y-1,34,2);ctx.fillRect(x,y-ROAD/2+13,20,2);ctx.fillRect(x,y+ROAD/2-15,20,2)}}
 // Crosswalks on each junction.
 ctx.fillStyle='#d3cdb8';ctx.globalAlpha=.65;
 for(let gx=gx0;gx<=gx1;gx++)for(let gy=gy0;gy<=gy1;gy++){const x=sx(gx*GRID),y=sy(gy*GRID);for(let n=-3;n<=3;n++){ctx.fillRect(x+n*13-3,y-ROAD/2+7,6,22);ctx.fillRect(x+n*13-3,y+ROAD/2-29,6,22);ctx.fillRect(x-ROAD/2+7,y+n*13-3,22,6);ctx.fillRect(x+ROAD/2-29,y+n*13-3,22,6)}}
 ctx.globalAlpha=1;
 // road grime and small patches
 for(let gx=gx0;gx<=gx1;gx++)for(let gy=gy0;gy<=gy1;gy++){const x=sx(gx*GRID),y=sy(gy*GRID);ctx.fillStyle='#171d1f';ctx.globalAlpha=.22;ctx.fillRect(x-3,y-ROAD/2+25,6,14);ctx.fillRect(x+34,y+ROAD/2-42,18,3);ctx.globalAlpha=1}
 for(const s of stains){ctx.fillStyle='#651f22';ctx.globalAlpha=.7;ctx.beginPath();ctx.ellipse(sx(s.x),sy(s.y),s.r,s.r*.65,-.3,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
}
function drawBuilding(b){
 const x=sx(b.x),y=sy(b.y),w=b.w,h=b.h;
 // Raised building footprint, chipped concrete lip and layered rooftop.
 ctx.save();ctx.fillStyle='#202829';ctx.shadowColor='#101515';ctx.shadowBlur=12;ctx.shadowOffsetY=9;roundRect(x-w/2-9,y-h/2+10,w+18,h+18,8,true);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 ctx.fillStyle='#aaa38e';roundRect(x-w/2-5,y-h/2-4,w+10,h+10,7,true);
 ctx.fillStyle='#343d3d';roundRect(x-w/2,y-h/2,w,h,5,true);
 const g=ctx.createLinearGradient(x-w/2,y-h/2,x+w/2,y+h/2);g.addColorStop(0,b.roof);g.addColorStop(.48,'#485250');g.addColorStop(1,'#303a3a');ctx.fillStyle=g;roundRect(x-w/2+8,y-h/2+8,w-16,h-16,4,true);
 // Concrete roof panels, expansion seams and weathering.
 ctx.strokeStyle='#b8b09a';ctx.globalAlpha=.22;ctx.lineWidth=1.5;
 for(let n=1;n<6;n++){ctx.beginPath();ctx.moveTo(x-w/2+15,y-h/2+n*h/6);ctx.lineTo(x+w/2-15,y-h/2+n*h/6);ctx.stroke()}
 ctx.globalAlpha=.16;ctx.strokeStyle='#171f20';ctx.lineWidth=3;
 for(let n=0;n<5;n++){const px=x-w*.39+n*w*.17,py=y-h*.35+(n%2)*h*.14;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+range(12,31),py+range(5,14));ctx.stroke()}
 ctx.globalAlpha=1;
 // Rooftop service units with highlights and cast shadows.
 const unit=(ux,uy,uw,uh)=>{ctx.fillStyle='#222b2c';roundRect(ux+3,uy+4,uw,uh,3,true);ctx.fillStyle='#747a70';roundRect(ux,uy,uw,uh,3,true);ctx.fillStyle='#3b4543';roundRect(ux+4,uy+4,uw-8,uh-8,2,true);ctx.strokeStyle='#a9a58f';ctx.globalAlpha=.55;ctx.strokeRect(ux+5,uy+5,uw-10,uh-10);ctx.globalAlpha=1};
 unit(x-w*.27,y-h*.28,w*.23,h*.19);unit(x+w*.13,y-h*.27,w*.22,h*.14);unit(x+w*.19,y+h*.13,w*.16,h*.18);
 // Water tank, access hatch, vents and a small antenna.
 ctx.fillStyle='#252f30';roundRect(x-w*.08,y+h*.19,36,26,3,true);ctx.fillStyle='#7e887d';roundRect(x-w*.08+3,y+h*.19+3,30,20,2,true);ctx.strokeStyle='#c0b79e';ctx.strokeRect(x-w*.08+7,y+h*.19+6,22,14);
 ctx.strokeStyle='#252d2b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+w*.36,y-h*.34);ctx.lineTo(x+w*.36,y-h*.46);ctx.lineTo(x+w*.42,y-h*.46);ctx.stroke();
 ctx.strokeStyle='#b3aa91';ctx.lineWidth=2;ctx.strokeRect(x-w/2+12,y-h/2+12,w-24,h-24);
 ctx.restore()
}
function drawCar(c){
 const x=sx(c.x),y=sy(c.y);ctx.save();ctx.translate(x,y);ctx.rotate(c.a);
 ctx.fillStyle='rgba(0,0,0,.58)';ctx.shadowColor='#000';ctx.shadowBlur=10;ctx.shadowOffsetY=8;roundRect(-25,-43,50,88,11,true);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 const g=ctx.createLinearGradient(-25,-42,25,42);g.addColorStop(0,'#68716c');g.addColorStop(.38,c.color);g.addColorStop(.72,'#303a3b');g.addColorStop(1,'#141b1d');
 ctx.fillStyle=g;ctx.strokeStyle='#89918a88';ctx.lineWidth=1.4;roundRect(-23,-42,46,84,10,true);ctx.stroke();
 ctx.fillStyle='#101516';for(const yy of [-27,27])for(const xx of [-22,22])roundRect(xx-4,yy-7,8,14,2,true);
 ctx.fillStyle='#1b2528';roundRect(-17,-28,34,57,7,true);
 const glass=ctx.createLinearGradient(-15,-25,15,20);glass.addColorStop(0,'#52666a');glass.addColorStop(.5,'#18292e');glass.addColorStop(1,'#0c171b');ctx.fillStyle=glass;roundRect(-16,-25,32,20,5,true);roundRect(-15,10,30,17,4,true);
 ctx.fillStyle='#303b3e';roundRect(-15,-3,30,12,3,true);ctx.strokeStyle='#b8c5bd55';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-13,-22);ctx.lineTo(10,-12);ctx.stroke();
 ctx.fillStyle='#d7c58c';ctx.shadowColor='#f5d99b';ctx.shadowBlur=8;ctx.fillRect(-16,-41,9,3);ctx.fillRect(7,-41,9,3);ctx.shadowBlur=0;
 ctx.fillStyle='#9c3934';ctx.fillRect(-16,38,9,3);ctx.fillRect(7,38,9,3);
 ctx.strokeStyle='#d6d6c477';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(3,-23);ctx.lineTo(-1,-14);ctx.lineTo(5,-9);ctx.moveTo(-1,-14);ctx.lineTo(-7,-10);ctx.stroke();
 ctx.fillStyle='#1b2221';ctx.globalAlpha=.5;ctx.fillRect(-20,30,40,5);ctx.globalAlpha=1;ctx.restore()
}
function drawProp(p){const x=sx(p.x),y=sy(p.y);ctx.save();ctx.translate(x,y);if(p.kind==='tree'){ctx.fillStyle='#202a27';ctx.beginPath();ctx.ellipse(3,8,19*p.scale,15*p.scale,0,0,7);ctx.fill();const g=ctx.createRadialGradient(-7,-8,2,0,0,24*p.scale);g.addColorStop(0,'#78856b');g.addColorStop(.6,'#465b49');g.addColorStop(1,'#26392f');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,22*p.scale,0,7);ctx.fill()}else if(p.kind==='lamp'){ctx.strokeStyle='#252b29';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-17);ctx.stroke();ctx.fillStyle='#d6c18d';ctx.beginPath();ctx.arc(0,-19,4,0,7);ctx.fill()}else{ctx.fillStyle='#544d40';roundRect(-8,-5,17,10,2,true);ctx.fillStyle='#292f2c';ctx.fillRect(-5,-3,9,2)}ctx.restore()}
function drawHuman(o,isPlayer){
 const x=sx(o.x),y=sy(o.y),brute=!isPlayer&&o.type===2,fast=!isPlayer&&o.type===1;
 ctx.save();ctx.translate(x,y);ctx.rotate(o.a);ctx.scale(brute?1.18:fast?0.94:1,brute?1.18:fast?0.94:1);
 ctx.fillStyle='rgba(0,0,0,.48)';ctx.beginPath();ctx.ellipse(3,5,17,23,0,0,Math.PI*2);ctx.fill();
 if(isPlayer){ctx.fillStyle='#202a25';ctx.strokeStyle='#111916';ctx.lineWidth=1.5;roundRect(-8,7,16,13,4,true);ctx.strokeRect(-6,9,12,8);ctx.fillStyle='#58644d';roundRect(-7,8,14,10,3,true);ctx.strokeStyle='#a1a78d';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-4,9);ctx.lineTo(-4,17);ctx.moveTo(4,9);ctx.lineTo(4,17);ctx.stroke()}
 const swing=Math.sin(elapsed*11+(o.walkPhase||0))*1.8;
 ctx.fillStyle='#171d1d';roundRect(-8,8+swing,6,13,2,true);roundRect(2,8-swing,6,13,2,true);
 ctx.fillStyle=isPlayer?'#414c3d':brute?'#393d32':fast?'#48443b':'#4c5141';roundRect(-7,7+swing,5,10,2,true);roundRect(2,7-swing,5,10,2,true);
 ctx.fillStyle='#171d1d';roundRect(-8,17+swing,7,5,2,true);roundRect(1,17-swing,7,5,2,true);
 const sleeve=isPlayer?'#65715a':brute?'#555b45':fast?'#665448':'#68705a';
 ctx.strokeStyle='#202722';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(-14,-1);ctx.moveTo(7,-8);ctx.lineTo(14,-1);ctx.stroke();
 ctx.strokeStyle=sleeve;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(-14,-1);ctx.moveTo(7,-8);ctx.lineTo(14,-1);ctx.stroke();
 ctx.fillStyle=isPlayer?'#b18c70':'#858c76';ctx.beginPath();ctx.arc(-15,0,3.2,0,Math.PI*2);ctx.arc(15,0,3.2,0,Math.PI*2);ctx.fill();
 const body=ctx.createLinearGradient(-12,-12,12,14);body.addColorStop(0,isPlayer?'#87947c':brute?'#77745b':fast?'#80705b':'#8a9074');body.addColorStop(.48,isPlayer?'#56664e':brute?'#5c6049':fast?'#645747':'#626b51');body.addColorStop(1,isPlayer?'#303b31':'#343b30');
 ctx.fillStyle='#171e1a';roundRect(-11,-13,22,28,6,true);ctx.fillStyle=body;roundRect(-9.5,-12,19,25,5,true);
 ctx.fillStyle=isPlayer?'#39483b':brute?'#444a39':'#4b503d';roundRect(-11,-12,22,7,3,true);
 ctx.strokeStyle='#c8c4a044';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(0,10);ctx.stroke();
 ctx.fillStyle=isPlayer?'#a18a69':'#595b46';roundRect(-8,-4,6,7,1,true);roundRect(2,-4,6,7,1,true);
 ctx.fillStyle='#252d28';roundRect(-9,7,18,4,1,true);ctx.fillStyle='#b8a47a';ctx.fillRect(-1,7,2,4);
 if(brute){ctx.fillStyle='#343b30';roundRect(-12,5,24,8,3,true);ctx.fillStyle='#9a4338';ctx.fillRect(-8,-8,16,3)}
 if(fast){ctx.strokeStyle='#8c3934';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(7,4);ctx.stroke()}
 ctx.fillStyle=isPlayer?'#b18c70':brute?'#7b806b':'#92947c';ctx.beginPath();ctx.ellipse(0,-16,7.2,7.8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=isPlayer?'#30362d':brute?'#49483a':'#49483b';ctx.beginPath();ctx.ellipse(0,-20,7.8,4.2,0,Math.PI,Math.PI*2);ctx.fill();
 if(!isPlayer){ctx.fillStyle='#b84238';ctx.shadowColor='#d34a3c';ctx.shadowBlur=brute?10:6;ctx.fillRect(-4,-17,2,2);ctx.fillRect(2,-17,2,2);ctx.shadowBlur=0}
 else{ctx.fillStyle='#161d20';roundRect(-2,-24,4,14,1,true);ctx.fillStyle='#69736b';ctx.fillRect(-1,-27,2,6);ctx.fillStyle='#aab2a6';ctx.fillRect(-1,-14,2,3)}
 if(o.hit>0){ctx.strokeStyle='#f0c1a8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.stroke()}
 ctx.restore()
}
function drawCorpse(c){
 const x=sx(c.x),y=sy(c.y),brute=c.type===2;ctx.save();ctx.translate(x,y);ctx.rotate(c.a+.38);
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(2,7,23,27,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=brute?'#3f4537':'#4b5141';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(-21,-17);ctx.moveTo(8,-8);ctx.lineTo(21,-16);ctx.moveTo(-6,11);ctx.lineTo(-15,25);ctx.moveTo(6,11);ctx.lineTo(15,25);ctx.stroke();
 ctx.fillStyle=brute?'#555b45':'#626b51';roundRect(-11,-13,22,27,5,true);ctx.fillStyle='#30372d';roundRect(-9,5,18,5,2,true);
 ctx.fillStyle='#858b72';ctx.beginPath();ctx.ellipse(0,-17,7.5,8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#681f23';ctx.globalAlpha=.78;ctx.beginPath();ctx.ellipse(9,8,13,8,-.25,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.restore()
}
function drawWorld(){drawGround();const l=camX-W/2-130,r=camX+W/2+130,t=camY-H/2-130,b=camY+H/2+130;for(const o of buildings)if(o.x+o.w/2>l&&o.x-o.w/2<r&&o.y+o.h/2>t&&o.y-o.h/2<b)drawBuilding(o);for(const p of streetProps)if(p.x>l&&p.x<r&&p.y>t&&p.y<b)drawProp(p);for(const c of cars)if(c.x>l-60&&c.x<r+60&&c.y>t-60&&c.y<b+60)drawCar(c);for(const c of corpses)drawCorpse(c);for(const q of casings){ctx.save();ctx.translate(sx(q.x),sy(q.y));ctx.rotate(q.rot);ctx.fillStyle='#d5b45e';ctx.strokeStyle='#6b542d';ctx.lineWidth=.7;ctx.fillRect(-3,-1.2,6,2.4);ctx.strokeRect(-3,-1.2,6,2.4);ctx.restore()}const actors=zombies.filter(z=>z.alive).concat(player).sort((a,b)=>a.y-b.y);for(const a of actors)drawHuman(a,a===player);for(const tr of tracers){ctx.strokeStyle='#ffd49a';ctx.globalAlpha=clamp(tr.t/.1,0,1);ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(sx(tr.x),sy(tr.y));ctx.lineTo(sx(tr.ex),sy(tr.ey));ctx.stroke()}ctx.globalAlpha=1;for(const p of particles){ctx.globalAlpha=clamp(p.t/.45,0,1);ctx.fillStyle=p.type==='flash'?'#ffce83':p.type==='spark'?'#f4d28d':'#a52e32';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=p.type==='flash'?16:p.type==='spark'?9:5;ctx.beginPath();ctx.arc(sx(p.x),sy(p.y),p.type==='flash'?5:p.type==='spark'?2:3,0,7);ctx.fill()}ctx.shadowBlur=0;ctx.globalAlpha=1;const vignette=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.28,W/2,H/2,Math.max(W,H)*.78);vignette.addColorStop(0,'#07101400');vignette.addColorStop(1,'#05090b55');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H)}
function update(dt){elapsed+=dt;shotDelay=Math.max(0,shotDelay-dt);if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').style.opacity=0}if(!started||dead)return;if(fireHeld&&shotDelay<=0)shoot();if(reloadTime>0){reloadTime=Math.max(0,reloadTime-dt);if(reloadTime===0){const w=currentWeapon(),n=Math.min(w.magSize-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;w.ammo=player.ammo;w.reserve=player.reserve;updateAmmo();toast('آماده شلیک')}}
 player.invuln=Math.max(0,player.invuln-dt);let mx=clamp(moveX+(keys.KeyD?1:0)-(keys.KeyA?1:0),-1,1),my=clamp(moveY+(keys.KeyS?1:0)-(keys.KeyW?1:0),-1,1);const mag=hypot(mx,my);if(mag>1){mx/=mag;my/=mag}if(hypot(mx,my)>.025){moveActor(player,mx*245*dt,my*245*dt,ACTOR);player.a=Math.atan2(mx,-my);mouseAim=false}
 for(const z of zombies){if(!z.alive)continue;
 const dx=player.x-z.x,dy=player.y-z.y,d=hypot(dx,dy)||1;
 let sepX=0,sepY=0;
 // Separation steering prevents the infected from collapsing into one stack.
 for(const other of zombies){if(other===z||!other.alive)continue;const ax=z.x-other.x,ay=z.y-other.y,ad=hypot(ax,ay);if(ad>0&&ad<ZOMBIE_SPACING){const force=(ZOMBIE_SPACING-ad)/ZOMBIE_SPACING;sepX+=ax/ad*force;sepY+=ay/ad*force}}
 let vx=0,vy=0;
 if(d>38){vx=dx/d;vy=dy/d}
 const blend=Math.max(0,1-Math.hypot(sepX,sepY)*.45);
 vx=vx*blend+sepX*1.35;vy=vy*blend+sepY*1.35;
 const vl=hypot(vx,vy)||1;
 if((z.stun||0)<=0)moveActor(z,vx/vl*z.speed*dt,vy/vl*z.speed*dt,13);
 z.a=Math.atan2(dx,-dy);
 // Soft physical push apart if two bodies still overlap.
 for(const other of zombies){if(other===z||!other.alive)continue;const ax=z.x-other.x,ay=z.y-other.y,ad=hypot(ax,ay);if(ad>0&&ad<34){const push=(34-ad)*.22;moveActor(z,ax/ad*push,ay/ad*push,13)}}
 if(d<=38&&player.invuln<=0){player.hp=Math.max(0,player.hp-8);player.invuln=.48;$('healthfill').style.width=player.hp+'%';if(!player.hp){dead=true;toast('زامبی‌ها تو را محاصره کردند');$('objective').querySelector('span').textContent='برای شروع دوباره صفحه را بارگذاری کن.'}}
 z.hit=Math.max(0,z.hit-dt);z.stun=Math.max(0,(z.stun||0)-dt)
}
 for(const q of casings){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.pow(.08,dt);q.vy*=Math.pow(.08,dt);q.rot+=q.vr*dt;q.t-=dt}for(let i=casings.length-1;i>=0;i--)if(casings[i].t<=0)casings.splice(i,1);for(const p of particles){p.t-=dt;if(p.vx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96}}for(let i=particles.length-1;i>=0;i--)if(particles[i].t<=0)particles.splice(i,1);for(const t of tracers)t.t-=dt;for(let i=tracers.length-1;i>=0;i--)if(tracers[i].t<=0)tracers.splice(i,1);
 camX+=(player.x-camX)*Math.min(1,dt*8);camY+=(player.y-camY)*Math.min(1,dt*8);const alive=zombies.filter(z=>z.alive).length;$('threat').textContent=alive>12?'بحرانی':alive>6?'زیاد':alive?'کم':'پاک‌سازی‌شده'}
function frame(now){const dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt);ctx.setTransform(DPR,0,0,DPR,0,0);drawWorld();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.__deadZoneReady=true;
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));