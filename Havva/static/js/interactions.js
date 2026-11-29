const names=['LIVING ORB','LIQUID IDENTITY','GLASS RIBBONS','ORGANIC EVOLUTION','FRAGMENTED REALITY','LIVING MATTER'];

export function initInteractions({getLenis,onMotionChange,reducedMotion}){
  const menuButton=document.querySelector('.menu-toggle'),nav=document.querySelector('#navigation');
  const navLinks=[...nav.querySelectorAll('a')],stateLinks=[...document.querySelectorAll('.state-dots a')];
  const header=document.querySelector('.header');
  const menuDesktop=matchMedia('(min-width:961px)');
  const main=document.querySelector('main'),stateIndex=document.querySelector('.state-index');
  function setMenu(open,{restoreFocus=false}={}){
    open=Boolean(open&&!menuDesktop.matches);
    menuButton.setAttribute('aria-expanded',String(open));
    menuButton.setAttribute('aria-label',open?'Close menu':'Open menu');
    menuButton.querySelector('span').textContent=open?'Close':'Menu';
    nav.classList.toggle('open',open);
    nav.inert=!menuDesktop.matches&&!open;
    document.body.classList.toggle('menu-open',open);
    main.inert=open;stateIndex.inert=open;
    if(open){getLenis()?.stop();navLinks[0].focus();}
    else{getLenis()?.start();if(restoreFocus)menuButton.focus();}
  }
  function closeMenu(){setMenu(false);}
  menuButton.addEventListener('click',()=>setMenu(menuButton.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('keydown',event=>{
    if(!nav.classList.contains('open'))return;
    if(event.key==='Escape'){setMenu(false,{restoreFocus:true});return;}
    if(event.key==='Tab'){
      const first=menuButton,last=navLinks.at(-1);
      if(event.shiftKey&&document.activeElement===first){last.focus();event.preventDefault();}
      else if(!event.shiftKey&&document.activeElement===last){first.focus();event.preventDefault();}
    }
  });
  menuDesktop.addEventListener('change',()=>{const wasOpen=nav.classList.contains('open');setMenu(false);if(wasOpen)header.querySelector('.monogram').focus();});
  setMenu(false);
  document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
    const target=document.querySelector(link.getAttribute('href'));if(!target)return;
    event.preventDefault();closeMenu();
    const lenis=getLenis();
    const focus=()=>{target.setAttribute('tabindex','-1');target.focus({preventScroll:true});};
    if(lenis)lenis.scrollTo(target,{offset:0,duration:1.6,onComplete:focus});else{window.scrollTo({top:target.getBoundingClientRect().top+window.scrollY,behavior:reducedMotion?'instant':'smooth'});focus();}
    history.replaceState(null,'',link.getAttribute('href'));
  }));
  let activeState=-1,queued=false;
  function update(){
    header.classList.toggle('scrolled',scrollY>60);
    const light=document.querySelector('#journey').getBoundingClientRect();
    document.body.classList.toggle('paper-navigation',light.top<header.getBoundingClientRect().bottom&&light.bottom>header.getBoundingClientRect().bottom);
    stateIndex.classList.toggle('paper-state',light.top<innerHeight*.5&&light.bottom>innerHeight*.5);
    queued=false;const chapters=[...document.querySelectorAll('[data-state]')];let index=0;
    chapters.forEach((section,i)=>{if(section.getBoundingClientRect().top<innerHeight*.45)index=i;});
    if(index!==activeState){activeState=index;document.querySelector('#state-number').textContent=String(index+1).padStart(2,'0');document.querySelector('#state-name').textContent=names[index];stateLinks.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});navLinks.forEach(link=>{const active=link.hash===`#${index===2?'about':chapters[index].id}`;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}
    document.querySelector('.scroll-progress').style.transform=`scaleX(${Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))})`;
  }
  function scheduleUpdate(){if(!queued){queued=true;requestAnimationFrame(update);}}
  window.addEventListener('scroll',scheduleUpdate,{passive:true});window.addEventListener('resize',scheduleUpdate);update();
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
