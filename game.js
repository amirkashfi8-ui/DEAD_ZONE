// DEAD ZONE — Canvas 2D high-detail top-down engine (Build 011)
const $=id=>document.getElementById(id);
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
$('game').replaceChildren(canvas);
const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||innerWidth<760;
let W=innerWidth,H=innerHeight,DPR=Math.min(devicePixelRatio||1,mobile?1.5:2);
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,mobile?1.5:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const WORLD=2600,ROAD=150,BLOCK=520,HALF=WORLD/2;
let seed=731;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const palette=['#77766d','#77706a','#626b69','#827b6e','#656765','#777b72'];
const buildings=[],props=[],cars=[];
// City grid: roads occupy every grid line; one non-overlapping parcel sits in each block.
for(let gx=-3;gx<=2;gx++)for(let gy=-3;gy<=2;gy++){
 const x=(gx+.5)*BLOCK,y=(gy+.5)*BLOCK;
 const w=rand(250,292),h=rand(250,292);
 buildings.push({x,y,w,h,color:palette[Math.floor(rnd()*palette.length)],roof:['#555c59','#64635b','#4e595a'][Math.floor(rnd()*3)],floors:2+Math.floor(rnd()*3),seed:rnd()*100});
 // Street furniture stays on the sidewalk strips, never on a roof or in a building footprint.
 for(const side of [-1,1]){
  props.push({x:x+rand(-105,105),y:gy*BLOCK+side*(ROAD/2+18),type:rnd()>.48?'lamp':'tree',size:rand(.8,1.15),seed:rnd()});
  props.push({x:gx*BLOCK+side*(ROAD/2+18),y:y+rand(-105,105),type:'debris',size:rand(.8,1.1),seed:rnd()});
 }
}
// Abandoned cars are placed only in marked road lanes, aligned with the direction of traffic.
for(let n=0;n<26;n++){
 const vertical=n%2===0,roadIndex=Math.floor(rnd()*5)-2,segment=Math.floor(rnd()*5)-2;
 const lane=(rnd()>.5?1:-1)*42,along=segment*BLOCK+rand(-185,185);
 const x=vertical?roadIndex*BLOCK+lane:along,y=vertical?along:roadIndex*BLOCK+lane;
 cars.push({x,y,a:vertical?0:Math.PI/2,color:['#555e5b','#686057','#4e5b61','#62544c'][n%4],seed:rnd()});
}
const player={x:0,y:0,a:0,hp:100,ammo:12,reserve:48,walk:0,inv:0};
const zombies=[];function spawn(x,y,v=0){const open=findOpenSpawn(x,y);x=open.x;y=open.y;zombies.push({x,y,a:rand(-3,3),v,hp:v===2?5:3,speed:v===1?91:v===2?47:66,alive:true,walk:rand(0,8),hit:0})}
for(let i=0;i<17;i++){const a=rnd()*Math.PI*2,r=rand(360,660);spawn(Math.cos(a)*r,Math.sin(a)*r,i%9===0?2:i%3===0?1:0)}
let kills=0,started=false,dead=false,shotCD=0,reloadTimer=0,firePointer=null,moveX=0,moveY=0,mouseAim=false,mouseAngle=0;
const keys={},effects=[],tracers=[],blood=[];
let camera={x:0,y:0},last=performance.now(),elapsed=0,msgTimer=0;
function message(s){$('message').textContent=s;$('message').style.opacity=1;msgTimer=1.1}
function ammoUI(){$('ammoCount').innerHTML=player.ammo+' <span class="muted">/ '+player.reserve+'</span>'}
function reload(){if(!started||dead||reloadTimer||player.ammo>=12||player.reserve<=0)return;reloadTimer=1.05;message('RELOADING')}
// Solid building collision: circular actors cannot enter rectangular building footprints.
const ACTOR_RADIUS=13;
function circleHitsBuilding(x,y,r,b){
 const qx=clamp(x,b.x-b.w/2,b.x+b.w/2),qy=clamp(y,b.y-b.h/2,b.y+b.h/2);
 return (x-qx)*(x-qx)+(y-qy)*(y-qy)<r*r;
}
function blockedAt(x,y,r=ACTOR_RADIUS){
 for(const b of buildings){
  if(Math.abs(x-b.x)>b.w/2+r||Math.abs(y-b.y)>b.h/2+r)continue;
  if(circleHitsBuilding(x,y,r,b))return true;
 }
 return false;
}
function moveActor(o,dx,dy,r=ACTOR_RADIUS){
 const nx=clamp(o.x+dx,-HALF+70,HALF-70),ny=clamp(o.y+dy,-HALF+70,HALF-70);
 if(!blockedAt(nx,o.y,r))o.x=nx;
 if(!blockedAt(o.x,ny,r))o.y=ny;
}
function findOpenSpawn(x,y){
 if(!blockedAt(x,y,ACTOR_RADIUS))return {x,y};
 for(let ring=1;ring<=12;ring++)for(let a=0;a<Math.PI*2;a+=Math.PI/8){
  const px=x+Math.cos(a)*ring*28,py=y+Math.sin(a)*ring*28;
  if(!blockedAt(px,py,ACTOR_RADIUS))return {x:px,y:py};
 }
 return {x:0,y:0};
}
function aim(){return mouseAim?mouseAngle:player.a}
function shoot(){if(!started||dead||shotCD>0||reloadTimer)return;if(player.ammo<=0){message('MAGAZINE EMPTY');return}player.ammo--;shotCD=.22;ammoUI();const a=aim(),ox=player.x+Math.sin(a)*22,oy=player.y-Math.cos(a)*22;let target=null,best=620;for(const z of zombies){if(!z.alive)continue;const dx=z.x-ox,dy=z.y-oy,along=dx*Math.sin(a)-dy*Math.cos(a),side=Math.abs(dx*Math.cos(a)+dy*Math.sin(a));if(along>0&&along<best&&side<27){best=along;target=z}}const ex=target?target.x:ox+Math.sin(a)*620,ey=target?target.y:oy-Math.cos(a)*620;tracers.push({x:ox,y:oy,ex,ey,life:.09});effects.push({x:ox,y:oy,life:.16,type:'muzzle'});if(target){target.hp--;target.hit=.12;for(let i=0;i<8;i++)effects.push({x:target.x+rand(-8,8),y:target.y+rand(-8,8),vx:rand(-90,90),vy:rand(-90,90),life:rand(.2,.45),type:'blood'});blood.push({x:target.x,y:target.y,r:rand(8,15)});if(target.hp<=0){target.alive=false;kills++;$('kills').textContent=String(kills).padStart(2,'0');for(let i=0;i<14;i++)effects.push({x:target.x,y:target.y,vx:rand(-130,130),vy:rand(-130,130),life:rand(.3,.7),type:'blood'})}}}
$('play').addEventListener('click',()=>{started=true;$('start').style.display='none';message('STAY ALERT')});
$('reload').addEventListener('pointerdown',e=>{e.preventDefault();reload()});
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'){e.preventDefault();shoot()}if(e.code==='KeyR')reload()});
addEventListener('keyup',e=>keys[e.code]=false);
function bindStick(){const base=$('movestick'),nub=$('movenub');let pid=null;function set(e){const r=base.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,rad=r.width*.35,len=Math.hypot(dx,dy),s=len>rad?rad/len:1;let x=dx/rad*s,y=dy/rad*s,mag=Math.hypot(x,y),dz=.12;if(mag<dz)x=y=0;else{const k=(mag-dz)/(1-dz)/mag;x*=k;y*=k}nub.style.left=(50+x*35)+'%';nub.style.top=(50+y*35)+'%';moveX=x;moveY=y}base.addEventListener('pointerdown',e=>{if(pid!==null)return;e.preventDefault();pid=e.pointerId;base.setPointerCapture(pid);set(e)});base.addEventListener('pointermove',e=>{if(e.pointerId===pid)set(e)});function up(e){if(e.pointerId!==pid)return;pid=null;nub.style.left='50%';nub.style.top='50%';moveX=moveY=0}base.addEventListener('pointerup',up);base.addEventListener('pointercancel',up);base.addEventListener('lostpointercapture',up)}
bindStick();
const fire=$('fire');fire.addEventListener('pointerdown',e=>{if(firePointer!==null)return;e.preventDefault();firePointer=e.pointerId;fire.setPointerCapture(firePointer);mouseAim=false;shoot()});function stopFire(e){if(e.pointerId===firePointer)firePointer=null}fire.addEventListener('pointerup',stopFire);fire.addEventListener('pointercancel',stopFire);fire.addEventListener('lostpointercapture',()=>firePointer=null);
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){const r=canvas.getBoundingClientRect();mouseAngle=Math.atan2(e.clientX-r.width/2+player.x-camera.x,-(e.clientY-r.height/2+player.y-camera.y));mouseAim=true}});canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons){const r=canvas.getBoundingClientRect();mouseAngle=Math.atan2(e.clientX-r.width/2+player.x-camera.x,-(e.clientY-r.height/2+player.y-camera.y));mouseAim=true}});
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function roadTile(x,y){const s=BLOCK;ctx.fillStyle='#252b2d';ctx.fillRect(x-s/2,y-s/2,s,s);ctx.fillStyle='#343a3b';ctx.fillRect(x-ROAD/2,y-s/2,s,ROAD);ctx.fillRect(x-s/2,y-ROAD/2,ROAD,s);ctx.fillStyle='#77766d';ctx.fillRect(x-ROAD/2-13,y-s/2,s,13);ctx.fillRect(x-ROAD/2-13,y+s/2-13,s,13);ctx.fillRect(x-s/2,y-ROAD/2-13,13,s);ctx.fillRect(x+s/2-13,y-ROAD/2-13,13,s);ctx.fillStyle='#d2c9ad';ctx.globalAlpha=.38;for(let k=-2;k<=2;k++){ctx.fillRect(x+k*22-1,y-s/2+25,2,34);ctx.fillRect(x-s/2+25,y+k*22-1,34,2)}ctx.globalAlpha=1;
 // asphalt cracks, patches, drain covers
 for(let i=0;i<9;i++){const px=x+Math.sin(i*12.7)*220,py=y+Math.cos(i*7.1)*220;ctx.strokeStyle=i%2?'#171d1f':'#515555';ctx.globalAlpha=.38;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.sin(i*3.1)*22,py+18+(i%5)*3);ctx.lineTo(px+Math.cos(i*2.3)*38,py+34+(i%4)*4);ctx.stroke()}ctx.globalAlpha=1;
}
function drawBuilding(b){const x=b.x-camera.x+W/2,y=b.y-camera.y+H/2,w=b.w,h=b.h,near=Math.hypot(b.x-player.x,b.y-player.y)<205;ctx.save();ctx.globalAlpha=1;
 // long soft cast shadow, walls and roof
 ctx.shadowColor='#080c0d';ctx.shadowBlur=22;ctx.shadowOffsetX=8;ctx.shadowOffsetY=16;ctx.fillStyle='#111719';rr(ctx,x-w/2,y-h/2,w,h,7);ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;
 ctx.fillStyle='#4b514e';ctx.fillRect(x-w/2+8,y-h/2+8,w,h);ctx.fillStyle=b.color;rr(ctx,x-w/2,y-h/2,w,h,6);
 const roof=ctx.createLinearGradient(x-w/2,y-h/2,x+w/2,y+h/2);roof.addColorStop(0,b.roof);roof.addColorStop(1,'#343c3b');ctx.fillStyle=roof;rr(ctx,x-w/2+7,y-h/2+7,w-14,h-14,4);
 // roof weathering and seams
 ctx.strokeStyle='#a5a394';ctx.globalAlpha=.18;ctx.lineWidth=1;for(let k=1;k<5;k++){ctx.beginPath();ctx.moveTo(x-w/2+12,y-h/2+k*h/5);ctx.lineTo(x+w/2-12,y-h/2+k*h/5);ctx.stroke()}ctx.globalAlpha=near?.22:1;
 // rooftop equipment
 ctx.fillStyle='#252d2d';rr(ctx,x-w*.25,y-h*.25,w*.22,h*.2,4);ctx.fillStyle='#77807a';rr(ctx,x+w*.16,y-h*.3,w*.19,h*.16,3);ctx.fillStyle='#252c2c';rr(ctx,x+w*.2,y+h*.12,w*.13,h*.2,3);
 ctx.strokeStyle='#9e9c8b';ctx.lineWidth=2;ctx.strokeRect(x-w/2+10,y-h/2+10,w-20,h-20);
 // windows and facade-side highlights
 for(let row=0;row<b.floors;row++)for(let col=0;col<4;col++){const wx=x-w/2+24+col*(w-48)/4,wy=y-h/2+24+row*23;ctx.fillStyle=(col+row)%4===0?'#9b7955':'#25383c';ctx.fillRect(wx,wy,13,9);ctx.fillStyle='#b8a27a';ctx.globalAlpha=.3;ctx.fillRect(wx+1,wy+1,2,7);ctx.globalAlpha=near?.22:1}
 ctx.restore()}
