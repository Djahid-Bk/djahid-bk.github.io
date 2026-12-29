import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const stage=document.getElementById('stage'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;stage.append(R.domElement);
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(28,1,.1,80);
const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.55;
const sun=new THREE.DirectionalLight('#fff3df',2.3);sun.position.set(5,9,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=6;sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-5});S.add(sun);
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,...o});
const white=M('#ffffff',{roughness:.32}),wood=M('#f2c48d'),teal=M('#35b5a9',{roughness:.85}),teal2=M('#2aa196',{roughness:.85}),floor=M('#e6f1ee',{roughness:.8}),dark=M('#143433',{roughness:.25}),leaf=M('#3f9d5a'),clay=M('#ff8a65');
const add=(g,m,x,y,z,p=S)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,r=.06)=>new RoundedBoxGeometry(w,h,d,5,r);
// room
add(box(10.4,.3,7,.12),floor,0,-.15,.3);
add(box(10.4,5,.3,.1),teal,0,2.35,-3.2).castShadow=false;
add(box(.3,5,7,.1),teal2,-5.2,2.35,.3).castShadow=false;
add(box(10,.16,.1,.04),white,.1,.08,-3);
add(new THREE.CylinderGeometry(1.9,1.9,.04,64),M('#ffd98a',{roughness:.95}),.3,.02,.9);
// wall screen: a drawn "camera feed"
const cv=document.createElement('canvas');cv.width=768;cv.height=384;const g=cv.getContext('2d'),tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
add(box(4.9,2.55,.16,.12),white,.3,3.1,-2.98);
const scr=add(new THREE.PlaneGeometry(4.6,2.3),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}),.3,3.1,-2.89);scr.castShadow=scr.receiveShadow=false;
let alarm=false;
function feed(t){g.fillStyle='#d8ebe8';g.fillRect(0,0,768,384);
 for(let k=0;k<3;k++){g.fillStyle='#9fc7c2';g.fillRect(0,74+k*104,768,64);g.fillStyle='#8bb8b2';for(let x=-40+(t*40)%40;x<768;x+=40)g.fillRect(x,74+k*104,3,64)}
 for(let i=0;i<9;i++){const k=i%3,x=((i*137+t*40)%860)-60,y=84+k*104,bad=alarm&&i===4;g.fillStyle=['#e9a765','#d98f4e','#f0b87c'][k];g.fillRect(x,y,58,44);g.fillStyle='#fff8';g.fillRect(x+25,y,8,44);
  g.strokeStyle=bad?'#d9472b':'#1c8f86';g.lineWidth=bad?7:4;g.strokeRect(x-8,y-8,74,60);if(bad){g.fillStyle='#d9472b';g.fillRect(x-11,y-38,124,30);g.fillStyle='#fff';g.font='800 20px Nunito,sans-serif';g.fillText('Wrong lane',x-4,y-16)}}
 g.fillStyle='#17413f';g.font='800 26px Nunito,sans-serif';g.fillText('Camera 2',24,44);tx.needsUpdate=true}
