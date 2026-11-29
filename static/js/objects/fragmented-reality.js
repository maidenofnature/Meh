import * as THREE from '../vendor/three.module.js';
export function createFragments(quality){
 const group=new THREE.Group(),parts=[];const mat=new THREE.MeshPhysicalMaterial({color:0xc3a5ff,metalness:.12,roughness:.1,transmission:.65,thickness:.18,clearcoat:1,transparent:true,depthWrite:false,envMapIntensity:2});
 const count=quality?48:28;for(let i=0;i<count;i++){const y=1-2*(i+.5)/count,a=i*2.399963,r=Math.sqrt(1-y*y);const dir=new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a));const geo=new THREE.SphereGeometry(.29,quality?18:12,12,0,Math.PI*2,0,Math.PI);const mesh=new THREE.Mesh(geo,mat);mesh.scale.set(.75,1.45,.25);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);mesh.renderOrder=40+i;group.add(mesh);parts.push({mesh,dir});}
 return {group,update(t,w,phase){group.visible=w>.0001;mat.opacity=w;const spread=.06+.48*Math.sin(phase*Math.PI);parts.forEach(({mesh,dir},i)=>{mesh.position.copy(dir).multiplyScalar(1.13+spread*(.5+.5*Math.sin(i*2.1))+.02*Math.sin(t*.35+i)*Math.sin(phase*Math.PI));});group.rotation.set(.25,t*.075,.15);}};
}
