(() => {
 const root=document.documentElement;
 let active=false,deadline=0,timer=0,held=new Set();
 function emit(value){if(active===value)return;active=value;root.classList.toggle('interaction-active',value);window.dispatchEvent(new CustomEvent('portfolio-idle-change',{detail:{active:value}}))}
 function check(){timer=0;if(held.size){return}const remaining=deadline-performance.now();if(remaining>0){timer=setTimeout(check,remaining);return}emit(false)}
 function activity(){deadline=performance.now()+1000;emit(true);if(!timer&&!held.size)timer=setTimeout(check,1000)}
 function down(e){held.add(e.pointerId);activity()}function up(e){held.delete(e.pointerId);activity()}
 for(const event of ['scroll','wheel','touchmove','pointermove','click','keydown','resize'])window.addEventListener(event,activity,{passive:true,capture:true});
 window.addEventListener('pointerdown',down,{passive:true,capture:true});for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,up,{passive:true,capture:true}); window.addEventListener('blur',()=>{held.clear();activity()});
 document.addEventListener('visibilitychange',()=>{held.clear();activity()});
 window.portfolioIsInteracting=()=>active;
})();
