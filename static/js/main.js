import { initAnimations } from './animations.js';
import { initInteractions } from './interactions.js';

const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
let lenis=null,scene=null,paused=reducedMotion,revertAnimations=()=>{},scrollLoading=false,scrollLoop=false;

async function smoothScroll(){
  if(reducedMotion||scrollLoading||lenis)return;
  scrollLoading=true;
  try{
    const {default:Lenis}=await import('./vendor/lenis.mjs');
    if(paused)return;
    lenis=new Lenis({duration:1.15,smoothWheel:true,touchMultiplier:1.2});
    lenis.on('scroll',()=>window.ScrollTrigger?.update());
    if(!scrollLoop){scrollLoop=true;const tick=time=>{lenis?.raf(time);requestAnimationFrame(tick);};requestAnimationFrame(tick);}
  }catch(error){console.warn('Smooth scrolling unavailable; native scrolling remains active.',error);}finally{scrollLoading=false;}
}

initInteractions({getLenis:()=>lenis,onMotionChange(value){paused=value;scene?.setReducedMotion(matchMedia('(prefers-reduced-motion:reduce)').matches);scene?.setPaused(value);if(value){lenis?.destroy();lenis=null;revertAnimations();}else if(!reducedMotion&&!lenis)smoothScroll();},reducedMotion});

async function start(){
  try{
    const {createScene}=await import('./scene.js');
    scene=await createScene(document.querySelector('#scene'),{reducedMotion});scene.setPaused(paused);
  }catch(error){document.body.classList.add('webgl-unavailable');console.warn('The interactive artwork is unavailable. The accessible portfolio and CSS artwork remain available.',error);}
  document.querySelector('.loader').classList.add('done');
  if(!paused)revertAnimations=initAnimations({reducedMotion:false});
  document.fonts.ready.then(()=>{scene?.refresh();window.ScrollTrigger?.refresh();});
}
// Leave the loader even if a browser takes unusually long to initialize WebGL.
setTimeout(()=>document.querySelector('.loader').classList.add('done'),3800);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.addEventListener('pagehide',event=>{if(!event.persisted){scene?.dispose();lenis?.destroy();}});