// plant and shelf
const pot=add(new THREE.CylinderGeometry(.34,.25,.5,32),clay,-4.4,.25,-2.3);for(let i=0;i<7;i++){const l=add(new THREE.SphereGeometry(.2,20,14),leaf,0,.62,0,pot);l.scale.set(.55,2.3,.3);l.rotation.set(Math.sin(i*2.4)*.55,i*.9,Math.cos(i*2.4)*.55);l.position.x=-Math.sin(l.rotation.z)*.3;l.position.z=Math.sin(l.rotation.x)*.3}
add(box(.42,.1,2.6,.04),wood,-4.85,2.2,.6);[['#ff8a65',.5],['#ffc247',.42],['#ffffff',.55],['#4b7bec',.46]].forEach(([c,h],i)=>add(box(.26,h,.17,.03),M(c),-4.85,2.25+h/2,-.2+i*.21));add(new THREE.SphereGeometry(.2,32,24),M('#ffc247'),-4.85,2.45,1.45);
// agents
const A={},hit=[];
function agent(id,name,color,x,z,ry){
 const G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=ry;S.add(G);const c=M(color,{roughness:.4});
 add(box(2.1,.12,1,.05),wood,0,.86,.62,G);[[-.9,.25],[.9,.25],[-.9,1],[.9,1]].forEach(([a,b])=>add(new THREE.CylinderGeometry(.045,.035,.82,16),white,a,.41,b,G));
 add(box(.95,.6,.07,.05),white,.42,1.34,.86,G).rotation.y=.12;add(new THREE.CylinderGeometry(.05,.16,.2,24),white,.42,1,.86,G);
 add(box(.62,.035,.22,.015),white,-.1,.935,.42,G);
 const mug=add(new THREE.CylinderGeometry(.075,.065,.16,24),c,-.78,1,.6,G);mug.castShadow=true;
 add(new THREE.CylinderGeometry(.34,.36,.1,32),c,0,.5,-.28,G);add(new THREE.CylinderGeometry(.05,.05,.45,12),dark,0,.25,-.28,G);add(new THREE.CylinderGeometry(.3,.34,.05,32),dark,0,.03,-.28,G);
 const B=new THREE.Group();B.position.set(0,.55,-.28);G.add(B);
 const body=add(new THREE.SphereGeometry(.42,40,30),white,0,.36,0,B);body.scale.set(.92,1.05,.82);
 add(new THREE.TorusGeometry(.25,.065,16,40),c,0,.74,0,B).rotation.x=Math.PI/2;
 const H=new THREE.Group();H.position.y=1.12;B.add(H);
 const head=add(new THREE.SphereGeometry(.46,48,36),white,0,0,0,H);head.scale.set(1.08,.92,.96);
 const vis=add(new THREE.SphereGeometry(.4,40,30),dark,0,-.01,.13,H);vis.scale.set(.94,.68,.86);vis.castShadow=false;
 const glow=new THREE.MeshBasicMaterial({color:'#9ffbee',toneMapped:false}),eyes=[-.14,.14].map(e=>{const o=add(new THREE.SphereGeometry(.05,20,16),glow,e,.02,.468,H);o.scale.set(.85,1.35,.35);o.castShadow=false;return o});
 [-1,1].forEach(s=>{add(new THREE.CylinderGeometry(.13,.13,.1,32),c,s*.49,0,0,H).rotation.z=Math.PI/2});
 add(new THREE.CylinderGeometry(.018,.018,.2,10),white,0,.5,0,H);add(new THREE.SphereGeometry(.065,20,16),c,0,.62,0,H);
 const arms=[-1,1].map(s=>{const P=new THREE.Group();P.position.set(s*.37,.55,.02);B.add(P);const a=add(new THREE.CapsuleGeometry(.085,.34,8,18),white,0,-.2,0,P);add(new THREE.SphereGeometry(.105,20,16),c,0,-.42,0,P);return P});
 const tag=document.createElement('button');tag.className='tag';tag.style.setProperty('--c',color);tag.innerHTML='<b></b><i></i>';tag.firstChild.textContent=name;stage.append(tag);
 const a=A[id]={G,B,H,eyes,arms,tag,state:'idle',k:0,w:0,ph:x,color};
 const pick=()=>{focus(id);document.dispatchEvent(new CustomEvent('agent',{detail:id}))};tag.onclick=pick;G.traverse(o=>{if(o.isMesh){o.userData.pick=pick;hit.push(o)}});
}
agent('mira','Mira','#ff7a59',-2.55,-.7,.3);agent('otto','Otto','#f5b326',.3,.55,0);agent('juno','Juno','#4b7bec',3.15,-.7,-.3);
const home=new THREE.Vector3(-.15,1.6,-.5),look=home.clone(),to=home.clone();let zoom=1,zt=1,back;
function focus(id){const p=A[id].G.position;to.set(p.x*.8,1.2,p.z*.8);zt=.62;clearTimeout(back);back=setTimeout(()=>{to.copy(home);zt=1},4500)}
window.office={focus,setState(id,s,text){const a=A[id];a.state=s;a.tag.lastChild.textContent=text;a.tag.classList.toggle('alert',s==='alert');alarm=Object.values(A).some(o=>o.state==='alert')}};
let mx=0,my=0;const ray=new THREE.Raycaster(),pt=new THREE.Vector2();
const at=e=>{const r=R.domElement.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pt,C);return ray.intersectObjects(hit)[0]};
R.domElement.onpointermove=e=>{const h=at(e);mx=pt.x;my=pt.y;R.domElement.style.cursor=h?'pointer':''};
R.domElement.onclick=e=>{const h=at(e);h&&h.object.userData.pick()};
let W=0,Hh=0,dist=14;const size=()=>{W=stage.clientWidth;Hh=stage.clientHeight;if(!W||!Hh)return;R.setSize(W,Hh,false);C.aspect=W/Hh;C.updateProjectionMatrix();dist=Math.max(14.2,12/(2*Math.tan(C.fov*Math.PI/360)*C.aspect)+2.6)};
new ResizeObserver(size).observe(stage);size();
const v=new THREE.Vector3(),clock=new THREE.Clock();let px=0,py=0,lf=-1;
R.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime,e=1-Math.exp(-dt*3.5);
 look.lerp(to,e);zoom+=(zt-zoom)*e;px+=(mx-px)*e;py+=(my-py)*e;
 const d=dist*zoom,an=.26+(calm?0:px*.12),el=.42+(calm?0:py*.05);
 C.position.set(look.x+Math.sin(an)*Math.cos(el)*d,look.y+Math.sin(el)*d,look.z+Math.cos(an)*Math.cos(el)*d);C.lookAt(look);
 if(t-lf>.05){lf=t;feed(calm?3:t)}
 for(const a of Object.values(A)){const T=calm?0:t+a.ph;a.w+=((a.state==='working')-a.w)*e;a.k+=((a.state==='alert')-a.k)*e;
  a.B.position.y=.55+Math.sin(T*2)*.015+a.k*Math.abs(Math.sin(T*5))*.09;
  a.H.rotation.set(a.w*(.13+Math.sin(T*1.3)*.04),Math.sin(T*.6)*.3*(1-a.w*.6)*(1-a.k)+a.k*.25,Math.sin(T*.9)*.05+a.k*Math.sin(T*5)*.07);
  const bl=(T+a.ph*3)%4.2<.13?.12:1;a.eyes.forEach(o=>o.scale.y=1.35*bl);
  a.arms.forEach((p,i)=>{const s=i?1:-1;p.rotation.x=-(.25+a.w*(.95+Math.sin(T*13+i*2.4)*.09))*(i?1-a.k:1);p.rotation.z=s*(.28-a.w*.2)+(i?a.k*(2.5+Math.sin(T*9)*.28):0)});
  v.set(0,2.32,-.28);a.G.localToWorld(v);v.project(C);const w=a.tag.offsetWidth,x=Math.max(6,Math.min(W-w-6,(v.x*.5+.5)*W-w/2)),y=Math.max(6,(-v.y*.5+.5)*Hh-a.tag.offsetHeight);a.tag.style.transform=`translate(${x}px,${y}px)`}
 R.render(S,C)});
