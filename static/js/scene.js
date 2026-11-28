import * as THREE from './vendor/three.module.js';
import { createOrb } from './objects/orb.js';
import { createLiquid } from './objects/liquid-chrome.js';
import { createRibbons } from './objects/glass-ribbons.js';
import { createEvolution } from './objects/organic-evolution.js';
import { createFragments } from './objects/fragmented-reality.js';
import { particleVertex, particleFragment } from './shaders/deformation.js';

function environment(renderer){
  // Original studio softboxes. No HDR downloads, textures or external models.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#10091e';ctx.fillRect(0,0,1024,512);
  function glow(x,y,w,h,color){ctx.save();ctx.translate(x,y);ctx.scale(1,h/w);const g=ctx.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,color);g.addColorStop(.3,color);g.addColorStop(1,'#10091e00');ctx.fillStyle=g;ctx.fillRect(-w,-w,w*2,w*2);ctx.restore();}
  glow(170,170,150,300,'#e8d6ff');glow(730,240,130,260,'#a65cff');
  ctx.fillStyle='#e8ddf5';ctx.fillRect(260,60,25,270);ctx.fillRect(570,100,130,20);
  ctx.fillStyle='#8963c8';ctx.fillRect(920,120,16,250);
  const texture=new THREE.CanvasTexture(canvas);texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;
  const pmrem=new THREE.PMREMGenerator(renderer);const target=pmrem.fromEquirectangular(texture);texture.dispose();pmrem.dispose();return target;
}

