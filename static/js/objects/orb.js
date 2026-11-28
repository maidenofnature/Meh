import * as THREE from '../vendor/three.module.js';
import { livingMaterial } from '../shaders/deformation.js';

export function createOrb(quality) {
  const group = new THREE.Group();
  const glass = livingMaterial(THREE, {
    color:0xb99aff, metalness:0, roughness:0.035, transmission:0.98,
    thickness:0.65, ior:1.45, iridescence:0.18, iridescenceIOR:1.3,
    clearcoat:1, clearcoatRoughness:0.06, envMapIntensity:1.8,
    transparent:true, opacity:0.28, side:THREE.FrontSide, dispersion:0.055,
  },0.045);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.63,quality?72:40,quality?48:28), glass);
  shell.renderOrder = 4;
  group.add(shell);

  const innerMaterial = livingMaterial(THREE, {
    color:0xb88aff,metalness:0.84,roughness:0.17,iridescence:.22,
    iridescenceIOR:1.5,clearcoat:1,envMapIntensity:2.3,
    emissive:0x35145f,emissiveIntensity:0.65,
  },0.11);
  const innerGeometry = new THREE.SphereGeometry(1,quality?96:48,quality?64:32);
  // Break mathematical regularity before applying the living shader.
  const p=innerGeometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=.83+.23*Math.sin(4*x+3*y)*Math.cos(4*z-2*y)+.14*Math.sin(7*y+3*z);
    p.setXYZ(i,x*r+.13*Math.sin(y*4),y*r*1.15,z*r+.12*Math.cos(x*5));
  }
  innerGeometry.computeVertexNormals();
  const inner=new THREE.Mesh(innerGeometry,innerMaterial);
  inner.rotation.set(.45,.2,-.6);
  group.add(inner);

  const haloMaterial=new THREE.ShaderMaterial({
    uniforms:{uWeight:{value:1},uColor:{value:new THREE.Color(0x9960ef)}},
    vertexShader:'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform float uWeight; uniform vec3 uColor; varying vec3 vN; varying vec3 vV; void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.5);gl_FragColor=vec4(uColor,f*.55*uWeight);}',
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  });
  const halo=new THREE.Mesh(new THREE.SphereGeometry(1.65,40,28),haloMaterial);
  group.add(halo);
  return {group,update(time,weight){
    group.visible=weight>.005;
    glass.opacity=.28*weight;
    inner.scale.setScalar(.9+weight*.1);
    inner.visible=weight>.005;
    innerMaterial.transparent=true; innerMaterial.opacity=weight;
    halo.visible=weight>.02; haloMaterial.uniforms.uWeight.value=weight;
    innerMaterial.userData.uniforms.uTime.value=time;
    glass.userData.uniforms.uTime.value=time;
    inner.rotation.y=time*.075;
    halo.scale.setScalar(1+Math.sin(time*.6)*.006);
  }};
}
