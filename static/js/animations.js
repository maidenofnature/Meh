export function initAnimations({reducedMotion}){
  const gsap=window.gsap,ScrollTrigger=window.ScrollTrigger;
  if(!gsap||!ScrollTrigger||reducedMotion)return()=>{};
  gsap.registerPlugin(ScrollTrigger);
  const context=gsap.context(()=>{
    gsap.from('.hero-first',{y:85,opacity:0,duration:1.6,delay:.25,ease:'power3.out'});
    gsap.from('.hero-last',{y:55,opacity:0,duration:1.8,delay:.45,ease:'power3.out'});
    gsap.from('.hero-manifesto,.hero-title,.object-note',{y:25,opacity:0,duration:1.4,delay:.85,stagger:.12,ease:'power2.out'});
    gsap.to('.hero-first',{y:-80,opacity:.92,immediateRender:false,scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:1}});
    gsap.to('.hero-last',{y:60,immediateRender:false,scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:1}});
    document.querySelectorAll('.reveal').forEach(element=>{
      gsap.from(element,{y:45,opacity:0,duration:1.15,ease:'power3.out',scrollTrigger:{trigger:element,start:'top 91%',once:true}});
    });
    gsap.to('.outline-word',{x:-70,scrollTrigger:{trigger:'.interlude',start:'top bottom',end:'bottom top',scrub:2}});
  });
  return()=>context.revert();
}
