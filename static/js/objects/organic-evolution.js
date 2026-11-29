import * as THREE from '../vendor/three.module.js';
export function createEvolution(quality){
 const group=new THREE.Group();
 const material=new THREE.MeshPhysicalMaterial({color:0xc4a4ff,metalness:.85,roughness:.14,clearcoat:1,iridescence:.15,envMapIntensity:2,transparent:true});
 // Lorenz strange attractor: integrate a deterministic dynamical system.
 let x=.1,y=0,z=0;const pts=[];for(let i=0;i<6500;i++){const dx=10*(y-x),dy=x*(28-z)-y,dz=x*y-8/3*z;x+=dx*.004;y+=dy*.004;z+=dz*.004;if(i>900&&i%9===0)pts.push(new THREE.Vector3(x/15,(z-25)/15,y/18));}
 const curve=new THREE.CatmullRomCurve3(pts);const geo=new THREE.TubeGeometry(curve,quality?1500:650,.027,quality?10:6,false);const mesh=new THREE.Mesh(geo,material);mesh.renderOrder=24;group.add(mesh);
 return {group,update(t,w,growth=w){group.visible=w>.0001;material.opacity=w;material.depthWrite=w>.999;group.rotation.set(.2,t*.07,-.25);geo.setDrawRange(0,Math.floor(geo.index.count*THREE.MathUtils.smoothstep(growth,0,.85)/(geo.parameters.radialSegments*6))*(geo.parameters.radialSegments*6));}};
}