export function createScene(container,{reducedMotion=false}={}){
  let mobile=matchMedia('(max-width:760px)').matches;
  const lowPower=mobile||(navigator.hardwareConcurrency||8)<=4||reducedMotion;
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:!lowPower,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,lowPower?1:1.5));
  renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(0x08080c,0);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,60);camera.position.set(0,0,8.5);
  const envTarget=environment(renderer);scene.environment=envTarget.texture;
  scene.add(new THREE.AmbientLight(0xb6a0e8,.65));
  const key=new THREE.DirectionalLight(0xe5ccff,2.8);key.position.set(-3,4,5);scene.add(key);
  const violet=new THREE.PointLight(0x8944ff,30,15,2);violet.position.set(2,-.5,3);scene.add(violet);
  const rim=new THREE.DirectionalLight(0xc4a1ff,3.2);rim.position.set(-3,-2,-2);scene.add(rim);
  const entity=new THREE.Group();scene.add(entity);
  const orb=createOrb(!lowPower),liquid=createLiquid(!lowPower),ribbons=createRibbons(!lowPower),evolution=createEvolution(!lowPower),fragments=createFragments(!lowPower);
  const objects=[orb,liquid,ribbons,evolution,fragments];objects.forEach(object=>entity.add(object.group));

  let seed=83;const rand=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
  const particles=new THREE.BufferGeometry(),vertices=[],sizes=[];
  for(let i=0;i<(lowPower?130:320);i++){const r=1+rand()*3,a=rand()*Math.PI*2,b=Math.acos(2*rand()-1);vertices.push(r*Math.sin(b)*Math.cos(a),r*Math.cos(b),r*Math.sin(b)*Math.sin(a));sizes.push(.18+rand()*.6);}
  particles.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));particles.setAttribute('aSize',new THREE.Float32BufferAttribute(sizes,1));
  const particleMaterial=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uSpread:{value:0},uPixelRatio:{value:renderer.getPixelRatio()}},vertexShader:particleVertex,fragmentShader:particleFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const points=new THREE.Points(particles,particleMaterial);scene.add(points);

  const sections=[...document.querySelectorAll('[data-state]')];
  let anchors=[],scroll=0,current=0,time=0,lastTime=0,frame=0,paused=reducedMotion,dirty=true,destroyed=false,contextLost=false;
  let cursor={x:0,y:0},smoothCursor={x:0,y:0},active=true,slowFrames=0,qualityLowered=false;
  const composition=()=>mobile?[[0,.2,.85],[0,.3,.8],[0,-.1,.85],[0,.8,.72],[0,.9,.78],[0,.5,.85]]:[[.65,.1,.94],[-1.9,.05,.86],[1.65,-.05,.95],[2.1,.55,.70],[-2.1,.05,.72],[2.15,.35,.82]];
  let targets=composition();
  function measure(){anchors=sections.map(section=>section.offsetTop);dirty=true;}
  function updateScroll(){scroll=window.scrollY;dirty=true;}
  function resize(){mobile=matchMedia('(max-width:760px)').matches;targets=composition();renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();measure();updateScroll();}
  function pointer(event){if(paused)return;cursor.x=(event.clientX/innerWidth-.5)*2;cursor.y=(event.clientY/innerHeight-.5)*2;dirty=true;}
  function progress(){let index=0;for(let i=0;i<anchors.length;i++){if(scroll>=anchors[i])index=i;}
    const next=Math.min(index+1,5),end=anchors[next]||anchors[index]+innerHeight;
    if(index===5)return 5;
    return Math.min(5,index+THREE.MathUtils.smoothstep((scroll-anchors[index])/Math.max(1,end-anchors[index]),index===4?.66:.12,index===4?.98:.92));
  }
  function draw(now=0){
    if(destroyed)return;
    frame=requestAnimationFrame(draw);
    if(!active||contextLost)return;
    const delta=Math.min((now-lastTime)/1000,.06);lastTime=now;
    if(paused&&!dirty)return;
    if(!paused)time+=delta;
    const target=progress(); document.body.dataset.artState=String(Math.round(target));current=paused?target:THREE.MathUtils.damp(current,target,5,delta||.016);
    const index=Math.floor(current),next=Math.min(5,index+1),blend=current-index;
    const weights=Array.from({length:6},(_,i)=>Math.max(0,1-Math.abs(i-current)));
    const a=targets[index],b=targets[next];
    smoothCursor.x=THREE.MathUtils.damp(smoothCursor.x,cursor.x,3,delta||.016);smoothCursor.y=THREE.MathUtils.damp(smoothCursor.y,cursor.y,3,delta||.016);
    const x=THREE.MathUtils.lerp(a[0],b[0],blend),y=THREE.MathUtils.lerp(a[1],b[1],blend),scale=THREE.MathUtils.lerp(a[2],b[2],blend);
    entity.position.set(x+smoothCursor.x*.12,y-smoothCursor.y*.1+Math.sin(time*.5)*.035,0);
    entity.scale.setScalar(scale*(1+Math.sin(time*.6)*.008));
    entity.rotation.set(smoothCursor.y*.08,smoothCursor.x*.15+Math.sin(time*.1)*.06,-.03);
    camera.position.z=mobile?9.1:8.5+Math.sin(current*Math.PI*.4)*.4;
    camera.position.x=smoothCursor.x*.11;camera.lookAt(0,0,0);
    orb.update(time,weights[0]);liquid.update(time,weights);ribbons.update(time,weights[2]);evolution.update(time,weights[3]);
    const sectionPhase=THREE.MathUtils.clamp((scroll-anchors[4])/Math.max(1,anchors[5]-anchors[4]),0,1);
    fragments.update(time,weights[4],Math.min(1,sectionPhase/.66));
    particleMaterial.uniforms.uTime.value=time;particleMaterial.uniforms.uSpread.value=weights[4]*.4+weights[5]*.3;
    points.rotation.y=time*.012;points.position.x=x*.3;
    violet.position.x=2+smoothCursor.x;violet.position.y=-.5-smoothCursor.y;
    renderer.render(scene,camera);
    dirty=Math.abs(current-target)>.001;
    // Lower resolution once when sustained frame times show a strained device.
    if(delta>.035&&!paused)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);
    if(slowFrames>100&&!qualityLowered){renderer.setPixelRatio(1);particleMaterial.uniforms.uPixelRatio.value=1;qualityLowered=true;}
  }
  function visibility(){active=!document.hidden;lastTime=performance.now();dirty=true;}
  function lost(event){event.preventDefault();contextLost=true;document.body.classList.remove('scene-ready');}
  function restored(){contextLost=false;dirty=true;document.body.classList.add('scene-ready');}
  window.addEventListener('resize',resize);window.addEventListener('scroll',updateScroll,{passive:true});window.addEventListener('pointermove',pointer,{passive:true});document.addEventListener('visibilitychange',visibility);
  renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);
  const resizeObserver=new ResizeObserver(measure);sections.forEach(section=>resizeObserver.observe(section));
  measure();updateScroll();draw();document.body.classList.add('scene-ready');
  return {
    setPaused(value){paused=value;dirty=true;},
    refresh(){measure();updateScroll();},
    dispose(){destroyed=true;cancelAnimationFrame(frame);resizeObserver.disconnect();window.removeEventListener('resize',resize);window.removeEventListener('scroll',updateScroll);window.removeEventListener('pointermove',pointer);document.removeEventListener('visibilitychange',visibility);scene.traverse(object=>{object.geometry?.dispose();if(object.material){const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose());}});envTarget.dispose();renderer.dispose();renderer.domElement.remove();},
  };
}