function drawCar(o){const x=o.x-camera.x+W/2,y=o.y-camera.y+H/2;ctx.save();ctx.translate(x,y);ctx.rotate(o.a);ctx.shadowColor='#0009';ctx.shadowBlur=12;ctx.shadowOffsetY=8;ctx.fillStyle='#171d1f';rr(ctx,-24,-42,48,84,12);ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;const g=ctx.createLinearGradient(-24,-30,24,30);g.addColorStop(0,o.color);g.addColorStop(.55,'#252e31');g.addColorStop(1,'#171c1d');ctx.fillStyle=g;rr(ctx,-22,-40,44,80,10);ctx.fillStyle='#1b2b30';rr(ctx,-17,-22,34,36,7);ctx.fillStyle='#667579';ctx.globalAlpha=.22;ctx.fillRect(-15,-18,30,3);ctx.globalAlpha=1;ctx.fillStyle='#111719';for(const sy of [-27,25])for(const sx of [-23,23])rr(ctx,sx-4,sy-8,8,16,3);ctx.fillStyle='#9b332e';ctx.fillRect(-15,34,8,3);ctx.fillRect(7,34,8,3);ctx.restore()}
function drawProp(p){const x=p.x-camera.x+W/2,y=p.y-camera.y+H/2;ctx.save();ctx.translate(x,y);if(p.type==='tree'){ctx.fillStyle='#292d27';ctx.beginPath();ctx.ellipse(4,8,25*p.size,22*p.size,0,0,Math.PI*2);ctx.fill();const g=ctx.createRadialGradient(-8,-10,3,0,0,28*p.size);g.addColorStop(0,'#718064');g.addColorStop(.55,'#435944');g.addColorStop(1,'#202f2b');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,24*p.size,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#89917a';ctx.globalAlpha=.24;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(Math.sin(p.seed*31+i*4)*10,Math.cos(p.seed*17+i*3)*10,6+(i%3)*3,0,Math.PI*2);ctx.stroke()}}else if(p.type==='lamp'){ctx.fillStyle='#151a1b';ctx.beginPath();ctx.arc(0,0,5,0,7);ctx.fill();ctx.strokeStyle='#858b83';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-19);ctx.stroke();ctx.fillStyle='#d3b88a';ctx.beginPath();ctx.arc(0,-19,4,0,7);ctx.fill()}else{ctx.fillStyle='#5b5042';ctx.rotate(p.seed*6);rr(ctx,-8,-5,17,11,2);ctx.fillStyle='#252a29';ctx.fillRect(-5,-4,9,2)}ctx.restore()}
function drawHuman(o,isPlayer=false){const x=o.x-camera.x+W/2,y=o.y-camera.y+H/2;ctx.save();ctx.translate(x,y);ctx.rotate(o.a);const s=isPlayer?1:1+(o.v===2?.18:o.v===1?-.05:0);ctx.scale(s,s);
 // shadow and boots
 ctx.fillStyle='#080b0bcc';ctx.beginPath();ctx.ellipse(2,7,17,23,0,0,7);ctx.fill();
 ctx.fillStyle='#171d1d';rr(ctx,-13,8,9,14,4);rr(ctx,4,8,9,14,4);
 // arms and jacket
 ctx.strokeStyle=isPlayer?'#343e3b':o.v===2?'#464a3e':'#50483d';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(-16,7);ctx.moveTo(10,-5);ctx.lineTo(16,7);ctx.stroke();
 const body=ctx.createLinearGradient(-13,-12,13,12);body.addColorStop(0,isPlayer?'#59645a':o.v===2?'#5c5a48':'#777866');body.addColorStop(.55,isPlayer?'#303c39':'#373b32');body.addColorStop(1,'#1c2525');ctx.fillStyle=body;rr(ctx,-12,-13,24,29,8);
 ctx.strokeStyle='#85857755';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(-7,8);ctx.moveTo(7,-8);ctx.lineTo(7,8);ctx.stroke();
 if(isPlayer){ctx.fillStyle='#66513b';rr(ctx,-9,-9,18,19,4);ctx.fillStyle='#887458';rr(ctx,-7,-7,14,5,2);ctx.fillStyle='#1d2829';rr(ctx,-7,-5,14,3,1)}
 // head, hair and face
 const skin=isPlayer?'#b18d72':o.v===2?'#8a8b70':'#858e79';ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(0,-17,8,9,0,0,7);ctx.fill();ctx.fillStyle=isPlayer?'#292b28':'#45463b';ctx.beginPath();ctx.ellipse(0,-22,8,5,0,Math.PI,7);ctx.fill();ctx.fillStyle='#c4b19a';ctx.globalAlpha=.25;ctx.fillRect(-5,-19,3,6);ctx.globalAlpha=1;
 if(!isPlayer){ctx.fillStyle='#9e352f';ctx.shadowColor='#a32b25';ctx.shadowBlur=8;ctx.fillRect(-4,-18,2,2);ctx.fillRect(3,-18,2,2);ctx.shadowBlur=0;ctx.fillStyle='#4c2824';ctx.fillRect(-4,-12,8,2)}
 // firearm
 if(isPlayer){ctx.fillStyle='#171d1e';rr(ctx,8,-2,5,15,2);ctx.fillStyle='#77817e';ctx.fillRect(9,-7,3,10);ctx.fillStyle='#e3b77b';ctx.fillRect(9,-10,3,3)}
 if(o.hit>0){ctx.strokeStyle='#e8b3a0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,22,0,7);ctx.stroke()}
 ctx.restore()}
function drawGround(){
 // Concrete city blocks first; roads and sidewalks are drawn as continuous grid lanes.
 ctx.fillStyle='#77776d';ctx.fillRect(0,0,W,H);
 const left=camera.x-W/2,top=camera.y-H/2;
 const gx0=Math.floor(left/BLOCK)-1,gx1=Math.ceil((left+W)/BLOCK)+1,gy0=Math.floor(top/BLOCK)-1,gy1=Math.ceil((top+H)/BLOCK)+1;
 // Block paving gives a visible parcel boundary around every building.
 ctx.strokeStyle='#a5a394';ctx.lineWidth=2;ctx.globalAlpha=.22;
 for(let gx=gx0;gx<=gx1;gx++)for(let gy=gy0;gy<=gy1;gy++){
  const x=(gx+.5)*BLOCK-camera.x+W/2,y=(gy+.5)*BLOCK-camera.y+H/2;
  ctx.strokeRect(x-ROAD/2-25,y-ROAD/2-25,BLOCK-ROAD+50,BLOCK-ROAD+50);
 }
 ctx.globalAlpha=1;
 // Asphalt lanes run continuously through the map.
 for(let k=gx0;k<=gx1;k++){
  const x=k*BLOCK-camera.x+W/2;
  ctx.fillStyle='#292f31';ctx.fillRect(x-ROAD/2,0,ROAD,H);
  ctx.fillStyle='#555a57';ctx.fillRect(x-ROAD/2-24,0,24,H);ctx.fillRect(x+ROAD/2,0,24,H);
  ctx.fillStyle='#d2c8a9';ctx.globalAlpha=.65;
  ctx.fillRect(x-1,0,2,H);
  ctx.globalAlpha=.8;
  for(let y=-((camera.y-H/2)%110);y<H;y+=110){ctx.fillRect(x-ROAD/2+10,y,2,34);ctx.fillRect(x+ROAD/2-12,y,2,34)}
  ctx.globalAlpha=1;
  ctx.strokeStyle='#151b1d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-ROAD/2,0);ctx.lineTo(x-ROAD/2,H);ctx.moveTo(x+ROAD/2,0);ctx.lineTo(x+ROAD/2,H);ctx.stroke();
 }
 for(let k=gy0;k<=gy1;k++){
  const y=k*BLOCK-camera.y+H/2;
  ctx.fillStyle='#292f31';ctx.fillRect(0,y-ROAD/2,W,ROAD);
  ctx.fillStyle='#555a57';ctx.fillRect(0,y-ROAD/2-24,W,24);ctx.fillRect(0,y+ROAD/2,W,24);
  ctx.fillStyle='#d2c8a9';ctx.globalAlpha=.65;ctx.fillRect(0,y-1,W,2);ctx.globalAlpha=.8;
  for(let x=-((camera.x-W/2)%110);x<W;x+=110){ctx.fillRect(x,y-ROAD/2+10,34,2);ctx.fillRect(x,y+ROAD/2-12,34,2)}
  ctx.globalAlpha=1;
  ctx.strokeStyle='#151b1d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y-ROAD/2);ctx.lineTo(W,y-ROAD/2);ctx.moveTo(0,y+ROAD/2);ctx.lineTo(W,y+ROAD/2);ctx.stroke();
 }
 // Crosswalk bars at intersections make junctions unmistakable.
 for(let gx=gx0;gx<=gx1;gx++)for(let gy=gy0;gy<=gy1;gy++){
  const x=gx*BLOCK-camera.x+W/2,y=gy*BLOCK-camera.y+H/2;
  ctx.fillStyle='#c9c4ad';ctx.globalAlpha=.58;
  for(let n=-3;n<=3;n++){ctx.fillRect(x+n*12-3,y-ROAD/2+5,6,23);ctx.fillRect(x+n*12-3,y+ROAD/2-28,6,23);ctx.fillRect(x-ROAD/2+5,y+n*12-3,23,6);ctx.fillRect(x+ROAD/2-28,y+n*12-3,23,6)}
  ctx.globalAlpha=1;
 }
 // Blood stains remain on the pavement.
 for(const b of blood){const x=b.x-camera.x+W/2,y=b.y-camera.y+H/2;ctx.fillStyle='#651e20';ctx.globalAlpha=.72;ctx.beginPath();ctx.ellipse(x,y,b.r,b.r*.6,-.3,0,7);ctx.fill();ctx.globalAlpha=1}
}
function draw(){ctx.setTransform(DPR,0,0,DPR,0,0);drawGround();const left=camera.x-W/2-150,right=camera.x+W/2+150,top=camera.y-H/2-150,bottom=camera.y+H/2+150;
 for(const b of buildings)if(b.x+b.w/2>left&&b.x-b.w/2<right&&b.y+b.h/2>top&&b.y-b.h/2<bottom)drawBuilding(b);
 for(const p of props)if(p.x>left&&p.x<right&&p.y>top&&p.y<bottom)drawProp(p);
 for(const c of cars)if(c.x>left-60&&c.x<right+60&&c.y>top-60&&c.y<bottom+60)drawCar(c);
 const actors=[...zombies.filter(z=>z.alive),player].sort((a,b)=>a.y-b.y);for(const a of actors)drawHuman(a,a===player);
 for(const t of tracers){ctx.strokeStyle='#ffd49a';ctx.globalAlpha=clamp(t.life/.09,0,1);ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(t.x-camera.x+W/2,t.y-camera.y+H/2);ctx.lineTo(t.ex-camera.x+W/2,t.ey-camera.y+H/2);ctx.stroke()}ctx.globalAlpha=1;
 for(const e of effects){const x=e.x-camera.x+W/2,y=e.y-camera.y+H/2;ctx.globalAlpha=clamp(e.life/.5,0,1);ctx.fillStyle=e.type==='muzzle'?'#ffcf7a':'#a52d32';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=e.type==='muzzle'?20:6;ctx.beginPath();ctx.arc(x,y,e.type==='muzzle'?5+Math.sin(elapsed*80)*2:3,0,7);ctx.fill()}ctx.shadowBlur=0;ctx.globalAlpha=1;
 // cinematic but readable edge falloff
 const v=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.24,W/2,H/2,Math.max(W,H)*.72);v.addColorStop(0,'#07101400');v.addColorStop(1,'#05090b66');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
}
function update(dt){elapsed+=dt;shotCD=Math.max(0,shotCD-dt);if(msgTimer>0){msgTimer-=dt;if(msgTimer<=0)$('message').style.opacity=0}if(!started||dead)return;
 if(firePointer!==null&&shotCD<=0)shoot();if(reloadTimer>0&&(reloadTimer-=dt)<=0){const n=Math.min(12-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;ammoUI();message('READY')}
 player.inv=Math.max(0,player.inv-dt);const mx=clamp(moveX+(keys.KeyD?1:0)-(keys.KeyA?1:0),-1,1),my=clamp(moveY+(keys.KeyS?1:0)-(keys.KeyW?1:0),-1,1);let vx=mx,vy=my;if(Math.hypot(vx,vy)>1){const n=Math.hypot(vx,vy);vx/=n;vy/=n}
 const moving=Math.hypot(vx,vy)>.025;if(moving){moveActor(player,vx*260*dt,vy*260*dt,ACTOR_RADIUS);player.a=Math.atan2(vx,-vy);mouseAim=false;player.walk+=dt*12}
 player.x=clamp(player.x,-HALF+70,HALF-70);player.y=clamp(player.y,-HALF+70,HALF-70);
 for(const z of zombies){if(!z.alive)continue;const dx=player.x-z.x,dy=player.y-z.y,d=Math.hypot(dx,dy);if(d>34){moveActor(z,dx/d*z.speed*dt,dy/d*z.speed*dt,12);z.a=Math.atan2(dx,-dy);z.walk+=dt*8}else if(player.inv<=0){player.hp=Math.max(0,player.hp-9);player.inv=.42;$('healthfill').style.width=player.hp+'%';if(!player.hp){dead=true;message('YOU HAVE BEEN OVERRUN');$('objective').querySelector('span').textContent='Signal lost. Refresh to restart.'}}z.hit=Math.max(0,z.hit-dt)}
 for(const e of effects){e.life-=dt;if(e.vx){e.x+=e.vx*dt;e.y+=e.vy*dt;e.vx*=.96;e.vy*=.96}}for(let i=effects.length-1;i>=0;i--)if(effects[i].life<=0)effects.splice(i,1);for(const t of tracers)t.life-=dt;for(let i=tracers.length-1;i>=0;i--)if(tracers[i].life<=0)tracers.splice(i,1);
 camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
 const left=zombies.filter(z=>z.alive).length;$('threat').textContent=left>10?'CRITICAL':left>5?'HIGH':left?'LOW':'CLEAR';
}
function frame(now){const dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.__deadZoneReady=true;
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
