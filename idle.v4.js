(() => {
 const root=document.documentElement, delay=1000, options={passive:true,capture:true};
 let active=false,deadline=0,timer=0,held=new Set(),positions=new Map();
 function emit(value){if(active===value)return;active=value;root.classList.toggle('interaction-active',value);window.dispatchEvent(new CustomEvent('portfolio-idle-change',{detail:{active:value}}))}
 function check(){timer=0;if(held.size)return;const remaining=deadline-performance.now();if(remaining>0){timer=setTimeout(check,remaining);return}emit(false)}
 function activity(){deadline=performance.now()+delay;emit(true);if(!timer&&!held.size)timer=setTimeout(check,delay)}
 function down(e){held.add(e.pointerId);positions.set(e.pointerId,[e.clientX,e.clientY]);activity()}
 function release(e){held.delete(e.pointerId);positions.delete(e.pointerId);activity();}
 function move(e){
   // Recover when a release occurred outside the window or the OS swallowed it.
   const released=e.pointerType!=='touch'&&e.buttons===0&&held.delete(e.pointerId);
   const previous=positions.get(e.pointerId);
   if(released||!previous||Math.abs(e.clientX-previous[0])+Math.abs(e.clientY-previous[1])>=1){
     positions.set(e.pointerId,[e.clientX,e.clientY]);activity();
   }
 }
 function reset(){held.clear();positions.clear();activity()}
 for(const event of ['scroll','wheel','touchmove','click','keydown','resize'])window.addEventListener(event,activity,options);
 window.addEventListener('pointermove',move,options);
 window.addEventListener('pointerdown',down,options);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,release,options);
 window.addEventListener('pointerout',e=>{if(!e.relatedTarget&&e.pointerType!=='touch')release(e)},options);
 for(const event of ['blur','focus','pageshow'])window.addEventListener(event,reset);
 document.addEventListener('visibilitychange',reset);
 window.portfolioIsInteracting=()=>active;
})();
