import * as THREE from '../vendor/three.module.js';
import { livingMaterial } from '../shaders/deformation.js';
import { createBodyGeometry,setPresence } from './body-geometry.js';

export function createLiquid(quality,geometry=createBodyGeometry(quality)) {
  const material=livingMaterial(THREE,{
    color:0xb09cdd,metalness:1,roughness:.16,clearcoat:1,clearcoatRoughness:.08,
    iridescence:.22,iridescenceIOR:1.45,envMapIntensity:2.1,transparent:true,
    transmission:.06,thickness:.45,dispersion:.035,
  },.055);
  const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=20;
  const chrome=new THREE.Color(0xb09cdd),membrane=new THREE.Color(0x7950c8);
  return {group:mesh,update(time,weights) {
    // Ribbon topology is intentionally separate. Only closed surfaces morph.
    const weight=weights[1]+weights[5],phase=weight>0?weights[5]/weight:0;
    mesh.visible=weight>0.0001;setPresence(material,weight);
    mesh.morphTargetInfluences[0]=phase;
    material.userData.uniforms.uTime.value=time;
    material.userData.uniforms.uStrength.value=.055+phase*.065;
    material.metalness=1-phase*.82;
    material.roughness=.16+phase*.05;
    // Keep transmission enabled: no shader variant changes during a transition.
    material.transmission=.06+phase*.49;
    material.color.copy(chrome).lerp(membrane,phase);
    mesh.scale.setScalar(.92+.08*weight);
    mesh.rotation.set(.2,time*.04,-.22);
  }};
}
