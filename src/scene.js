import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
export const ROLES={coordinator:'Coordinator · triages every request and delegates',l1desk:'Level 1 · how-to, simple resets',identity:'Level 2 · accounts, MFA, access',endpoint:'Level 2 · devices, patching',network:'Level 2 · Wi-Fi, VPN, network gear',secops:'Level 3 · incidents and security',assets:'Inventory and orders',verifier:'Reads check results before a ticket closes','monitor':'Prevents stalls, wakes sleepers','human-tech':'Human · on-site technician'};
const IDS=Object.keys(ROLES);
function label(text){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.font='600 40px system-ui';g.textAlign='center';g.fillStyle='#e8f6fa';g.fillText(text,256,58);const t=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,opacity:.9}));s.scale.set(3.2,.6,1);return s}
export function startScene(canvas,opts){
 const mobile=matchMedia('(max-width:700px)').matches||matchMedia('(pointer:coarse)').matches;let low=!!opts.low;let comp=null,bloom=null;let lastT=0,frameN=0,drawn=0;
 const r=new THREE.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance'});
 const pr=()=>Math.min(devicePixelRatio,low?1:(mobile?1.5:2));r.setPixelRatio(pr());r.setClearColor(0x03111a);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x03111a,.028);
 const cam=new THREE.PerspectiveCamera(55,1,.1,200);
 const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55;
 scene.add(new THREE.AmbientLight(0x6aa0b0,.25));
 const l1=new THREE.PointLight(0x2de2d0,60,60);l1.position.set(6,8,6);scene.add(l1);
 const l2=new THREE.PointLight(0xff3df0,45,60);l2.position.set(-8,5,-4);scene.add(l2);
 // hex floor
 const hexG=new THREE.CylinderGeometry(.55,.55,1,6);hexG.rotateY(Math.PI/6);
 const cols=mobile?14:22,rows=mobile?14:22;
 const hm=new THREE.MeshStandardMaterial({color:0x0b2c3a,metalness:.6,roughness:.35,emissive:0x0a3a40,emissiveIntensity:.5});
 const hex=new THREE.InstancedMesh(hexG,hm,cols*rows);const hp=[];const dummy=new THREE.Object3D();const col=new THREE.Color();
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const x=(i-cols/2)*1.05*1.0,z=(j-rows/2)*.95*1.1+(i%2?.5:0);hp.push([x,z]);}
 hp.forEach((p,k)=>{dummy.position.set(p[0],-2,p[1]);dummy.updateMatrix();hex.setMatrixAt(k,dummy.matrix)});scene.add(hex);
 // agents
 const nodes={},group=new THREE.Group();scene.add(group);
 const geo=new THREE.IcosahedronGeometry(.45,1);
 IDS.forEach((id,i)=>{
  const big=id==='coordinator';const m=new THREE.MeshPhysicalMaterial({color:0x9ff7ef,emissive:0x2de2d0,emissiveIntensity:.3,metalness:.2,roughness:.15,clearcoat:1,transparent:true,opacity:.92});
  const mesh=new THREE.Mesh(geo,m);const a=(i-1)/(IDS.length-1)*Math.PI*2;const rad=big?0:(i%2?3.4:4.8);
  mesh.position.set(Math.cos(a)*rad,big?.3:Math.sin(i*1.7)*.6,Math.sin(a)*rad);mesh.scale.setScalar(big?1.9:1);mesh.userData.id=id;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.025,8,48),new THREE.MeshBasicMaterial({color:0x2de2d0,transparent:true,opacity:.6}));ring.rotation.x=Math.PI/2;mesh.add(ring);
  const lb=label(id);lb.position.set(0,-1.0,0);lb.scale.multiplyScalar(1/(big?1.9:1));mesh.add(lb);
  group.add(mesh);nodes[id]={mesh,m,ring,st:'idle',base:mesh.position.clone(),ph:Math.random()*6};
 });
 // Blender-made models (public/agent.glb, core.glb)
 const mixers=[];const ld=new GLTFLoader();
 function attach(url,pick){ld.load(url,g=>{for(const id of pick){const n=nodes[id];if(!n)continue;const m=g.scene.clone(true);n.glow=[];m.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(/^Glow/.test(o.material.name))n.glow.push(o.material);if(o.material.name==='Glass'){o.material.transparent=true;o.material.depthWrite=false;o.material.envMapIntensity=2}else if(o.material.isMeshStandardMaterial){o.material.envMapIntensity=1.2}}});m.scale.setScalar(id==='coordinator'?.8:.85);n.mesh.add(m);n.mesh.material.visible=false;n.ring.visible=false;n.model=m;const mx=new THREE.AnimationMixer(m);g.animations.forEach(a=>mx.clipAction(a).play());n.mx=mx;mixers.push(mx)}},undefined,e=>console.warn('model load failed',url,e))}
 attach('/core2.glb',['coordinator']);IDS.slice(1).forEach(id=>attach('/agent_'+id+'.glb',[id]));
 const lines=[];const co=nodes.coordinator.mesh.position;
 IDS.slice(1).forEach(id=>{const g=new THREE.BufferGeometry().setFromPoints([co,nodes[id].mesh.position]);const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x2de2d0,transparent:true,opacity:.28}));group.add(l);lines.push(l)});
 // particles field
 const pg=new THREE.BufferGeometry();const N=mobile?300:800;const pa=new Float32Array(N*3);for(let i=0;i<N;i++){pa[i*3]=(Math.random()-.5)*40;pa[i*3+1]=Math.random()*14-3;pa[i*3+2]=(Math.random()-.5)*40}
 pg.setAttribute('position',new THREE.BufferAttribute(pa,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0x8ff,size:.05,transparent:true,opacity:.7,depthWrite:false}));scene.add(pts);
 // pulses
 const pulses=[];const pgeo=new THREE.SphereGeometry(.12,10,10);
 function pulse(to,color){if(!nodes[to])return;const m=new THREE.Mesh(pgeo,new THREE.MeshBasicMaterial({color:color||0xff3df0}));group.add(m);pulses.push({m,t:0,to})}
 const COLS={idle:[0x2de2d0,.15],sleep:[0x6070ff,.1],work:[0x2de2d0,1.2],wait:[0xffb347,1.1]};
 // camera keyframes by scroll progress
 const KF=[{p:0,pos:[7,4.5,9],look:[0,0,0]},{p:.28,pos:[0,10,2.5],look:[0,0,0]},{p:.55,pos:[-6,2.2,6],look:[1,0,0]},{p:.8,pos:[5,1.3,-5],look:[0,0,0]},{p:1,pos:[0,3,12],look:[0,-1,0]}];
 let sp=0,tsp=0,px=0,py=0,run=true,on=true;
 function resize(){const w=innerWidth,h=innerHeight;r.setSize(w,h,false);if(comp){comp.setPixelRatio(r.getPixelRatio());comp.setSize(w,h)}cam.aspect=w/h;if(w/h>1.2)cam.setViewOffset(w,h,-w*.17,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}
 addEventListener('resize',resize);resize();
 addEventListener('scroll',()=>{const m=document.documentElement.scrollHeight-innerHeight;tsp=m>0?scrollY/m:0},{passive:true});
 addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5);py=(e.clientY/innerHeight-.5)});
 const rc=new THREE.Raycaster(),mv=new THREE.Vector2();
 canvas.addEventListener('pointerdown',e=>{mv.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);rc.setFromCamera(mv,cam);const h=rc.intersectObjects(IDS.map(i=>nodes[i].mesh),false)[0];if(h&&opts.onNode)opts.onNode(h.object.userData.id)});
 const P=new THREE.Vector3(),Lk=new THREE.Vector3();
 function kf(p){let a=KF[0],b=KF[KF.length-1];for(let i=0;i<KF.length-1;i++)if(p>=KF[i].p&&p<=KF[i+1].p){a=KF[i];b=KF[i+1];break}const t=b.p===a.p?0:(p-a.p)/(b.p-a.p),e=t*t*(3-2*t);return[P.set(...a.pos).lerp(new THREE.Vector3(...b.pos),e),Lk.set(...a.look).lerp(new THREE.Vector3(...b.look),e)]}

 function buildFX(){if(comp||low)return;comp=new EffectComposer(r);comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.32,.45,.92);comp.addPass(bloom);comp.addPass(new OutputPass());comp.setPixelRatio(r.getPixelRatio());comp.setSize(innerWidth,innerHeight)}
 const clock=new THREE.Clock();let calm=false;
 function frame(ts){if(!run){return}requestAnimationFrame(frame);if(!on)return;if(low&&ts-lastT<32)return;lastT=ts;frameN++;drawn++;
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;const k=calm?.25:1;
  sp+=(tsp-sp)*Math.min(1,dt*3.2);
  const [pp,ll]=kf(sp);cam.position.copy(pp);if(cam.aspect<1)cam.position.multiplyScalar(1+(1-cam.aspect)*1.3);cam.position.x+=px*1.4*k;cam.position.y+=-py*.8*k;cam.lookAt(ll);
  if(!low||frameN%4===0)hp.forEach((p,i)=>{const d=Math.hypot(p[0],p[1]);const h=1+Math.sin(d*.8-t*1.6*k)*.35*k+Math.max(0,Math.sin(t*.7+i))*.0;dummy.position.set(p[0],-2+h*.3,p[1]);dummy.scale.set(1,h,1);dummy.updateMatrix();hex.setMatrixAt(i,dummy.matrix)});hex.instanceMatrix.needsUpdate=true;pts.rotation.y=t*.02;
  group.rotation.y=t*.06*k+sp*1.5;
  for(const id of IDS){const n=nodes[id];const c=COLS[n.st]||COLS.idle;if(n.glow){const gi=(n.st==='work'?3.5+2*Math.sin(t*5):n.st==='idle'?1.2:n.st==='sleep'?.3:3);n.glow.forEach(gm=>{gm.emissive.setHex(c[0]);gm.emissiveIntensity+=(gi-gm.emissiveIntensity)*.12});if(n.mx)n.mx.timeScale=n.st==='work'?3:n.st==='sleep'?.1:1;if(n.mx)n.mx.update(dt)}n.m.emissive.setHex(c[0]);n.m.emissiveIntensity+=((c[1]*(n.st==='work'?(.8+.4*Math.sin(t*5)):1))-n.m.emissiveIntensity)*.12;n.ring.material.color.setHex(c[0]);n.mesh.rotation.y=n.model?(id==='coordinator'?t*.15:Math.sin(t*.6+n.ph)*.5):t*.5+n.ph;n.ring.rotation.z=t*(n.st==='work'?3:.6);n.mesh.position.y=n.base.y+Math.sin(t*1.2+n.ph)*.12*k}
  for(let i=pulses.length-1;i>=0;i--){const u=pulses[i];u.t+=dt*1.1;const to=nodes[u.to].mesh.position;u.m.position.copy(co).lerp(to,Math.min(1,u.t));u.m.scale.setScalar(1+Math.sin(u.t*10)*.3);if(u.t>=1.1){group.remove(u.m);pulses.splice(i,1)}}
  if(!low){buildFX();comp.render()}else r.render(scene,cam)}
 requestAnimationFrame(frame);
 document.addEventListener('visibilitychange',()=>{on=!document.hidden});
 pg.setDrawRange(0,low?120:N);hex.count=low?Math.floor(cols*rows*.55):cols*rows;
 function applyLow(){r.setPixelRatio(pr());pg.setDrawRange(0,low?120:N);hex.count=low?Math.floor(cols*rows*.55):cols*rows;scene.fog.density=low?.04:.028;resize()}
 applyLow();
 return{setLow(v){low=!!v;applyLow()},status(){return{low,pixelRatio:r.getPixelRatio(),frames:drawn,calls:r.info.render.calls,triangles:r.info.render.triangles,hexVisible:hex.count,particles:low?120:N}},setAgents(map){for(const id of IDS)if(map[id]&&nodes[id]){if(nodes[id].st!==map[id]&&map[id]==='work'&&id!=='coordinator')pulse(id);nodes[id].st=map[id]}},pulse,setCalm(v){calm=v},setEnabled(v){on=v;canvas.style.display=v?'block':'none'}}
}
