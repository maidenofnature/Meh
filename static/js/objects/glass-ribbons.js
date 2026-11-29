import * as THREE from '../vendor/three.module.js';
import { livingMaterial } from '../shaders/deformation.js';
import { smoothSeams,setPresence } from './body-geometry.js';

export function createRibbons(quality) {
  const group=new THREE.Group();
  const material=livingMaterial(THREE,{
    color:0xb99aff,metalness:.06,roughness:.09,transmission:.84,thickness:.18,
    ior:1.46,iridescence:.2,clearcoat:1,envMapIntensity:1.8,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,dispersion:.035,
  },.018);
  const n=quality?180:90,m=12;
  for(let k=0;k<2;k++) {
    const vertices=[],indices=[];
    // One turn, not a double-covered strip: no coincident glass faces.
    for(let i=0;i<=n;i++) {
      const a=i/n*Math.PI*2;
      for(let j=0;j<=m;j++) {
        const b=j/m*Math.PI*2,w=.27*Math.cos(b),d=.038*Math.sin(b);
        const radius=1.16+.055*Math.cos(3*a)+w*Math.cos(a/2)-d*Math.sin(a/2);
        vertices.push(radius*Math.cos(a),.24*Math.sin(2*a)+w*Math.sin(a/2)+d*Math.cos(a/2),radius*Math.sin(a));
        if(i<n&&j<m){const q=i*(m+1)+j;indices.push(q,q+m+1,q+1,q+1,q+m+1,q+m+2);}
      }
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);smoothSeams(geometry);
    const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=30+k;group.add(mesh);
  }
  return {group,update(time,weight) {
    group.visible=weight>0.0001;setPresence(material,weight,{glass:true});
    material.userData.uniforms.uTime.value=time;
    group.rotation.set(.2,time*.04,.15);
    group.children.forEach((mesh,i)=>{
      mesh.rotation.set(.55+i*.95+(1-weight)*.2,.3+i*.6,.3+Math.sin(time*.16+i)*.06);
      mesh.scale.setScalar((1-i*.18)*(.78+weight*.22));
    });
  }};
}
