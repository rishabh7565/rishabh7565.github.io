const stage=document.querySelector('#core-stage'),canvas=document.querySelector('#signal-canvas'),webgl=document.querySelector('#signal-webgl'),status=document.querySelector('#renderer-status'),modes=document.querySelector('.core-modes'),note=document.querySelector('#core-mode-note');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let mode='orbit',time=0,last=0,frame=0,visible=true,angleX=0,angleY=0,engine=null,width=1,height=1,ratio=1,ctx=null;
try{ctx=canvas.getContext('2d')}catch{}
const TAU=Math.PI*2;
function hyperPoints(t){let a=t*.65,b=t*.43,c=t*.3;return Array.from({length:16},(_,i)=>{let x=i&1?1:-1,y=i&2?1:-1,z=i&4?1:-1,w=i&8?1:-1;let X=x*Math.cos(a)-w*Math.sin(a),W=x*Math.sin(a)+w*Math.cos(a);let Y=y*Math.cos(b)-W*Math.sin(b),WW=y*Math.sin(b)+W*Math.cos(b);let Z=z*Math.cos(c)-WW*Math.sin(c),W3=z*Math.sin(c)+WW*Math.cos(c),d=2.7/(4-W3);return [X*d,Y*d,Z*d]})}
function fallback(){if(!ctx)return;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);let cx=width/2,cy=height/2,r=Math.min(width,height)*.29;
 const haze=ctx.createRadialGradient(cx,cy,0,cx,cy,r*1.85);haze.addColorStop(0,'#9cbfe466');haze.addColorStop(.55,'#8dcce022');haze.addColorStop(1,'transparent');ctx.fillStyle=haze;ctx.fillRect(0,0,width,height);
 for(let i=0;i<160;i++){let a=i*2.399963+time*.05,d=r*(1.25+(i%31)/25);let x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*.82;ctx.globalAlpha=.22+(i%4)*.09;ctx.fillStyle=i%5?'#a7dfff':'#d1e1ef';ctx.fillRect(x,y,i%9===0?1.9:1,i%9===0?1.9:1)}ctx.globalAlpha=1;
 for(let i=0;i<4;i++){let a=time*.42+i*.85+angleX;ctx.save();ctx.translate(cx,cy);ctx.rotate(a);let R=r*(1.15+i*.15),Ry=r*(mode==='helix'?.61:.29+i*.09),b=time*(1+i*.2)+i*1.3;ctx.strokeStyle=i%2?'#b6c9ef':'#9ddded';ctx.globalAlpha=.47;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,R,Ry,0,0,TAU);ctx.stroke();ctx.globalAlpha=.94;ctx.lineWidth=2.4;ctx.shadowBlur=10;ctx.shadowColor=ctx.strokeStyle;ctx.beginPath();ctx.ellipse(0,0,R,Ry,0,b-.65,b);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(R*Math.cos(b),Ry*Math.sin(b),4,0,TAU);ctx.fill();ctx.restore()}
 if(mode==='tesseract'){const a=time*.38+angleX,b=angleY+.4,pts=hyperPoints(time).map(([x,y,z])=>{let X=x*Math.cos(a)-z*Math.sin(a),Z=x*Math.sin(a)+z*Math.cos(a),Y=y*Math.cos(b)-Z*Math.sin(b),Z2=y*Math.sin(b)+Z*Math.cos(b);const d=3/(4.3-Z2);return[cx+X*r*d,cy+Y*r*d,Z2]});ctx.lineWidth=1.7;ctx.shadowBlur=8;ctx.shadowColor='#bbdef4';ctx.strokeStyle='#bbdef4';for(let i=0;i<16;i++)for(let bit=1;bit<=8;bit*=2)if(!(i&bit)){let a=pts[i],b=pts[i|bit];ctx.globalAlpha=.6;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}for(let i=0;i<16;i++){let p=pts[i];ctx.globalAlpha=1;ctx.fillStyle=i&8?'#d2e0f3':'#ccedf7';ctx.beginPath();ctx.arc(p[0],p[1],3.4,0,TAU);ctx.fill()}ctx.shadowBlur=0;ctx.globalAlpha=1;return}
 let points=[];for(let i=0;i<120;i++){let z=1-2*(i+.5)/120,phi=i*2.399963+time*.75+angleX,rr=Math.sqrt(1-z*z),x=Math.cos(phi)*rr,y=Math.sin(phi)*rr,yy=y*Math.cos(angleY+.45)-z*Math.sin(angleY+.45),zz=y*Math.sin(angleY+.45)+z*Math.cos(angleY+.45),k=mode==='burst'?1+.12*Math.sin(time*3+i*.12):1;points.push([cx+x*r*k,cy+yy*r*k,zz])}
 for(let i=0;i<points.length;i++){let a=points[i];for(let j=i+1;j<Math.min(i+14,points.length);j++){let b=points[j];if(Math.hypot(a[0]-b[0],a[1]-b[1])<r*.31){ctx.globalAlpha=.14+(a[2]+1)*.13;ctx.strokeStyle='#a7d5ef';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}ctx.globalAlpha=.5+(a[2]+1)*.21;ctx.fillStyle=i%7?'#b7e6f5':'#c6daee';ctx.beginPath();ctx.arc(a[0],a[1],1.7+(a[2]+1)*.55,0,TAU);ctx.fill()}ctx.globalAlpha=1
}
function dropEngine(){if(engine){try{engine.dispose()}catch{}engine=null}webgl.hidden=true;canvas.hidden=!ctx;status.textContent=ctx?'CANVAS FALLBACK':'STATIC PREVIEW'}
function draw(){if(engine){try{engine.draw(time,angleX,angleY,mode)}catch{dropEngine();fallback()}}else fallback();stage.dataset.frame=String((Number(stage.dataset.frame)||0)+1);stage.classList.toggle('core-rendered',Boolean(engine||ctx))}
function resize(){const r=stage.getBoundingClientRect();width=Math.max(1,Math.round(r.width));height=Math.max(1,Math.round(r.height));ratio=Math.min(devicePixelRatio||1,1.5);canvas.width=width*ratio;canvas.height=height*ratio;if(engine)try{engine.resize(width,height,ratio)}catch{dropEngine()}draw()}
// The core is explicitly an autoplay experience. Reduced-motion keeps this
// one model gently moving, while the site's decorative animations remain reduced.
function allowed(){return !window.portfolioIsInteracting?.()&&visible&&!document.hidden}
function tick(now){
 frame=0;if(!allowed()){last=0;return}
 const gentle=reduced.matches,interval=gentle?1000/24:1000/60;
 if(!last||now-last>=interval-.5){time+=last?Math.min(.075,(now-last)/1000)*(gentle?.35:1):0;last=now;draw()}
 frame=requestAnimationFrame(tick);
}
function sync(){
 const play=allowed();
 stage.dataset.motion=play?'playing':'idle-paused';
 stage.dataset.motionReason=document.hidden?'hidden':!visible?'offscreen':!play?'interaction':reduced.matches?'gentle-auto':'idle';
 if(!play){if(frame)cancelAnimationFrame(frame);frame=0;last=0;return}
 if(!frame){last=0;frame=requestAnimationFrame(tick)}
}
if(ctx){canvas.hidden=false;status.textContent='CANVAS FALLBACK'}else canvas.hidden=true;
modes.hidden=false;const labels={orbit:'Orbital lattice',helix:'Spatial helix',burst:'Energy pulse',tesseract:'4D hypercube projection'};for(const btn of modes.querySelectorAll('button'))btn.addEventListener('click',()=>{mode=btn.dataset.mode;for(const b of modes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===btn));note.textContent=labels[mode];draw()});
window.addEventListener('portfolio-idle-change',sync);if(reduced.addEventListener)reduced.addEventListener('change',sync);else reduced.addListener?.(sync);if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);else window.addEventListener('resize',resize);
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()}).observe(stage);
document.addEventListener('visibilitychange',sync);window.addEventListener('pageshow',sync);window.addEventListener('focus',sync);webgl.addEventListener('webglcontextlost',e=>{e.preventDefault();dropEngine();draw()});resize();sync();
if(window.WebGL2RenderingContext){let probe=document.createElement('canvas'),gl=null;try{gl=probe.getContext('webgl2')}catch{}if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();import('./core-webgl.v4.js?v=4.3').then(({createCore})=>{try{engine=createCore(webgl);webgl.hidden=false;canvas.hidden=true;status.textContent='WEBGL · THREE.JS';resize();sync()}catch{dropEngine();draw()}}).catch(()=>{dropEngine();draw()})}}
