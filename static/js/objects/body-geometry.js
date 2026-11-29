import * as THREE from '../vendor/three.module.js';

// Average the duplicated UV-seam and pole normals without changing topology.
export function smoothSeams(geometry) {
  geometry.computeVertexNormals();
  const position=geometry.attributes.position,normal=geometry.attributes.normal,groups=new Map();
  for(let i=0;i<position.count;i++) {
    const key=`${Math.round(position.getX(i)*1e5)},${Math.round(position.getY(i)*1e5)},${Math.round(position.getZ(i)*1e5)}`;
    let group=groups.get(key);
    if(!group){group={indices:[],sum:new THREE.Vector3()};groups.set(key,group);}
    group.indices.push(i);group.sum.add(new THREE.Vector3().fromBufferAttribute(normal,i));
  }
  for(const {indices,sum} of groups.values()) {
    sum.normalize();for(const i of indices)normal.setXYZ(i,sum.x,sum.y,sum.z);
  }
  normal.needsUpdate=true;
  return geometry;
}

export function createBodyGeometry(quality) {
  const geometry=new THREE.SphereGeometry(1,quality?72:40,quality?48:28);
  const position=geometry.attributes.position,membrane=[];
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    // Cartesian fields have exactly the same value at every seam/pole copy.
    const r=1.22+.20*Math.sin(2.7*x+1.9*y)*Math.cos(2.4*z-1.5*y)+.10*Math.sin(3*y+z);
    const m=1.24+.18*Math.sin(2.2*x+2.7*z)*Math.cos(2.6*y)+.10*Math.cos(3.4*z+1.9*y);
    position.setXYZ(i,x*r,y*r*1.13,z*r*.95);
    membrane.push(x*m*1.12,y*m*.86,z*m);
  }
  smoothSeams(geometry);
  const target=new THREE.BufferGeometry();target.setIndex(geometry.index.clone());
  target.setAttribute('position',new THREE.Float32BufferAttribute(membrane,3));smoothSeams(target);
  geometry.morphAttributes.position=[target.attributes.position.clone()];
  geometry.morphAttributes.normal=[target.attributes.normal.clone()];
  target.dispose();return geometry;
}

export function setPresence(material,weight,{glass=false}={}) {
  material.opacity=Math.max(0,Math.min(1,weight));
  // Translucent outgoing surfaces must not hide the arriving sculpture.
  material.depthWrite=!glass&&weight>.999;
}
