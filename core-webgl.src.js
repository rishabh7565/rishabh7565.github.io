import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,MeshPhysicalMaterial,MeshBasicMaterial,AmbientLight,PointLight,DirectionalLight,IcosahedronGeometry,TorusGeometry,SphereGeometry,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,LineSegments,LineBasicMaterial,Color,SRGBColorSpace,ACESFilmicToneMapping,ShaderMaterial,AdditiveBlending,BackSide} from 'three';
function hyperVertices(t){const a=t*.65,b=t*.43,c=t*.3;return Array.from({length:16},(_,i)=>{let x=i&1?1:-1,y=i&2?1:-1,z=i&4?1:-1,w=i&8?1:-1;let X=x*Math.cos(a)-w*Math.sin(a),W=x*Math.sin(a)+w*Math.cos(a);let Y=y*Math.cos(b)-W*Math.sin(b),WW=y*Math.sin(b)+W*Math.cos(b);let Z=z*Math.cos(c)-WW*Math.sin(c),W3=z*Math.sin(c)+WW*Math.cos(c);let d=2.7/(4-W3);return [X*d,Y*d,Z*d].map(v=>v*.98)})}
export function createCore(canvas) {
 const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.setClearColor(0x000000,0);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;
 const scene=new Scene(),camera=new PerspectiveCamera(43,1,.1,80);camera.position.set(0,0,7.6);
 scene.add(new AmbientLight(0xc8dff1,1.3));const key=new DirectionalLight(0xb4e2f4,4.7);key.position.set(4,5,6);scene.add(key);const rim=new PointLight(0x90b8ec,100,18);rim.position.set(-4,-2,3);scene.add(rim);
 const root=new Group(),core=new Group(),rings=new Group(),hyper=new Group();scene.add(root);root.add(core,rings,hyper);
 const solid=new Mesh(new IcosahedronGeometry(.97,4),new MeshPhysicalMaterial({color:0x476b8e,metalness:.63,roughness:.23,clearcoat:1,clearcoatRoughness:.12,iridescence:.85,emissive:0x264766,emissiveIntensity:.52,flatShading:true}));core.add(solid);
 const shell=new Mesh(new IcosahedronGeometry(1.19,2),new MeshBasicMaterial({color:0xb7ddf2,wireframe:true,transparent:true,opacity:.34}));core.add(shell);
 const lattice=new Mesh(new IcosahedronGeometry(1.48,1),new MeshBasicMaterial({color:0xc1d3ef,wireframe:true,transparent:true,opacity:.36}));core.add(lattice);
 const auraMat=new ShaderMaterial({transparent:true,depthWrite:false,side:BackSide,blending:AdditiveBlending,uniforms:{uTime:{value:0}},vertexShader:`varying vec3 vNormal;varying vec3 vPosition;void main(){vNormal=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vPosition=p.xyz;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 vNormal;varying vec3 vPosition;uniform float uTime;void main(){float rim=pow(1.-abs(dot(normalize(vNormal),normalize(-vPosition))),3.5);float wave=.55+.45*sin(uTime*2.4+vNormal.y*10.);gl_FragColor=vec4(mix(vec3(.34,.58,.85),vec3(.62,.86,.96),wave),rim*.5);}`});
 const aura=new Mesh(new SphereGeometry(1.23,40,30),auraMat);core.add(aura);
 const orbiters=[];
 for(let i=0;i<4;i++){
  const ring=new Group();ring.rotation.set(.55+i*.59,.4+i*.39,.35+i*.77);rings.add(ring);const radius=1.58+i*.19;
  const torus=new Mesh(new TorusGeometry(radius,.013+i*.002,6,112),new MeshBasicMaterial({color:i%2?0xc2d5eb:0x9fd8e8,transparent:true,opacity:.68-i*.07}));ring.add(torus);
  const arc=new Mesh(new TorusGeometry(radius,.031,8,42,Math.PI*.56),new MeshBasicMaterial({color:i%2?0xd3e2f4:0xd1edf9,transparent:true,opacity:.88}));ring.add(arc);
  const point=new Mesh(new SphereGeometry(.075+i*.008,12,8),new MeshBasicMaterial({color:i%2?0xe4edf6:0xcde9f8}));ring.add(point);orbiters.push({point,radius,ring,arc});
 }
 const pairs=[];for(let i=0;i<16;i++)for(let bit=1;bit<=8;bit*=2)if(!(i&bit))pairs.push([i,i|bit]);
 const hg=new BufferGeometry(),ha=new Float32BufferAttribute(new Float32Array(pairs.length*6),3);hg.setAttribute('position',ha);const hyperLines=new LineSegments(hg,new LineBasicMaterial({color:0xb4dff5,transparent:true,opacity:.92}));hyperLines.frustumCulled=false;hyper.add(hyperLines);
 const hv=Array.from({length:16},(_,i)=>{const m=new Mesh(new SphereGeometry(.055,12,8),new MeshBasicMaterial({color:i&8?0xc5d8ed:0xd1edf9}));hyper.add(m);return m});
 const coords=[],colors=[],c=new Color();for(let i=0;i<1100;i++){const z=1-2*(i+.5)/1100,theta=i*2.39996323,rad=2.35+((i*73)%113)/113*1.6;coords.push(rad*Math.sqrt(1-z*z)*Math.cos(theta),rad*Math.sqrt(1-z*z)*Math.sin(theta),rad*z);c.set(i%5===0?0xd2e0ee:0x9abed5);colors.push(c.r,c.g,c.b);}
 const starsG=new BufferGeometry();starsG.setAttribute('position',new Float32BufferAttribute(coords,3));starsG.setAttribute('color',new Float32BufferAttribute(colors,3));const stars=new Points(starsG,new PointsMaterial({size:.027,vertexColors:true,transparent:true,opacity:.72,sizeAttenuation:true}));scene.add(stars);
 const dustG=new BufferGeometry(),dust=[];for(let i=0;i<240;i++){const a=i*2.399963,r=1.2+(i%17)*.062;dust.push(Math.cos(a)*r,Math.sin(a)*r,Math.sin(i*.63)*.4)}dustG.setAttribute('position',new Float32BufferAttribute(dust,3));const dustCloud=new Points(dustG,new PointsMaterial({color:0xb8e3ef,size:.022,transparent:true,opacity:.62}));root.add(dustCloud);
 function resize(w,h,dpr){renderer.setPixelRatio(Math.min(dpr,1.55));renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=w/h<.8?9.5:7.6;camera.updateProjectionMatrix();}
 function draw(t,x,y,mode){const is4=mode==='tesseract';core.visible=!is4;hyper.visible=is4;root.rotation.y=t*.5+x;root.rotation.x=.28+y;core.rotation.z=t*.19;solid.rotation.y=t*.23;auraMat.uniforms.uTime.value=t;solid.scale.setScalar(1+Math.sin(t*2.2)*.04);lattice.scale.setScalar(mode==='helix'?1.39:mode==='burst'?1.22:1);shell.rotation.y=-t*.21;shell.scale.setScalar(mode==='burst'?1.28+.09*Math.sin(t*3):1);rings.rotation.z=t*.18;rings.scale.set(1,mode==='helix'?1.3:1,1);
 orbiters.forEach((o,i)=>{const a=t*(.86+i*.16)*(i%2?-1:1)+i*1.8;o.point.position.set(o.radius*Math.cos(a),o.radius*Math.sin(a),0);o.arc.rotation.z=a-.55;o.ring.rotation.z=.35+i*.77+t*.08*(i%2?1:-1);});
 if(is4){const vertices=hyperVertices(t);let k=0;for(const [a,b] of pairs){for(const v of [vertices[a],vertices[b]])for(const value of v)ha.array[k++]=value;}ha.needsUpdate=true;hv.forEach((m,i)=>m.position.set(...vertices[i]));}dustCloud.rotation.z=-t*.27;dustCloud.rotation.y=t*.2;stars.rotation.y=t*.045;renderer.render(scene,camera);}
 return {resize,draw,dispose(){scene.traverse(o=>{o.geometry?.dispose();if(o.material?.dispose)o.material.dispose()});renderer.dispose()}};
}
