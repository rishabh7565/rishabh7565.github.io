(() => {
 const root=document.documentElement, quiet=450, options={passive:true,capture:true};
 let active=false,deadline=0,timer=0;
 function emit(value){if(active===value)return;active=value;root.classList.toggle('interaction-active',value);window.dispatchEvent(new CustomEvent('portfolio-idle-change',{detail:{active:value}}))}
 function check(){timer=0;const remaining=deadline-performance.now();if(remaining>0){timer=setTimeout(check,remaining);return}emit(false)}
 function activity(){deadline=performance.now()+quiet;emit(true);if(!timer)timer=setTimeout(check,quiet)}
 // Only actual interaction/scrolling pauses rendering. Hover, focus and a stationary
 // mouse or finger are not reasons to hold a persistent pause.
 for(const event of ['scroll','wheel','touchmove','pointerdown','click','resize'])window.addEventListener(event,activity,options);
 window.addEventListener('pointermove',e=>{if(e.buttons!==0&&e.pointerType!=='touch')activity()},options);
 window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))activity()},options);
 function wake(){if(timer){clearTimeout(timer);timer=0}check()}
 window.addEventListener('pageshow',wake);window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);
 window.portfolioIsInteracting=()=>active&&performance.now()<deadline;
})();
