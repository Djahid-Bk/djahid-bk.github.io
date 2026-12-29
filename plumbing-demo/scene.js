// 3D pipework, measured from the page layout: 1 unit = 1 CSS pixel, and the z=0 plane always lines up with the page.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

export async function start({works,wheel,chat,outs,calm}){
 const PAD=140,R=15,V3=(x,y,z=0)=>new T.Vector3(x,y,z);
 const gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.NoToneMapping;gl.shadowMap.autoUpdate=false;let shade='';
 const cv=gl.domElement;cv.id='scene';cv.setAttribute('aria-hidden','true');works.prepend(cv);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera();

 /* studio light for the reflections */
 {const e=new T.Scene(),box=(c,k,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);e.add(m)};
  box('#2f6f64',.55,0,0,0,40,40,40);box('#ffffff',9,-4,14,8,16,1,7);box('#fff1dc',6,-15,3,6,1,16,5);box('#d9f4ff',4,15,-2,9,1,20,3);box('#ffffff',3,3,2,18,7,2,1);box('#0a2a26',1,0,-16,4,34,1,30);
  scene.environment=new T.PMREMGenerator(gl).fromScene(e,.03).texture;scene.environmentIntensity=1.15}
 const sun=new T.DirectionalLight('#fff6e6',1.55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=7;sun.shadow.bias=-.0006;sun.shadow.normalBias=1.5;scene.add(sun,sun.target);
 const lamp=new T.PointLight('#ffffff',.32,0,0);scene.add(lamp);

 const M={
  copper:new T.MeshStandardMaterial({color:'#f0935c',metalness:1,roughness:.27}),
  brass:new T.MeshStandardMaterial({color:'#e2b04e',metalness:1,roughness:.24}),
  red:new T.MeshPhysicalMaterial({color:'#c00d17',roughness:.32,clearcoat:1,clearcoatRoughness:.08}),
  body:new T.MeshPhysicalMaterial({color:'#062e2a',roughness:.35,clearcoat:1,clearcoatRoughness:.12}),
  glass:new T.MeshPhysicalMaterial({color:'#dff8f4',roughness:.02,transparent:true,opacity:.2,depthWrite:false,envMapIntensity:2.2,clearcoat:1}),
  bubble:new T.MeshBasicMaterial({color:'#e8fbff'})
 };
 M.glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8);outgoingLight=mix(outgoingLight,vec3(.93,1.,.98),.35);diffuseColor.a=mix(.13,.85,rim);diffuseColor.a=max(diffuseColor.a,smoothstep(.75,1.6,outgoingLight.g)*.9);\n#include <opaque_fragment>')};
 const time={value:0};
 const waterMat=()=>new T.ShaderMaterial({uniforms:{t:time,fill:{value:0},len:{value:1}},
  vertexShader:'varying vec2 u;varying vec3 n;void main(){u=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float t,fill,len;varying vec2 u;varying vec3 n;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float a=(1.-u.y)*len;if(a>fill*len+sin(u.x*19.+t*9.)*5.*step(fill,.995))discard;
   float w=s(vec2(u.x*8.+sin(a*.012),a*.011-t*2.2));
   vec3 c=mix(vec3(.004,.10,.42),vec3(.03,.42,.86),smoothstep(.2,.75,w)*.75+.25*n.y);
   c+=vec3(.55,.85,1.)*smoothstep(.72,.95,w)*.28;
   c+=vec3(1.)*pow(max(dot(n,normalize(vec3(-.35,.62,.7))),0.),26.)*.8;
   c+=vec3(.5,.85,1.)*smoothstep(26.,0.,fill*len-a)*step(fill,.995)*.8;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`});

 const wall=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({color:'#a5dccd',roughness:.95,envMapIntensity:.55}));wall.receiveShadow=true;scene.add(wall);

 /* moving parts */
 let rig=new T.Group(),pieces={},routes={},jars={},spin=new T.Group(),needle=null,bub=null,bubs=[];scene.add(rig);
 let angle=0,goal=0,grab=0,pressure=0,isOpen=false,key='',intro=calm?1:0,dirty=2;
 const active=new Set();

 const mesh=(g,m,p,cast=true)=>{const o=new T.Mesh(g,m);if(p)o.position.copy(p);o.castShadow=cast;o.receiveShadow=m!==M.glass;rig.add(o);return o};
 const along=(o,d)=>{o.quaternion.setFromUnitVectors(V3(0,-1,0),d);return o};
 const rod=(a,b,r,m,cast,open)=>{const d=b.clone().sub(a),l=d.length();return along(mesh(new T.CylinderGeometry(r,r,l,36,1,!!open,Math.PI),m,a.clone().lerp(b,.5),cast),d.normalize())};
 const PROF=[[R,-8],[R+3,-8],[R+4.5,-6.5],[R+4.5,6.5],[R+3,8],[R,8]].map(p=>new T.Vector2(...p)),ringG=new T.LatheGeometry(PROF,40);
 const fit=(p,d,m=M.copper)=>along(mesh(ringG,m,p),d);
 const joint=p=>mesh(new T.SphereGeometry(R+2,40,28),M.copper,p);
 function pipe(id,a,b){const d=b.clone().sub(a),l=d.length(),n=d.clone().normalize(),c=l<110?l/2:Math.min(46,l*.24),p=s=>a.clone().addScaledVector(n,s);
  rod(p(0),p(c),R,M.copper);rod(p(l-c),p(l),R,M.copper);
  if(l>150){fit(p(c),n);fit(p(l-c),n)}
  const w=waterMat();w.uniforms.len.value=l;rod(p(0),p(l),R-4,w,false);if(l>=110)rod(p(c),p(l-c),R,M.glass,true,true).renderOrder=3;
  pieces[id]={a,n,l,w,fill:pieces[id]?.fill||0,s0:c,s1:l-c}}
 function rounded(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s}

 function valve(x,y,rad){
  mesh(new T.SphereGeometry(R+9,40,28),M.copper,V3(x,y));rod(V3(x-40,y),V3(x+44,y),R,M.copper);
  const g=new T.Group();g.position.set(x+rad*.16,y+rad*.06,20);g.rotation.set(.26,-.34,0);rig.add(g);
  const add=(geo,m,z,p=g)=>{const o=new T.Mesh(geo,m);o.position.z=z;o.castShadow=o.receiveShadow=true;p.add(o);return o};
  add(new T.CylinderGeometry(14,14,34,40),M.copper,14).rotation.x=Math.PI/2;add(new T.CylinderGeometry(8,8,62,24),M.copper,36).rotation.x=Math.PI/2;
  spin=new T.Group();spin.position.z=58;g.add(spin);const t=rad*.105,r=rad-t;
  add(new T.TorusGeometry(r,t,28,96),M.red,0,spin);
  for(let i=0;i<4;i++){const a=i/4*Math.PI*2+.3,c=new T.QuadraticBezierCurve3(V3(0,0,8),V3(Math.cos(a+.22)*r*.55,Math.sin(a+.22)*r*.55,9),V3(Math.cos(a)*r,Math.sin(a)*r,0));add(new T.TubeGeometry(c,18,t*.72,16),M.red,0,spin)}
  add(new T.SphereGeometry(rad*.22,40,24).scale(1,1,.6),M.red,6,spin);const nut=add(new T.CylinderGeometry(rad*.1,rad*.1,10,40),M.brass,rad*.15+7,spin);nut.rotation.x=Math.PI/2;
 }
 function gauge(x,y){const g=new T.Group();g.position.set(x,y+84,18);g.rotation.set(-.08,-.2,0);rig.add(g);rod(V3(x,y),V3(x,y+50,8),8,M.brass);joint(V3(x,y));
  const add=(o,z)=>{o.position.z=z;o.castShadow=true;g.add(o);return o};
  add(new T.Mesh(new T.CylinderGeometry(42,42,24,56),M.brass),0).rotation.x=Math.PI/2;add(new T.Mesh(new T.TorusGeometry(39,5,20,64),M.brass),13);
  const c=document.createElement('canvas');c.width=c.height=256;const k=c.getContext('2d');k.fillStyle='#fbfdfa';k.fillRect(0,0,256,256);k.translate(128,128);
  k.lineWidth=17;k.strokeStyle='#8fd3c1';k.beginPath();k.arc(0,0,86,Math.PI*.75,Math.PI*1.8);k.stroke();k.strokeStyle='#d11f26';k.beginPath();k.arc(0,0,86,Math.PI*1.8,Math.PI*2.25);k.stroke();
  k.strokeStyle='#062e2a';k.lineWidth=5;for(let i=0;i<=10;i++){const a=Math.PI*(.75+i*.15);k.beginPath();k.moveTo(Math.cos(a)*(i%5?74:64),Math.sin(a)*(i%5?74:64));k.lineTo(Math.cos(a)*97,Math.sin(a)*97);k.stroke()}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;add(new T.Mesh(new T.CircleGeometry(36,48),new T.MeshStandardMaterial({map:tx,roughness:.6,envMapIntensity:.6})),12.6).castShadow=false;
  needle=new T.Group();needle.position.z=16;const b=new T.Mesh(new T.BoxGeometry(31,3.4,2),M.body);b.position.x=9;needle.add(b,new T.Mesh(new T.SphereGeometry(5,16,12),M.brass));g.add(needle);
  const l=add(new T.Mesh(new T.SphereGeometry(60,40,20,0,Math.PI*2,0,.66),M.glass),-27);l.rotation.x=Math.PI/2;l.castShadow=false}
 function jar(id,x,top,bottom,r){const h=top-bottom,pts=[[0,0],[r-14,0],[r-5,3],[r,12],[r,h-14],[r-5,h-5],[r-5,h]].map(p=>new T.Vector2(...p));
  const g=mesh(new T.LatheGeometry(pts,56),M.glass,V3(x,bottom,8),false);g.renderOrder=4;const rim=mesh(new T.TorusGeometry(r-5,3.2,14,56),M.glass,V3(x,top,8),false);rim.rotation.x=Math.PI/2;rim.renderOrder=4;
  mesh(new T.CylinderGeometry(r+7,r+7,7,64),M.copper,V3(x,bottom-4,8),false);
  const w=waterMat();w.uniforms.fill.value=1;w.uniforms.len.value=h*.4;const body=mesh(new T.CylinderGeometry(r-6,r-9,1,48,1,false,Math.PI).translate(0,.5,0),w,V3(x,bottom+4,8),false);
  const lid=mesh(new T.CircleGeometry(r-6,48),new T.MeshStandardMaterial({color:'#63c3f7',roughness:.05,envMapIntensity:1.4}),V3(x,bottom,8),false);lid.rotation.x=-Math.PI/2;
  const sw=waterMat();sw.uniforms.fill.value=1;sw.uniforms.len.value=h;const st=mesh(new T.CylinderGeometry(R-8,R-9,1,20).translate(0,-.5,0),sw,V3(x,0,8),false);
  jars[id]={h:h-22,bottom:bottom+4,from:top+26,body,lid,st,level:jars[id]?.level||0,want:jars[id]?.want||0,flow:0}}

 function build(){
  const o=works.getBoundingClientRect(),Q=e=>{const r=e.getBoundingClientRect();return{l:r.left-o.left,r:r.right-o.left,t:o.top-r.top,b:o.top-r.bottom,x:(r.left+r.right)/2-o.left,y:o.top-(r.top+r.bottom)/2,w:r.width,h:r.height}};
  const v=Q(wheel),c=Q(chat),B=outs.map(e=>Q(e.querySelector('.bay'))),small=innerWidth<=900,k=JSON.stringify([o.width|0,o.height|0,v.x|0,v.y|0,c,B,innerHeight>innerWidth?0:1].flat(),(a,b)=>typeof b==='number'?Math.round(b):b);
  if(k===key)return;key=k;
  rig.traverse(m=>{if(m.geometry&&m.geometry!==ringG)m.geometry.dispose()});scene.remove(rig);rig=new T.Group();scene.add(rig);const old=pieces,oj=jars;pieces={};jars={};for(const i in old)pieces[i]={fill:old[i].fill};for(const i in oj)jars[i]={level:oj[i].level,want:oj[i].want};
  wall.scale.set(o.width+1600,o.height+1200,1);wall.position.set(o.width/2,-o.height/2,-88);
  const dev=mesh(new T.ExtrudeGeometry(rounded(c.w-2,c.h-2,33),{depth:46,bevelEnabled:true,bevelSize:5,bevelThickness:6,bevelSegments:6,curveSegments:20}),M.body,V3(c.x,c.y,-54));
  const main=[];
  rod(V3(-700,v.y),V3(v.x-30,v.y),R,M.copper);
  if(small){const x=c.r-52;pipe('m1',V3(v.x+38,v.y),V3(x,v.y));joint(V3(x,v.y));pipe('m2',V3(x,v.y),V3(x,c.t));main.push(['m1',1],['m2',1]);needle=null}
  else{const gx=v.x+(c.l-v.x)*.56;pipe('m1',V3(v.x+38,v.y),V3(gx,v.y));pipe('m2',V3(gx,v.y),V3(c.l,v.y));gauge(gx,v.y);main.push(['m1',1],['m2',1])}
  valve(v.x,v.y,v.w/2);
  routes={main};const ids=outs.map(e=>e.dataset.out),jr=small?44:56,jx=B.map(b=>small?b.x:b.l+jr+22),jt=B.map(b=>b.b+(small?118:150)),jb=B.map(b=>b.b+22);
  if(small){const x=c.l+30,ys=B.map((b,i)=>jt[i]+62),end=ys[ys.length-1];pipe('t',V3(x,c.b),V3(x,end));
   ids.forEach((id,i)=>{const y=ys[i];joint(V3(x,y));pipe('h'+id,V3(x,y),V3(jx[i],y));joint(V3(jx[i],y));pipe('d'+id,V3(jx[i],y),V3(jx[i],jt[i]+24));fit(V3(jx[i],jt[i]+28),V3(0,-1));
    routes[id]=[...main,['t',(c.b-y)/(c.b-end)],['h'+id,1],['d'+id,1]]})
  }else{const y=B[0].t-34,x=c.x,L=jx[0],Rr=jx[jx.length-1];pipe('t',V3(x,c.b),V3(x,y));joint(V3(x,y));
   pipe('h',V3(x,y),V3(L,y));if(Rr>x+24)pipe('g',V3(x,y),V3(Rr,y));
   ids.forEach((id,i)=>{const X=jx[i];joint(V3(X,y));pipe('d'+id,V3(X,y),V3(X,jt[i]+24));fit(V3(X,jt[i]+28),V3(0,-1));
    routes[id]=[...main,['t',1],...(X<x-1?[['h',(x-X)/(x-L)]]:X>x+24?[['g',(X-x)/(Rr-x)]]:[]),['d'+id,1]]})}
  ids.forEach((id,i)=>jar(id,jx[i],jt[i],jb[i],jr));
  for(const i in pieces)if(!pieces[i].w)delete pieces[i];for(const i in jars)if(!jars[i].body)delete jars[i];
  bub=new T.InstancedMesh(new T.SphereGeometry(1,10,8),M.bubble,46);bub.frustumCulled=false;rig.add(bub);const P=Object.values(pieces);bubs=Array.from({length:46},()=>{let r=Math.random()*P.reduce((s,p)=>s+p.l,0),p=P[0];for(p of P){if((r-=p.l)<0)break}return{p,o:Math.random()*p.l,v:70+Math.random()*90,s:1+Math.random()*2.3,a:(Math.random()-.5)*2.2}});
  dirty=3;
 }

 /* off-centre view: the page plane stays put while everything in front of or behind it shifts */
 let lite=1,px=0,py=0,tx=0,ty=0,W=0,H=0;
 function size(){W=works.clientWidth;H=innerHeight+PAD*2;gl.setPixelRatio(Math.min(devicePixelRatio||1,W<900?1.75:2)*lite);gl.setSize(W,H);build();dirty=3}
 function view(){const r=works.getBoundingClientRect(),top=-r.top-PAD;cv.style.transform=`translateY(${top}px)`;
  const e=1-Math.pow(1-intro,3),q=1-e,D=1450-650*q,ox=px*330-1050*q,oy=py*190+420*q,cx=W/2,cy=-(top+H/2),n=60,f=6000,s=n/D;
  cam.position.set(cx+ox,cy+oy,D);cam.projectionMatrix.makePerspective((-W/2-ox)*s,(W/2-ox)*s,(H/2-oy)*s,(-H/2-oy)*s,n,f);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld();
  sun.target.position.set(cx,cy,-40);sun.position.set(cx-330,cy+470,1150);const sc=sun.shadow.camera,z=Math.max(W,H)*.62;if(sc.right!==z){sc.left=sc.bottom=-z;sc.right=sc.top=z;sc.near=100;sc.far=3000;sc.updateProjectionMatrix()}
  lamp.position.set(cx+px*W*.5,cy+py*H*.4+80,420)}

 const m4=new T.Matrix4(),q0=new T.Quaternion(),v0=V3(0,0,0),sv=V3(0,0,0);let last=0,seen=true,slow=0;
 new IntersectionObserver(e=>{seen=e[0].isIntersecting;dirty=2}).observe(works);
 function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000||0,dt=Math.min(.2,raw);last=now;if(!seen||!key)return;
  const near=(a,b)=>Math.abs(a-b)<.0008;let busy=intro<1||isOpen&&!calm||!near(px,tx)||!near(py,ty)||!near(angle,goal+grab)||!near(pressure,isOpen?1:0);
  if(!busy&&!dirty)return;if(dirty)dirty--;
  /* slow device: draw fewer pixels */
  if(raw>.03&&raw<.5)slow++;else slow=Math.max(0,slow-1);if(slow>45&&lite>.6){slow=0;lite-=.25;size()}
  if(intro<1)intro=Math.min(1,intro+dt/2.2);px+=(tx-px)*Math.min(1,dt*4);py+=(ty-py)*Math.min(1,dt*4);
  angle+=(goal+grab-angle)*(calm?1:Math.min(1,dt*(grab?22:3.4)));spin.rotation.z=-angle-(1-intro)*3;
  if(isOpen){if(!calm)time.value+=dt;active.forEach(id=>{const r=routes[id];let left=calm?1e9:dt*1150;for(const [p,f] of r){const o=pieces[p];if(o.fill<f-1e-4){const add=Math.min(f-o.fill,left/o.l);o.fill+=add;left-=add*o.l;if(left<=1e-3)return}}
    active.delete(id);const j=jars[id];if(j){j.want=Math.min(.86,j.want+.29);if(calm)j.level=j.want;dirty=3}})}
  pressure+=((isOpen?1:0)-pressure)*Math.min(1,calm?1:dt*2);if(needle)needle.rotation.z=-Math.PI*(.75+pressure*.86+(isOpen&&!calm?Math.sin(time.value*7)*.012:0));
  for(const i in pieces){const p=pieces[i];p.w.uniforms.fill.value=p.fill}
  for(const i in jars){const j=jars[i],go=j.want-j.level>.004;if(go)j.level=Math.min(j.want,j.level+dt*.24);j.flow+=((go?1:0)-j.flow)*Math.min(1,dt*9);const y=Math.max(.001,j.level*j.h),wob=go?Math.sin(now/90)*.02:0;
   j.body.visible=j.lid.visible=j.level>.003;j.body.scale.y=y;j.lid.position.y=j.bottom+y+.4;j.lid.rotation.y=wob;j.st.visible=j.flow>.03;j.st.position.y=j.from;j.st.scale.set(j.flow,Math.max(1,j.from-j.bottom-y),j.flow)}
  if(bub){bubs.forEach((b,i)=>{b.o=(b.o+b.v*dt*(isOpen?1:0))%b.p.l;const on=b.p.fill*b.p.l>b.o&&b.o>b.p.s0&&b.o<b.p.s1&&!calm;const side=Math.abs(b.p.n.x)>.5;const sa=Math.sin(b.a)*(R-3.6),ca=Math.cos(b.a)*(R-3.6);v0.copy(b.p.a).addScaledVector(b.p.n,b.o);if(side)v0.y+=sa;else v0.x+=sa;v0.z+=ca;sv.setScalar(on?b.s:0);m4.compose(v0,q0,sv);bub.setMatrixAt(i,m4)});bub.instanceMatrix.needsUpdate=true}
  view();const sk=[key.length,cv.style.transform,angle.toFixed(2),intro.toFixed(2),W].join();if(sk!==shade||dirty){shade=sk;gl.shadowMap.needsUpdate=true}gl.render(scene,cam)}

 if(!calm&&matchMedia('(hover:hover)').matches)addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=1-e.clientY/innerHeight*2},{passive:true});
 addEventListener('scroll',()=>{dirty=2;if(!matchMedia('(hover:hover)').matches&&!calm){tx=Math.sin(scrollY/420)*.5}},{passive:true});
 addEventListener('resize',size);new ResizeObserver(build).observe(works);if(document.fonts)await document.fonts.ready;size();requestAnimationFrame(frame);cv.classList.add('on');
 return{
  open(n){goal=n*5.65;isOpen=true;for(const i in pieces)pieces[i].fill=0;for(const i in jars)jars[i].level=jars[i].want=0;active.clear();active.add('main');dirty=3},
  pour(id){active.add(id);dirty=3},twist(a){grab=a;dirty=2},drop(){goal+=grab;grab=0;dirty=2}};
}
