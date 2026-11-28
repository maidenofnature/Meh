import * as THREE from '../vendor/three.module.js';
import { livingMaterial } from '../shaders/deformation.js';

function ribbonGeometry(offset,segments){
  const vertices=[],uvs=[],indices=[];
  const widthSegments=8;
  for(let i=0;i<=segments;i++){
    const u=i/segments,a=u*Math.PI*2;
    for(let j=0;j<=widthSegments;j++){
      const v=j/widthSegments-.5,w=v*(.45+.28*Math.sin(a+offset));
      const r=1.25+w*Math.cos(a*1.5+offset);
      vertices.push(r*Math.cos(a+offset),Math.sin(a*2+offset)*.58+w*Math.sin(a*1.5+offset),r*Math.sin(a+offset));
      uvs.push(u,j/widthSegments);
      if(i<segments&&j<widthSegments){const k=i*(widthSegments+1)+j;indices.push(k,k+1,k+widthSegments+1,k+1,k+widthSegments+2,k+widthSegments+1);}
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
export function createRibbons(quality){
  const group=new THREE.Group();
  const material=livingMaterial(THREE,{
    color:0xb68cff,metalness:.18,roughness:.06,transmission:.88,thickness:.22,
    ior:1.5,iridescence:1,dispersion:.075,side:THREE.DoubleSide,transparent:true,
    clearcoat:1,envMapIntensity:2,opacity:1,
  },.035);
  for(let i=0;i<3;i++){
    const mesh=new THREE.Mesh(ribbonGeometry(i*2.1,quality?140:70),material);
    mesh.rotation.set(i*.6,i*.8,i*.5);group.add(mesh);
  }
  return {group,update(time,weight){group.visible=weight>.005;material.opacity=weight;material.userData.uniforms.uTime.value=time;group.rotation.y=time*.065;group.children.forEach((mesh,i)=>{mesh.rotation.z=i*.5+Math.sin(time*.23+i)*.14;mesh.scale.setScalar(.85+weight*.15);});}};
}
