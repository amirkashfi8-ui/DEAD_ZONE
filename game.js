import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';
const $=id=>document.getElementById(id),scene=new THREE.Scene();
scene.background=new THREE.Color(0x45545a);scene.fog=new THREE.FogExp2(0x45545a,.0065);
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,240);
const isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||innerWidth<760;
const renderer=new THREE.WebGLRenderer({antialias:!isMobile,powerPreference:'high-performance',stencil:false,depth:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1:1.25));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=!isMobile;renderer.shadowMap.type=THREE.BasicShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.42;$('game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdce9ed,0x3c3931,2.0));
scene.add(new THREE.AmbientLight(0x87969a,.42));
const sun=new THREE.DirectionalLight(0xffdfbd,2.8);sun.position.set(-18,28,14);sun.castShadow=!isMobile;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-38;sun.shadow.camera.right=38;sun.shadow.camera.top=38;sun.shadow.camera.bottom=-38;sun.shadow.bias=-.00025;scene.add(sun);
const fill=new THREE.DirectionalLight(0x718a99,.72);fill.position.set(18,12,-18);scene.add(fill);
const alarm=new THREE.PointLight(0xb72d34,28,22,2);alarm.position.set(-8,4,-5);scene.add(alarm);
const mat=(c,r=.82,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={road:mat(0x171d20,.96),concrete:mat(0x343b3c),dark:mat(0x101719),cloth:mat(0x303b3c),skin:mat(0x9a927f),rust:mat(0x573b35),glass:new THREE.MeshStandardMaterial({color:0x26373c,emissive:0x172b32,roughness:.3}),metal:mat(0x657176,.38,.7),armor:mat(0x20292b,.7,.18),strap:mat(0x665746),wound:mat(0x5b2024,.92),zskin:mat(0x68705f),zcloth:mat(0x35312e),pants:mat(0x292d2a),blood:mat(0x741d24,.65)};
function makeSurface(base,kind){
 const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,512,512);
 let seed=kind==='road'?47:kind==='wall'?91:137;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const count=kind==='road'?6500:4200;
 for(let i=0;i<count;i++){const q=rnd(),px=rnd()*512,py=rnd()*512,z=1+rnd()*(kind==='road'?3:5);x.globalAlpha=.04+rnd()*.16;x.fillStyle=q>.5?'#e1d8c8':'#090d0e';x.fillRect(px,py,z,z)}
 if(kind==='wall'){x.globalAlpha=.2;x.strokeStyle='#151b1c';x.lineWidth=2;for(let y=42;y<512;y+=86){x.beginPath();x.moveTo(0,y);x.lineTo(512,y+(rnd()-.5)*8);x.stroke()}for(let i=0;i<20;i++){x.globalAlpha=.12;x.fillStyle='#101617';x.fillRect(rnd()*512,rnd()*512,20+rnd()*65,2)}}
 if(kind==='road'){x.globalAlpha=.2;x.strokeStyle='#090d0e';for(let i=0;i<30;i++){const px=rnd()*512,py=rnd()*512;x.beginPath();x.moveTo(px,py);x.lineTo(px+(rnd()-.5)*70,py+18+rnd()*60);x.stroke()}}
 x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=4;return t;
}
M.road.map=makeSurface('#343a3b','road');M.road.color.set(0xffffff);
M.concrete.map=makeSurface('#77746b','wall');M.concrete.color.set(0xffffff);
M.cloth.map=makeSurface('#444a45','cloth');M.cloth.color.set(0xffffff);
M.zcloth.map=makeSurface('#49443c','cloth');M.zcloth.color.set(0xffffff);

function mesh(p,g,m,pos=[0,0,0],rot=[0,0,0]){const o=new THREE.Mesh(g,m);o.position.set(...pos);o.rotation.set(...rot);o.castShadow=false;o.receiveShadow=false;p.add(o);return o}
function box(p,pos,size,m,rot=[0,0,0]){return mesh(p,new THREE.BoxGeometry(...size),m,pos,rot)}
function cap(p,pos,r,l,m,rot=[0,0,0]){return mesh(p,new THREE.CapsuleGeometry(r,l,5,10),m,pos,rot)}
function ball(p,pos,r,m,scale=[1,1,1]){const o=mesh(p,new THREE.SphereGeometry(r,18,14),m,pos);o.scale.set(...scale);return o}
// --- DISTRICT 01: weathered urban street set ---
const floor=mesh(scene,new THREE.PlaneGeometry(150,150),M.road,[0,-.08,0],[-Math.PI/2,0,0]);floor.receiveShadow=true;
const sidewalkMat=mat(0x77766f,.96),curbMat=mat(0x9b988e),markMat=new THREE.MeshStandardMaterial({color:0xb8b8a8,roughness:.9,transparent:true,opacity:.48});
const asphaltPatch=mat(0x252b2c),brick=mat(0x625e55),trim=mat(0x292f30),signRed=mat(0x783c36),signBlue=mat(0x354c55),glassLit=new THREE.MeshStandardMaterial({color:0x52636a,emissive:0x26373a,roughness:.32}),wood=mat(0x5a4938),leafMats=[mat(0x394b3c),mat(0x465541),mat(0x536047)];
for(const side of [-1,1]){
 box(scene,[side*13.15,.02,0],[3.1,.22,112],sidewalkMat);
 box(scene,[side*11.65,.15,0],[.22,.3,112],curbMat);
 for(let z=-52;z<54;z+=3.2)box(scene,[side*13.15,.137,z],[3.05,.035,.055],trim);
}
for(const x of [-4.2,4.2])for(let z=-52;z<54;z+=8)box(scene,[x,.003,z],[.12,.012,3.8],markMat);
for(let z=-48;z<52;z+=13){box(scene,[0,.004,z],[.22,.014,5.5],markMat)}
// Fine asphalt repairs and manholes
for(let i=0;i<24;i++){const x=(Math.random()-.5)*18,z=(Math.random()-.5)*100;const p=mesh(scene,new THREE.CircleGeometry(.35+Math.random()*.55,18),asphaltPatch,[x,-.068,z],[-Math.PI/2,0,0]);p.scale.y=.5+Math.random()*.8}
for(const z of [-38,-8,22,47]){const cover=mesh(scene,new THREE.CircleGeometry(.34,24),M.metal,[2.1,-.061,z],[-Math.PI/2,0,0]);const ring=mesh(scene,new THREE.RingGeometry(.29,.36,24),trim,[2.1,-.058,z],[-Math.PI/2,0,0]);}
const buildings=[];
function makeBuilding(side,index){
 const x=side*(15.1+(index%3)*.65),z=-46+index*7.1,h=7.5+((index*7)%5)*1.45,w=5.9+(index%3)*.65,depth=5.8,g=new THREE.Group();scene.add(g);buildings.push(g);
 const facade=[mat(0x77766e),mat(0x77706a),mat(0x626b69),mat(0x827b6e),mat(0x656765)][(index+side+5)%5];
 box(g,[0,h/2,0],[w,h,depth],facade);
 box(g,[0,h+.08,0],[w+.28,.2,depth+.22],trim);
 box(g,[0,.16,depth/2+.03],[w,.32,.16],brick);
 // corner pilasters and floor bands
 for(const xx of [-w/2+.13,w/2-.13])box(g,[xx,h/2,depth/2+.055],[.18,h,.14],brick);
 for(let y=2.9;y<h-1;y+=2.65)box(g,[0,y,depth/2+.07],[w-.12,.1,.16],trim);
 const floors=Math.floor((h-1.6)/2.45);
 for(let row=0;row<floors;row++)for(let col=0;col<2;col++){
  const wx=(col-.5)*w*.48,wy=1.35+row*2.45,ww=.92,wh=1.12;
  box(g,[wx,wy,depth/2+.16],[ww,wh,.055],(row+col+index)%4===0?glassLit:M.glass);
  box(g,[wx,wy,depth/2+.195],[.045,wh,.035],M.metal);
  box(g,[wx,wy,depth/2+.2],[ww,.045,.035],M.metal);
 }
 // street-level shop or boarded entrance
 const shop=index%4!==1;
 box(g,[0,1.05,depth/2+.12],[1.55,2.0,.16],M.dark);
 box(g,[0,1.1,depth/2+.22],[1.22,1.68,.035],shop?glassLit:wood);
 if(!shop)for(let k=0;k<5;k++)box(g,[-.5+k*.25,1.08,depth/2+.26],[.035,1.55,.025],trim);
 box(g,[0,2.25,depth/2+.17],[w*.84,.48,.2],index%2?signBlue:signRed);
 // unreadable, atmospheric sign lettering represented by bright slats
 for(let k=0;k<3;k++)box(g,[-.72+k*.34,2.25,depth/2+.285],[.19,.045,.025],mat(0xb9b5a5));
 // air-conditioning units and drain pipes
 for(const xx of [-w*.34,w*.34]){
  box(g,[xx,3.25,depth/2+.28],[.72,.42,.42],M.metal);
  box(g,[xx,3.25,depth/2+.51],[.48,.23,.025],trim);
  const pipe=mesh(g,new THREE.CylinderGeometry(.045,.045,h,8),M.metal,[xx>0?w/2-.12:-w/2+.12,h/2,depth/2+.18]);pipe.castShadow=true;
 }
 // rooftop clutter: water tank, vent and low parapet
 for(const xx of [-w/2+.12,w/2-.12])box(g,[xx,h+.28,0],[.18,.48,depth],brick);
 const tank=mesh(g,new THREE.CylinderGeometry(.55,.58,.9,12),M.metal,[w*.22,h+.72,-.55]);tank.castShadow=true;
 box(g,[-w*.23,h+.42,-.45],[.8,.65,.8],trim);
 for(let k=0;k<3;k++){const vent=mesh(g,new THREE.CylinderGeometry(.12,.18,.65,8),M.dark,[-w*.3+k*.32,h+.62,1]);vent.castShadow=true}
 g.position.set(x,0,z);
}
for(const side of [-1,1])for(let i=0;i<14;i++)makeBuilding(side,i);
// street lamps, poles, bins and benches
for(const side of [-1,1])for(let i=0;i<8;i++){
 const z=-43+i*12.3,x=side*10.9;
 const pole=mesh(scene,new THREE.CylinderGeometry(.055,.085,5.2,8),M.metal,[x,2.6,z]);pole.castShadow=true;
 const arm=mesh(scene,new THREE.CylinderGeometry(.045,.045,1.35,7),M.metal,[x-side*.58,5.08,z],[0,0,side*Math.PI/2]); 
 box(scene,[x-side*.95,5.02,z],[.55,.16,.28],trim);
 const lampMat=new THREE.MeshBasicMaterial({color:i%2===0?0xc8a77a:0x555b58});box(scene,[x-side*.95,4.8,z],[.28,.045,.16],lampMat);
}
for(let i=0;i<10;i++){
 const side=i%2?1:-1,z=-42+Math.floor(i/2)*17,x=side*(10.3+Math.random()*.7);
 const bin=new THREE.Group();scene.add(bin);box(bin,[0,.48,0],[.72,.95,.62],i%3?trim:signBlue);box(bin,[0,.98,0],[.78,.1,.68],M.metal);box(bin,[0,.83,.33],[.25,.12,.025],M.dark);bin.position.set(x,0,z);
 if(i%3===0){const bench=new THREE.Group();scene.add(bench);for(let k=0;k<3;k++)box(bench,[0,.48+k*.12,0],[1.5,.08,.48],wood);for(const xx of [-.58,.58])box(bench,[xx,.24,0],[.09,.48,.42],M.metal);bench.position.set(-side*1.1,.0,z+2.1)}
}
// Abandoned cars: curved body, glass, bumpers, wheels and rust damage
function wreck(x,z,rot=0,color=0x555a55){
 const car=new THREE.Group(),body=mat(color,.72),rubber=mat(0x171a1b,.98),windowM=new THREE.MeshStandardMaterial({color:0x26383c,roughness:.25,metalness:.25});
 mesh(car,new THREE.BoxGeometry(2.15,.58,4.15),body,[0,.66,0]);
 mesh(car,new THREE.BoxGeometry(1.72,.68,2.05),body,[0,1.18,-.12]);
 mesh(car,new THREE.BoxGeometry(1.58,.48,1.8),windowM,[0,1.24,-.1]);
 for(const xx of [-1.03,1.03])for(const zz of [-1.35,1.35]){
  const wheel=mesh(car,new THREE.CylinderGeometry(.39,.39,.2,14),rubber,[xx,.4,zz],[0,0,Math.PI/2]);wheel.castShadow=true;
  mesh(car,new THREE.CylinderGeometry(.19,.19,.205,12),M.metal,[xx*1.01,.4,zz],[0,0,Math.PI/2]);
 }
 box(car,[0,.53,2.12],[2.12,.16,.13],M.metal);box(car,[0,.54,-2.12],[2.12,.16,.13],M.metal);
 for(const xx of [-.72,.72]){box(car,[xx,.81,2.08],[.28,.16,.05],mat(0x8c332b));box(car,[xx,1.03,-1.12],[.5,.09,.04],trim)}
 // broken windshield and open hood detail
 box(car,[.25,1.48,-.1],[.48,.025,.78],mat(0x111719),[.12,0,.24]);
 const dent=mesh(car,new THREE.SphereGeometry(.48,10,8),mat(0x292e2d),[.5,.83,.72]);dent.scale.set(1,.24,.75);
 car.position.set(x,0,z);car.rotation.y=rot;scene.add(car);
}
wreck(-5.8,-19,.23,0x59605a);wreck(6.7,14,-.38,0x555c60);wreck(-7.3,39,.18,0x665c50);
// trees and planters along the sidewalks
for(const side of [-1,1])for(let i=0;i<7;i++){
 const x=side*12.15,z=-39+i*14.2;
 const trunk=mesh(scene,new THREE.CylinderGeometry(.17,.24,2.3,7),wood,[x,1.15,z]);trunk.castShadow=true;
 for(let k=0;k<3;k++){const crown=mesh(scene,new THREE.IcosahedronGeometry(1.05+Math.random()*.28,0),leafMats[(i+k)%3],[x+(Math.random()-.5)*.8,2.85+Math.random()*.55,z+(Math.random()-.5)*.8]);crown.scale.set(1.1,.95,1);crown.castShadow=true}
 box(scene,[x,.2,z],[1.55,.38,1.55],brick);
}
// loose rubble, paper, broken boards and oil/blood stains
for(let i=0;i<(isMobile?28:40);i++){
 const x=(Math.random()-.5)*25,z=(Math.random()-.5)*100,kind=i%4;
 const item=kind===0?mesh(scene,new THREE.DodecahedronGeometry(.18+Math.random()*.22,0),i%8?M.rust:M.concrete,[x,.12,z]):box(scene,[x,.08,z],[.18+Math.random()*.48,.12,.22+Math.random()*.5],kind===1?wood:kind===2?M.concrete:M.dark);
 item.rotation.y=Math.random()*Math.PI;item.rotation.x=(Math.random()-.5)*.2;
}
for(let i=0;i<12;i++){const stain=mesh(scene,new THREE.CircleGeometry(.28+Math.random()*.48,20),M.blood,[(Math.random()-.5)*23,.006,(Math.random()-.5)*88],[-Math.PI/2,0,0]);stain.scale.y=.42+Math.random()*.5}
function human(type='player',variant=0){
 const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
 const infected=type==='zombie';
 const skin=infected?(variant===2?mat(0x77705e):mat(0x727968)):mat(0x9b8978);
 const shirt=infected?(variant===1?mat(0x343a31):mat(0x51483e)):mat(0x343d3d);
 const trousers=infected?mat(0x302f2b):mat(0x343638);
 const boot=mat(0x191f20),seam=mat(0x59605a),leather=mat(0x514638);
 const torso=cap(rig,[0,1.06,0],.265,.55,shirt);torso.scale.set(1.02,1.08,.82);
 ball(rig,[0,1.13,.018],.245,shirt,[1,.88,.79]);
 // Neck, natural head silhouette and facial planes
 cap(rig,[0,1.43,0],.09,.16,skin);
 const head=ball(rig,[0,1.72,.015],.215,skin,[.88,1.04,.9]);
 head.rotation.z=infected?(variant===1?-.22:.1):-.025;
 ball(rig,[0,1.61,.14],.13,skin,[.9,.55,.72]);
 for(const side of [-1,1])ball(rig,[side*.19,1.73,.005],.055,skin,[.55,.8,.55]);
 if(infected){
  const eyeMat=new THREE.MeshStandardMaterial({color:0xb84b3e,emissive:0x45100d,emissiveIntensity:.7,roughness:.4});
  for(const side of [-1,1])ball(rig,[side*.082,1.755,.196],.025,eyeMat,[1,.8,.55]);
  ball(rig,[-.11,1.83,.13],.075,mat(0x625f50),[.8,.45,.65]);
  ball(rig,[.14,1.63,.19],.07,M.wound,[1,.55,.22]);
  ball(rig,[-.18,1.19,.18],.095,M.wound,[.8,1,.2]);
  ball(rig,[.13,.98,.18],.07,M.wound,[1,.5,.2]);
  // Torn collar and uneven, slumped shoulders
  cap(rig,[-.13,1.36,0],.12,.25,shirt,[0,0,.38]);
  if(variant===2){const bulk=cap(rig,[0,1.04,-.015],.32,.56,mat(0x45473e));bulk.scale.set(1.18,1.1,.9)}
 }else{
  // Civilian survivor layers: worn jacket, fabric hood and compact field pack
  cap(rig,[0,1.39,-.015],.145,.2,shirt);
  const pack=cap(rig,[0,1.13,-.245],.19,.43,leather);pack.scale.set(1.1,1,.65);
  ball(rig,[0,1.34,-.32],.15,leather,[1,.72,.55]);
  cap(rig,[0,.78,.015],.235,.12,leather,[0,0,Math.PI/2]);
  for(const side of [-1,1]){
   cap(rig,[side*.16,1.15,.12],.045,.34,leather,[0,0,side*.12]);
   ball(rig,[side*.2,1.26,.105],.065,seam,[1,.65,.5]);
  }
  // Hood edge and fabric folds
  const hood=mesh(rig,new THREE.TorusGeometry(.17,.035,7,18,Math.PI),shirt,[0,1.78,-.04],[Math.PI/2,0,0]);
  hood.scale.set(1,.92,1);
  ball(rig,[.17,1.04,.19],.055,leather,[.65,1,.3]);
 }
 const arms=[],legs=[];let rightElbow=null;
 for(const side of [-1,1]){
  const shoulder=new THREE.Group();shoulder.position.set(side*.31,1.29,0);rig.add(shoulder);
  const upper=cap(shoulder,[0,-.18,0],.105,.28,shirt,[0,0,side*-.1]);upper.scale.set(1,1,.96);
  ball(shoulder,[side*.012,-.34,.012],.088,shirt);
  const elbow=new THREE.Group();elbow.position.set(0,-.36,.025);shoulder.add(elbow);
  cap(elbow,[0,-.12,.018],.078,.22,infected?skin:shirt);
  ball(elbow,[0,-.245,.04],.071,skin);
  ball(elbow,[0,-.3,.085],.067,skin,[.9,.8,.9]);
  arms.push({shoulder,elbow,side});if(side===1)rightElbow=elbow;
  const hip=new THREE.Group();hip.position.set(side*.145,.68,0);rig.add(hip);
  cap(hip,[0,-.2,0],.112,.34,trousers);
  ball(hip,[0,-.37,.012],.096,trousers);
  const knee=new THREE.Group();knee.position.set(0,-.39,.015);hip.add(knee);
  cap(knee,[0,-.12,0],.082,.2,trousers);
  ball(knee,[0,-.245,.075],.09,boot,[.9,.7,1.2]);
  const bootToe=ball(knee,[0,-.27,.14],.085,boot,[1,.7,1.35]);
  legs.push({hip,knee,side});
 }
 if(!infected){
  // Compact, believable sidearm held close to the body
  const gun=new THREE.Group();gun.position.set(0,-.27,.13);rightElbow.add(gun);
  box(gun,[0,0,.105],[.075,.085,.29],M.dark);
  box(gun,[0,-.075,.015],[.065,.16,.075],M.metal,[.12,0,0]);
  box(gun,[0,.052,.09],[.09,.025,.12],M.metal);
  box(gun,[0,.008,.255],[.035,.035,.075],M.metal);
  const flash=ball(gun,[0,.008,.31],.03,new THREE.MeshBasicMaterial({color:0xffc77d}),[.7,.7,.7]);flash.visible=false;
  root.userData.flash=flash;root.userData.gun=gun;
 }
 root.traverse(o=>{if(o.isMesh)o.castShadow=!isMobile});
 root.userData={...root.userData,rig,arms,legs,phase:Math.random()*6,type,variant};
 if(infected){root.scale.setScalar(variant===2?1.12:variant===1?.94:1);root.rotation.z=variant===1?-.035:0}
 return root;
}
const player=human('player');player.position.set(0,0,4);scene.add(player);
const zombies=[];function spawn(x,z,v=0){const zed=human('zombie',v);zed.position.set(x,0,z);zed.userData.hp=v===2?5:3;zed.userData.speed=v===1?1.55:v===2?.78:1.08;zed.userData.alive=true;scene.add(zed);zombies.push(zed);return zed}
for(let i=0;i<12;i++){const a=Math.random()*Math.PI*2,r=12+Math.random()*13;spawn(Math.cos(a)*r,Math.sin(a)*r,i%7===0?2:i%3===0?1:0)}
const rainCount=isMobile?140:300,rainGeo=new THREE.BufferGeometry(),rainPos=new Float32Array(rainCount*3);for(let i=0;i<rainCount;i++){rainPos[i*3]=(Math.random()-.5)*72;rainPos[i*3+1]=Math.random()*16;rainPos[i*3+2]=(Math.random()-.5)*90}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0x8aa6b2,size:.055,transparent:true,opacity:.38}));scene.add(rain);
const effects=[];function particles(pos,color,count=10,speed=2){for(let i=0;i<count;i++){const p=mesh(scene,new THREE.SphereGeometry(.025+Math.random()*.035,7,6),new THREE.MeshBasicMaterial({color}),pos.toArray());p.userData={vel:new THREE.Vector3((Math.random()-.5)*speed,Math.random()*speed,(Math.random()-.5)*speed),life:.35+Math.random()*.35};effects.push(p)}}
function tracer(from,to){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([from,to]),new THREE.LineBasicMaterial({color:0xffd49a,transparent:true,opacity:.95}));scene.add(line);effects.push(Object.assign(line,{userData:{life:.085,vel:null}}))}
let kills=0,health=100,ammo=12,reserve=48,started=false,dead=false,shotCD=0,invuln=0,reloadTimer=0,moveX=0,moveY=0,mouseAim=false,mouseDir=new THREE.Vector3(0,0,-1);
const keys={},clock=new THREE.Clock(),raycaster=new THREE.Raycaster(),cameraTarget=new THREE.Vector3(),cameraOffset=new THREE.Vector3(15,18,18);
function updateAmmo(){$('ammoCount').innerHTML=ammo+' <span class="muted">/ '+reserve+'</span>'}
let msgTimer;function message(s){$('message').textContent=s;$('message').style.opacity=1;clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('message').style.opacity=0,1050)}
function alive(){return zombies.filter(z=>z.userData.alive)}
function nearest(){let best=null,dmin=Infinity;for(const z of zombies)if(z.userData.alive){const d=z.position.distanceTo(player.position);if(d<dmin){dmin=d;best=z}}return best}
function basis(){const f=new THREE.Vector3(cameraTarget.x-camera.position.x,0,cameraTarget.z-camera.position.z).normalize();return {f,r:new THREE.Vector3(-f.z,0,f.x).normalize()}}
function aimDir(){if(mouseAim)return mouseDir.clone();return new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y)).normalize()}
function reload(){if(!started||dead||reloadTimer>0||ammo>=12||reserve<=0)return;reloadTimer=1.05;message('RELOADING')}
function shoot(){if(!started||dead||shotCD>0||reloadTimer>0)return;if(ammo<=0){message('MAGAZINE EMPTY');return}ammo--;shotCD=.22;updateAmmo();const dir=aimDir().normalize(),origin=player.position.clone().add(new THREE.Vector3(0,1.02,0)).add(dir.clone().multiplyScalar(.62));const flash=player.userData.flash;if(flash){flash.visible=true;setTimeout(()=>flash.visible=false,55)}let target=null,best=25;for(const z of zombies){if(!z.userData.alive)continue;const center=z.position.clone().add(new THREE.Vector3(0,1.05,0)),delta=center.clone().sub(origin),along=delta.dot(dir);if(along<0||along>25)continue;const lateral=origin.clone().add(dir.clone().multiplyScalar(along)).distanceTo(center);if(lateral<1.05&&along<best){best=along;target=z}}const end=target?target.position.clone().add(new THREE.Vector3(0,1.05,0)):origin.clone().add(dir.clone().multiplyScalar(25));tracer(origin,end);particles(origin,0xffbd70,3,1.1);if(target){target.userData.hp--;particles(end,0x9b2029,14,2.6);const stain=mesh(scene,new THREE.CircleGeometry(.14,12),M.blood,[target.position.x,.008,target.position.z],[-Math.PI/2,0,0]);stain.scale.y=.55;if(target.userData.hp<=0){target.userData.alive=false;particles(target.position.clone().add(new THREE.Vector3(0,.8,0)),0x741d24,20,3.2);target.rotation.z=.92;target.rotation.x=.22;target.position.y=-.16;target.userData.corpse=true;kills++;$('kills').textContent=String(kills).padStart(2,'0');/* corpse remains in the world */}}}
$('reload').addEventListener('pointerdown',e=>{e.preventDefault();reload()});
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'){e.preventDefault();shoot()}if(e.code==='KeyR')reload()});addEventListener('keyup',e=>keys[e.code]=false);
function bindStick(baseId,nubId,fn){const base=$(baseId),nub=$(nubId);let pid=null;function set(e){const r=base.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,rad=r.width*.35,len=Math.hypot(dx,dy),s=len>rad?rad/len:1;let x=dx/rad*s,y=dy/rad*s;const mag=Math.hypot(x,y),dead=.12;if(mag<dead){x=0;y=0}else{const scaled=(mag-dead)/(1-dead)/mag;x*=scaled;y*=scaled}nub.style.left=(50+x*35)+'%';nub.style.top=(50+y*35)+'%';fn(x,y)}base.addEventListener('pointerdown',e=>{if(pid!==null)return;e.preventDefault();pid=e.pointerId;base.setPointerCapture(pid);set(e)});base.addEventListener('pointermove',e=>{if(e.pointerId===pid)set(e)});function up(e){if(e.pointerId!==pid)return;pid=null;nub.style.left='50%';nub.style.top='50%';fn(0,0)}base.addEventListener('pointerup',up);base.addEventListener('pointercancel',up);base.addEventListener('lostpointercapture',up)}
bindStick('movestick','movenub',(x,y)=>{moveX=x;moveY=y});
let firePointer=null;const fireButton=$('fire');fireButton.addEventListener('pointerdown',e=>{if(firePointer!==null)return;e.preventDefault();firePointer=e.pointerId;fireButton.setPointerCapture(firePointer);mouseAim=false;shoot()});function stopTouchFire(e){if(e.pointerId===firePointer)firePointer=null}fireButton.addEventListener('pointerup',stopTouchFire);fireButton.addEventListener('pointercancel',stopTouchFire);fireButton.addEventListener('lostpointercapture',()=>{firePointer=null});
function mouseAimAt(e){const r=renderer.domElement.getBoundingClientRect(),ndc=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(ndc,camera);const p=new THREE.Vector3();if(raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),p)){mouseDir.copy(p.sub(player.position).setY(0).normalize());mouseAim=true}}
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')mouseAimAt(e)});renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons)mouseAimAt(e)});
$('play').addEventListener('click',()=>{started=true;$('start').style.display='none';message('STAY ALERT')});
function animateHuman(c,t,walking,isPlayer=false){const swing=walking?Math.sin(t*8+c.userData.phase):0;c.userData.legs.forEach(({hip,knee},i)=>{const s=i===0?-1:1;hip.rotation.x=swing*s*.62;knee.rotation.x=Math.max(0,-swing*s)*.55});c.userData.arms.forEach(({shoulder,elbow,side})=>{if(isPlayer){shoulder.rotation.x=-.48+(walking?Math.sin(t*8+(side<0?Math.PI:0))*.12:0);shoulder.rotation.z=side*.12;elbow.rotation.x=-.42}else{shoulder.rotation.x=-.5+swing*(side<0?-.22:.22);shoulder.rotation.z=side*.12;elbow.rotation.x=-.18}})}
function update(dt,t){if(!started||dead)return;shotCD=Math.max(0,shotCD-dt);if(firePointer!==null&&shotCD<=0)shoot();invuln=Math.max(0,invuln-dt);if(reloadTimer>0&&((reloadTimer-=dt)<=0)){const n=Math.min(12-ammo,reserve);ammo+=n;reserve-=n;updateAmmo();message('READY')}
 const {f,r}=basis(),mx=THREE.MathUtils.clamp(moveX+(keys.KeyD?1:0)-(keys.KeyA?1:0),-1,1),my=THREE.MathUtils.clamp(moveY+(keys.KeyS?1:0)-(keys.KeyW?1:0),-1,1),move=r.multiplyScalar(mx).add(f.multiplyScalar(-my));if(move.lengthSq()>1)move.normalize();const walking=move.lengthSq()>.025;player.position.addScaledVector(move,4.2*dt);player.position.x=THREE.MathUtils.clamp(player.position.x,-11.5,11.5);player.position.z=THREE.MathUtils.clamp(player.position.z,-45,45);if(walking){player.rotation.y=Math.atan2(move.x,move.z);mouseAim=false}animateHuman(player,t,walking,true);
 for(const z of zombies){if(!z.userData.alive)continue;const d=player.position.clone().sub(z.position),dist=d.length();if(dist>.92){d.y=0;d.normalize();z.position.addScaledVector(d,z.userData.speed*dt);z.rotation.y=Math.atan2(d.x,d.z);animateHuman(z,t,true)}else if(invuln<=0){health=Math.max(0,health-9);invuln=.42;$('healthfill').style.width=health+'%';if(!health){dead=true;message('YOU HAVE BEEN OVERRUN');$('objective').querySelector('span').textContent='Signal lost. Refresh to restart.'}}}
 cameraTarget.lerp(player.position,.16);camera.position.lerp(cameraTarget.clone().add(cameraOffset),1-Math.pow(.001,dt));camera.lookAt(cameraTarget.x,.45,cameraTarget.z);
 for(const b of buildings)b.visible=true;const rayDelta=player.position.clone().add(new THREE.Vector3(0,1.15,0)).sub(camera.position),ray=new THREE.Raycaster(camera.position,rayDelta.clone().normalize(),0,rayDelta.length()),blockers=ray.intersectObjects(buildings,true),occluded=new Set();for(const hit of blockers){let n=hit.object;while(n.parent&&!buildings.includes(n))n=n.parent;if(buildings.includes(n))occluded.add(n)}for(const b of occluded)b.visible=false;
 for(let i=effects.length-1;i>=0;i--){const p=effects[i];p.userData.life-=dt;if(p.userData.vel){p.position.addScaledVector(p.userData.vel,dt);p.userData.vel.y-=5.5*dt}if(p.userData.life<=0){scene.remove(p);p.geometry.dispose();p.material.dispose();effects.splice(i,1)}}
 const remaining=alive().length;$('threat').textContent=remaining>8?'CRITICAL':remaining>4?'HIGH':remaining?'LOW':'CLEAR';const a=rain.geometry.attributes.position.array;for(let i=0;i<rainCount;i++){a[i*3+1]-=10*dt;if(a[i*3+1]<0){a[i*3+1]=15;a[i*3]=(Math.random()-.5)*72;a[i*3+2]=(Math.random()-.5)*90}}rain.geometry.attributes.position.needsUpdate=true;alarm.intensity=25+Math.sin(t*2)*4}
camera.position.copy(cameraOffset);camera.lookAt(0,0,0);
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);update(dt,clock.elapsedTime);renderer.render(scene,camera)}frame();
window.__deadZoneReady=true;
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))});
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
