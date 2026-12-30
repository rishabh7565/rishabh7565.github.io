import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,AmbientLight,PointLight,DirectionalLight, IcosahedronGeometry,TorusGeometry,SphereGeometry,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,LineSegments,LineBasicMaterial,Color,SRGBColorSpace,ACESFilmicToneMapping} from 'three';
export function createCore(canvas) {
 const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.setClearColor(0x000000,0);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
 const scene=new Scene(), camera=new PerspectiveCamera(42,1,.1,80); camera.position.set(0,0,7.3);
 scene.add(new AmbientLight(0x8ca8ff,1.1));const key=new DirectionalLight(0x91dfff,3.8);key.position.set(4,5,5);scene.add(key);const rim=new PointLight(0xbf6aff,65,18);rim.position.set(-4,-2,3);scene.add(rim);
 const root=new Group(), core=new Group(), rings=new Group();scene.add(root);root.add(core,rings);
 const solid=new Mesh(new IcosahedronGeometry(1.04,2),new MeshStandardMaterial({color:0x13263e,metalness:.78,roughness:.29,emissive:0x162855,emissiveIntensity:.44,flatShading:true}));core.add(solid);
 const shell=new Mesh(new IcosahedronGeometry(1.25,2),new MeshBasicMaterial({color:0x8efaff,wireframe:true,transparent:true,opacity:.35}));core.add(shell);
 const lattice=new Mesh(new IcosahedronGeometry(1.54,1),new MeshBasicMaterial({color:0xbaa2ff,wireframe:true,transparent:true,opacity:.28}));core.add(lattice);
 const glow=new Mesh(new SphereGeometry(.45,24,16),new MeshBasicMaterial({color:0x89faff,transparent:true,opacity:.82}));core.add(glow);
 const orbiters=[];
 for(let i=0;i<4;i++){
  const ring=new Group();ring.rotation.set(.55+i*.59,.4+i*.39,.35+i*.77);rings.add(ring);
  const radius=1.65+i*.18;const torus=new Mesh(new TorusGeometry(radius,.012+i*.002,6,112),new MeshBasicMaterial({color:i%2?0xb9a2ff:0x6df3fa,transparent:true,opacity:.54-i*.06}));ring.add(torus);
  const point=new Mesh(new SphereGeometry(.067+i*.008,12,8),new MeshBasicMaterial({color:i%2?0xeeabff:0xb2ffff}));ring.add(point);orbiters.push({point,radius,ring});
 }
 const coords=[], colors=[];const c=new Color();
 for(let i=0;i<820;i++){const n=(i*16807%2147483647)/2147483647;const z=1-2*(i+.5)/820,theta=i*2.39996323,rad=2.3+((i*73)%113)/113*1.5;coords.push(rad*Math.sqrt(1-z*z)*Math.cos(theta),rad*Math.sqrt(1-z*z)*Math.sin(theta),rad*z); c.set(i%5===0?0xd0a7ff:0x7ab8d6);colors.push(c.r,c.g,c.b);}
 const starsG=new BufferGeometry();starsG.setAttribute('position',new Float32BufferAttribute(coords,3));starsG.setAttribute('color',new Float32BufferAttribute(colors,3));const stars=new Points(starsG,new PointsMaterial({size:.021,vertexColors:true,transparent:true,opacity:.64,sizeAttenuation:true}));scene.add(stars);
 function resize(w,h,dpr){renderer.setPixelRatio(Math.min(dpr,1.65));renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=w/h<.8?9.1:7.3;camera.updateProjectionMatrix();}
 function draw(t,x,y,mode){root.rotation.y=t*.47+x;root.rotation.x=.25+y;core.rotation.z=t*.19;solid.rotation.y=t*.23;const pulse=1+Math.sin(t*2.2)*.035;solid.scale.setScalar(pulse);
 const stretch=mode==='helix'?1.35:mode==='burst'?1.22:1; lattice.scale.setScalar(stretch);shell.rotation.y=-t*.21; shell.scale.setScalar(mode==='burst'?1.18+.08*Math.sin(t*3):1); rings.rotation.z=t*.18; rings.scale.set(1,mode==='helix'?1.32:1,1); orbiters.forEach((o,i)=>{let a=t*(.75+i*.18)*(i%2?-1:1)+i*1.8;o.point.position.set(o.radius*Math.cos(a),o.radius*Math.sin(a),0);o.ring.rotation.z=.35+i*.77+t*.08*(i%2?1:-1);});stars.rotation.y=t*.045;renderer.render(scene,camera);}
 return {resize,draw,dispose(){renderer.dispose()}};
}
