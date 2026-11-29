import {createBodyGeometry} from './objects/body-geometry.js';
import {JourneyController,positionAtScroll,sampleJourney} from './transitions.js';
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
  const ctx=canvas.getContext('2d');ctx.fillStyle='#0b0811';ctx.fillRect(0,0,1024,512);
  function glow(x,y,w,h,color){ctx.save();ctx.translate(x,y);ctx.scale(1,h/w);const g=ctx.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,color);g.addColorStop(.3,color);g.addColorStop(1,'#0b081100');ctx.fillStyle=g;ctx.fillRect(-w,-w,w*2,w*2);ctx.restore();}
  glow(170,170,150,300,'#d5b7ff');glow(730,240,130,260,'#6240a0');
  ctx.fillStyle='#e8ddf5';ctx.fillRect(260,60,25,270);ctx.fillRect(570,100,130,20);
  ctx.fillStyle='#8963c8';ctx.fillRect(920,120,16,250);
  const texture=new THREE.CanvasTexture(canvas);texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;
  const pmrem=new THREE.PMREMGenerator(renderer);const target=pmrem.fromEquirectangular(texture);texture.dispose();pmrem.dispose();return target;
}

export async function createScene(container,{reducedMotion=false}={}) {
  let mobile=matchMedia('(max-width:760px)').matches;
  const lowPower=mobile||(navigator.hardwareConcurrency||8)<=4;
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:!lowPower,powerPreference:'default'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,lowPower?1:1.5));
  renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(0x08080c,0);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.outputColorSpace=THREE.SRGBColorSpace;container.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,60);camera.position.set(0,0,8.5);
  const envTarget=environment(renderer);scene.environment=envTarget.texture;
  scene.add(new THREE.AmbientLight(0xb6a0e8,.65));
  const key=new THREE.DirectionalLight(0xe5ccff,2.8);key.position.set(-3,4,5);scene.add(key);
  const violet=new THREE.PointLight(0x8944ff,24,15,2);violet.position.set(2,-.5,3);scene.add(violet);
  const rim=new THREE.DirectionalLight(0xc4a1ff,2.8);rim.position.set(-3,-2,-2);scene.add(rim);
  const entity=new THREE.Group();scene.add(entity);
  const sharedBody=createBodyGeometry(!lowPower);
  const orb=createOrb(!lowPower,sharedBody),liquid=createLiquid(!lowPower,sharedBody);
  const ribbons=createRibbons(!lowPower),evolution=createEvolution(!lowPower),fragments=createFragments(!lowPower);
  const objects=[orb,liquid,ribbons,evolution,fragments];objects.forEach(object=>entity.add(object.group));

  let seed=83;const rand=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const particles=new THREE.BufferGeometry(),vertices=[],sizes=[];
  for(let i=0;i<(lowPower?130:280);i++) {
    const r=1+rand()*3,a=rand()*Math.PI*2,b=Math.acos(2*rand()-1);
    vertices.push(r*Math.sin(b)*Math.cos(a),r*Math.cos(b),r*Math.sin(b)*Math.sin(a));sizes.push(.18+rand()*.6);
  }
  particles.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));particles.setAttribute('aSize',new THREE.Float32BufferAttribute(sizes,1));
  const particleMaterial=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uSpread:{value:0},uPixelRatio:{value:renderer.getPixelRatio()}},vertexShader:particleVertex,fragmentShader:particleFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const points=new THREE.Points(particles,particleMaterial);scene.add(points);
  const sections=[...document.querySelectorAll('[data-state]')];
  let anchors=[],time=0,lastTime=performance.now(),frame=0,paused=reducedMotion,reduce=reducedMotion;
  let dirty=true,destroyed=false,contextLost=false,active=!document.hidden,slowFrames=0,qualityLowered=false,lastArtState=-1;
  const cursor={x:0,y:0},smoothCursor={x:0,y:0};
  const composition=()=>mobile?[[0,.15,.76],[0,.25,.74],[0,-.05,.8],[0,.7,.70],[0,.7,.72],[0,.4,.78]]:[[.65,.1,.94],[-1.9,.05,.86],[1.65,-.05,.95],[2.1,.55,.70],[-2.1,.05,.72],[2.15,.35,.82]];
  let targets=composition();
  const motion={weights:new Float32Array(6)};
  function measure(){anchors=sections.map(section=>section.offsetTop);dirty=true;}
  measure();const controller=new JourneyController(positionAtScroll(anchors,window.scrollY));
  function updateScroll(){dirty=true;}
  function resize() {
    mobile=matchMedia('(max-width:760px)').matches;targets=composition();
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile||lowPower||qualityLowered?1:1.5));
    renderer.setSize(innerWidth,innerHeight);particleMaterial.uniforms.uPixelRatio.value=renderer.getPixelRatio();
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();measure();
  }
  function pointer(event){if(paused)return;cursor.x=(event.clientX/innerWidth-.5)*2;cursor.y=(event.clientY/innerHeight-.5)*2;dirty=true;}
  // Compile every material before the first transition, not halfway through it.
  try{if(renderer.compileAsync)await renderer.compileAsync(scene,camera);else renderer.compile(scene,camera);}
  catch(error){envTarget.dispose();renderer.dispose();renderer.domElement.remove();throw error;}
  // Warm transmission render-target variants while the canvas is hidden.
  renderer.render(scene,camera);
  measure();controller.update(positionAtScroll(anchors,window.scrollY),0,true);lastTime=performance.now();
  function draw(now) {
    if(destroyed)return;
    frame=requestAnimationFrame(draw);
    const delta=Math.max(0,Math.min((now-lastTime)/1000,.08));lastTime=now;
    if(!active||contextLost||document.body.classList.contains('menu-open'))return;
    if(paused&&!dirty&&!controller.pending)return;
    if(!paused)time+=delta;
    controller.update(positionAtScroll(anchors,window.scrollY),delta,reduce);
    sampleJourney([0,1,2,3,4,5],controller.position,motion);
    const {weights,index,next,blend}=motion,a=targets[index],b=targets[next];
    smoothCursor.x=THREE.MathUtils.damp(smoothCursor.x,cursor.x,3,delta);
    smoothCursor.y=THREE.MathUtils.damp(smoothCursor.y,cursor.y,3,delta);
    const x=THREE.MathUtils.lerp(a[0],b[0],blend),y=THREE.MathUtils.lerp(a[1],b[1],blend),scale=THREE.MathUtils.lerp(a[2],b[2],blend);
    entity.position.set(x+smoothCursor.x*.1,y-smoothCursor.y*.08+Math.sin(time*.4)*.025,0);
    entity.scale.setScalar(scale*(1+Math.sin(time*.5)*.006));
    entity.rotation.set(smoothCursor.y*.06,smoothCursor.x*.1+Math.sin(time*.08)*.04,-.03);
    camera.position.set(smoothCursor.x*.08,0,mobile?9.1:8.5+Math.sin(motion.state*Math.PI*.4)*.3);camera.lookAt(0,0,0);
    orb.update(time,weights[0]);liquid.update(time,weights);ribbons.update(time,weights[2]);
    evolution.update(time,weights[3],index>=3?1:weights[3]);
    fragments.update(time,weights[4],motion.fragmentPhase);
    particleMaterial.uniforms.uTime.value=time;
    particleMaterial.uniforms.uSpread.value=weights[4]*.3+weights[5]*.2;
    points.rotation.y=time*.008;points.position.x=x*.25;
    violet.position.set(2+smoothCursor.x,-.5-smoothCursor.y,3);
    renderer.domElement.style.opacity=String(controller.opacity);
    renderer.render(scene,camera);
    const artState=Math.round(motion.state);
    if(artState!==lastArtState){document.body.dataset.artState=String(artState);lastArtState=artState;}
    dirty=controller.pending||Math.abs(cursor.x-smoothCursor.x)>.001||Math.abs(cursor.y-smoothCursor.y)>.001;
    if(time>2&&delta>.038&&!paused)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);
    // Resolution changes wait for a stable form, preventing mid-morph softening.
    if(slowFrames>90&&!qualityLowered&&(blend<.02||blend>.98)) {
      qualityLowered=true;renderer.setPixelRatio(1);particleMaterial.uniforms.uPixelRatio.value=1;
    }
    document.body.classList.add('scene-ready');
  }
  function visibility(){active=!document.hidden;lastTime=performance.now();dirty=true;}
  function lost(event){event.preventDefault();contextLost=true;document.body.classList.remove('scene-ready');}
  function restored(){contextLost=false;dirty=true;}
  window.addEventListener('resize',resize);window.addEventListener('scroll',updateScroll,{passive:true});
  window.addEventListener('pointermove',pointer,{passive:true});document.addEventListener('visibilitychange',visibility);
  renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);
  const resizeObserver=new ResizeObserver(measure);sections.forEach(section=>resizeObserver.observe(section));
  frame=requestAnimationFrame(draw);
  return {
    setPaused(value){paused=value;dirty=true;},
    setReducedMotion(value){reduce=value;dirty=true;},
    refresh(){measure();},
    diagnostics(){return {position:controller.position,target:controller.target,opacity:controller.opacity,pending:controller.pending,weights:[...motion.weights],programs:renderer.info.programs.length,pixelRatio:renderer.getPixelRatio()};},
    dispose() {
      if(destroyed)return;destroyed=true;cancelAnimationFrame(frame);resizeObserver.disconnect();
      window.removeEventListener('resize',resize);window.removeEventListener('scroll',updateScroll);window.removeEventListener('pointermove',pointer);document.removeEventListener('visibilitychange',visibility);
      renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restored);
      const geometries=new Set(),materials=new Set();
      scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)(Array.isArray(object.material)?object.material:[object.material]).forEach(material=>materials.add(material));});
      geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());
      envTarget.dispose();renderer.dispose();renderer.domElement.remove();
    },
  };
}
