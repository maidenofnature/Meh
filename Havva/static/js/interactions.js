const names=['LIVING ORB','LIQUID IDENTITY','GLASS RIBBONS','ORGANIC EVOLUTION','FRAGMENTED REALITY','LIVING MATTER'];

export function initInteractions({getLenis,onMotionChange,reducedMotion}){
  const menuButton=document.querySelector('.menu-toggle'),nav=document.querySelector('#navigation');
  const navLinks=[...nav.querySelectorAll('a')],stateLinks=[...document.querySelectorAll('.state-dots a')];
  function closeMenu(){menuButton.setAttribute('aria-expanded','false');nav.classList.remove('open');document.body.classList.remove('menu-open');getLenis()?.start();}
  menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);document.body.classList.toggle('menu-open',open);if(open){getLenis()?.stop();navLinks[0].focus();}else getLenis()?.start();});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&nav.classList.contains('open')){closeMenu();menuButton.focus();}
    if(event.key==='Tab'&&nav.classList.contains('open')){
      const focusables=[menuButton,...navLinks],first=focusables[0],last=focusables.at(-1);
      if(event.shiftKey&&document.activeElement===first){last.focus();event.preventDefault();}
      else if(!event.shiftKey&&document.activeElement===last){first.focus();event.preventDefault();}
    }
  });
  const desktop=matchMedia('(min-width:761px)');desktop.addEventListener('change',event=>{if(event.matches)closeMenu();});
  document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
    const target=document.querySelector(link.getAttribute('href'));if(!target)return;
    event.preventDefault();closeMenu();
    const lenis=getLenis();
    const focus=()=>{target.setAttribute('tabindex','-1');target.focus({preventScroll:true});};
    if(lenis)lenis.scrollTo(target,{offset:0,duration:1.6,onComplete:focus});else{target.scrollIntoView({behavior:reducedMotion?'instant':'smooth'});focus();}
    history.replaceState(null,'',link.getAttribute('href'));
  }));
  let activeState=-1,queued=false;
  function update(){
    document.querySelector('.header').classList.toggle('scrolled',scrollY>60);
    queued=false;const chapters=[...document.querySelectorAll('[data-state]')];let index=0;
    chapters.forEach((section,i)=>{if(section.getBoundingClientRect().top<innerHeight*.45)index=i;});
    if(index!==activeState){activeState=index;document.querySelector('#state-number').textContent=String(index+1).padStart(2,'0');document.querySelector('#state-name').textContent=names[index];stateLinks.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});navLinks.forEach(link=>{const active=link.hash===`#${chapters[index].id}`;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}
    document.querySelector('.scroll-progress').style.transform=`scaleX(${Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))})`;
  }
  window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update);}},{passive:true});update();
  const motion=document.querySelector('.motion-control');let paused=reducedMotion;
  function syncMotion(){motion.setAttribute('aria-pressed',String(paused));motion.setAttribute('aria-label',paused?'Resume ambient motion':'Pause ambient motion');motion.querySelector('span').textContent=paused?'OFF':'ON';document.body.classList.toggle('motion-paused',paused);onMotionChange(paused);}
  motion.addEventListener('click',()=>{paused=!paused;syncMotion();});syncMotion();
  const preference=matchMedia('(prefers-reduced-motion:reduce)');preference.addEventListener('change',event=>{paused=event.matches;syncMotion();});

  if(matchMedia('(pointer:fine)').matches&&!reducedMotion){
    const cursor=document.querySelector('.cursor');
    window.addEventListener('pointermove',event=>{cursor.style.left=`${event.clientX}px`;cursor.style.top=`${event.clientY}px`;cursor.style.opacity=1;},{passive:true});
    document.addEventListener('pointerout',event=>{if(!event.relatedTarget)cursor.style.opacity=0;});
    document.querySelectorAll('a,button').forEach(element=>{element.addEventListener('pointerenter',()=>cursor.classList.add('active'));element.addEventListener('pointerleave',()=>cursor.classList.remove('active'));});
    document.querySelectorAll('.magnetic').forEach(element=>{
      element.addEventListener('pointermove',event=>{const rect=element.getBoundingClientRect();element.style.translate=`${(event.clientX-rect.left-rect.width/2)*.15}px ${(event.clientY-rect.top-rect.height/2)*.2}px`;});
      element.addEventListener('pointerleave',()=>{element.style.translate='0 0';});
    });
  }
  document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.dialog).showModal()));
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelectorAll('.dialog-close,.dialog-dismiss').forEach(button=>button.addEventListener('click',()=>dialog.close()));
    dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
    dialog.addEventListener('close',()=>getLenis()?.start());dialog.addEventListener('toggle',()=>{if(dialog.open)getLenis()?.stop();});
  });
  document.querySelector('#year').textContent=new Date().getFullYear();
}
