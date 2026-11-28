import * as THREE from '../vendor/three.module.js';
import { livingMaterial } from '../shaders/deformation.js';

export function createLiquid(quality) {
  const geometry=new THREE.SphereGeometry(1,quality?80:40,quality?56:28);
  const base=geometry.attributes.position;
  const shapes=[[],[],[]];
  for(let i=0;i<base.count;i++){
    const x=base.getX(i),y=base.getY(i),z=base.getZ(i);
    const theta=Math.atan2(z,x),phi=Math.acos(Math.max(-1,Math.min(1,y)));
    const r=1.28+.24*Math.sin(theta*3+phi*2)+.15*Math.cos(phi*5-theta*2);
    shapes[0].push(x*r,y*r*1.21,z*r*.95);
    const u=geometry.attributes.uv.getX(i),v=geometry.attributes.uv.getY(i);
    const a=u*Math.PI*2,band=(v-.5)*.75;
    const radius=1.1+band*Math.cos(a*1.5);
    shapes[1].push(radius*Math.cos(a),Math.sin(a*2)*.53+band*Math.sin(a*1.5),radius*Math.sin(a));
    const m=1.35+.16*Math.sin(theta*4+phi*3)+.12*Math.cos(phi*6);
    shapes[2].push(x*m*1.15,y*m*.83,z*m);
  }
  geometry.morphAttributes.position=shapes.map(points=>new THREE.Float32BufferAttribute(points,3));
  geometry.morphAttributes.normal=shapes.map(points=>{
    const target=new THREE.BufferGeometry();target.setIndex(geometry.index.clone());
    target.setAttribute('position',new THREE.Float32BufferAttribute(points,3));target.computeVertexNormals();
    const normals=target.attributes.normal.clone();target.dispose();return normals;
  });
  const material=livingMaterial(THREE,{
    color:0x918199,metalness:1,roughness:.16,clearcoat:1,clearcoatRoughness:.08,
    iridescence:1,iridescenceIOR:1.45,envMapIntensity:2.2,transparent:true,opacity:1,
  },.095);
  const mesh=new THREE.Mesh(geometry,material);
  const chromeColor=new THREE.Color(0x918199),membraneColor=new THREE.Color(0x8e60a8);
  return {group:mesh,update(time,weights){
    const weight=weights[1]+weights[2]+weights[5];
    mesh.visible=weight>.005;
    material.opacity=Math.min(1,weight);
    mesh.morphTargetInfluences[0]=weights[1]/Math.max(weight,.001);
    mesh.morphTargetInfluences[1]=weights[2]/Math.max(weight,.001);
    mesh.morphTargetInfluences[2]=weights[5]/Math.max(weight,.001);
    material.userData.uniforms.uTime.value=time;
    material.userData.uniforms.uStrength.value=.08+weights[5]*.16;
    material.metalness=1-weights[5]*.68;
    material.color.copy(chromeColor).lerp(membraneColor,weights[5]);
    mesh.rotation.set(.2+Math.sin(time*.12)*.08,time*.055,-.22);
  }};
}
