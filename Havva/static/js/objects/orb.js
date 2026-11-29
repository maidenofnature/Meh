import * as THREE from '../vendor/three.module.js';
import { livingMaterial } from '../shaders/deformation.js';
import { createBodyGeometry,setPresence } from './body-geometry.js';

export function createOrb(quality,geometry=createBodyGeometry(quality)) {
  const group=new THREE.Group();
  const glass=livingMaterial(THREE,{
    color:0xb99aff,metalness:0,roughness:.045,transmission:.95,thickness:.55,
    ior:1.45,iridescence:.22,clearcoat:1,envMapIntensity:1.6,
    transparent:true,opacity:.3,depthWrite:false,dispersion:.045,
  },.012);
  const shell=new THREE.Mesh(new THREE.SphereGeometry(1.63,quality?64:40,quality?44:28),glass);
  shell.renderOrder=60;group.add(shell);
  const innerMaterial=livingMaterial(THREE,{
    color:0xb88aff,metalness:.85,roughness:.18,iridescence:.22,clearcoat:1,
    envMapIntensity:2.1,emissive:0x35145f,emissiveIntensity:.35,transparent:true,
  },.055);
  const inner=new THREE.Mesh(geometry,innerMaterial);inner.renderOrder=10;group.add(inner);
  const haloMaterial=new THREE.ShaderMaterial({
    uniforms:{uWeight:{value:1}},
    vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform float uWeight;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.5);gl_FragColor=vec4(.51,.25,.76,f*.32*uWeight);}',
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  });
  const halo=new THREE.Mesh(new THREE.SphereGeometry(1.65,32,24),haloMaterial);halo.renderOrder=70;group.add(halo);
  return {group,update(time,weight) {
    group.visible=weight>0.0001;
    setPresence(glass,.3*weight,{glass:true});setPresence(innerMaterial,weight);
    // The interior and next chrome state share geometry, pose and clock.
    inner.scale.setScalar(.75+.17*(1-weight));
    inner.rotation.set(.2,time*.04,-.22);
    innerMaterial.userData.uniforms.uTime.value=time;
    glass.userData.uniforms.uTime.value=time;
    haloMaterial.uniforms.uWeight.value=weight;
  }};
}
