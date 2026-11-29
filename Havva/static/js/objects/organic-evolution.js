import * as THREE from '../vendor/three.module.js';

export function createEvolution(quality){
  const group=new THREE.Group();
  const material=new THREE.MeshPhysicalMaterial({color:0x9c8eac,metalness:.9,roughness:.22,iridescence:.8,clearcoat:1,envMapIntensity:1.8,transparent:true});
  const branches=[];
  function branch(start,direction,length,radius,depth,seed){
    const points=[start.clone()];
    const end=start.clone().addScaledVector(direction,length);
    for(let i=1;i<=5;i++){
      const t=i/5;
      points.push(start.clone().lerp(end,t).add(new THREE.Vector3(Math.sin(t*3+seed)*.18*Math.sin(t*Math.PI),Math.sin(t*4+seed)*.14,Math.cos(t*4+seed)*.18*Math.sin(t*Math.PI))));
    }
    const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),quality?26:14,radius,quality?7:5,false);
    const mesh=new THREE.Mesh(geo,material);mesh.renderOrder=24;mesh.userData.depth=depth;group.add(mesh);branches.push(mesh);
    if(depth>0){
      for(let side=-1;side<=1;side+=2){
        const next=direction.clone().applyAxisAngle(new THREE.Vector3(Math.sin(seed),.3,Math.cos(seed)).normalize(),side*(.58+.15*Math.sin(seed))).normalize();
        branch(end,next,length*.69,radius*.65,depth-1,seed+side*2.2);
      }
    }
  }
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    branch(new THREE.Vector3(0,-.9,0),new THREE.Vector3(Math.cos(a)*.5,.8,Math.sin(a)*.5).normalize(),.8,.048,quality?3:2,i*1.7);
  }
  return {group,update(time,weight,growth=weight){group.visible=weight>.0001;material.opacity=weight;material.depthWrite=weight>.999;group.rotation.y=time*.04;group.scale.setScalar(.7+.3*weight);branches.forEach(mesh=>{const total=mesh.geometry.index.count;const progress=THREE.MathUtils.smoothstep(growth,(3-mesh.userData.depth)*.1,.5+(3-mesh.userData.depth)*.14);mesh.geometry.setDrawRange(0,Math.floor(total*progress/(mesh.geometry.parameters.radialSegments*6))*(mesh.geometry.parameters.radialSegments*6));});}};
}
