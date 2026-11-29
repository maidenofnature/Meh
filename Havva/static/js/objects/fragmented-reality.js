import * as THREE from '../vendor/three.module.js';

export function createFragments(quality){
  const geometry=new THREE.IcosahedronGeometry(1.4,quality?3:2);
  const positions=geometry.attributes.position;
  const centers=[],directions=[],seeds=[];
  for(let i=0;i<positions.count;i+=3){
    const center=new THREE.Vector3();for(let j=0;j<3;j++)center.add(new THREE.Vector3().fromBufferAttribute(positions,i+j));center.divideScalar(3);
    const direction=center.clone().normalize();const seed=Math.sin(i*127.1)*.5+.5;
    for(let j=0;j<3;j++){centers.push(center.x,center.y,center.z);directions.push(direction.x,direction.y,direction.z);seeds.push(seed);}
  }
  geometry.setAttribute('aCenter',new THREE.Float32BufferAttribute(centers,3));geometry.setAttribute('aDirection',new THREE.Float32BufferAttribute(directions,3));geometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));
  const uniforms={uExplode:{value:0},uTime:{value:0}};
  const material=new THREE.MeshPhysicalMaterial({color:0xbba6dc,metalness:.28,roughness:.09,transmission:.6,thickness:.16,iridescence:1,side:THREE.DoubleSide,transparent:true,depthWrite:false,envMapIntensity:2,clearcoat:1,dispersion:.055});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`attribute vec3 aCenter;attribute vec3 aDirection;attribute float aSeed;uniform float uExplode;uniform float uTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 local=position-aCenter;
    float angle=uExplode*(aSeed-.5)*2.;
    mat2 spin=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
    local.xy=spin*local.xy;
    transformed=aCenter+local*(1.-uExplode*.12)+aDirection*uExplode*(.5+aSeed*.65);
    transformed.y+=sin(uTime*.35+aSeed*12.)*.025*uExplode;`).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float normalAngle=uExplode*(aSeed-.5)*2.;
    mat2 normalSpin=mat2(cos(normalAngle),-sin(normalAngle),sin(normalAngle),cos(normalAngle));
    objectNormal.xy=normalSpin*objectNormal.xy;`);
  };
  const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=40;mesh.frustumCulled=false;
  return {group:mesh,update(time,weight,phase){mesh.visible=weight>.0001;material.opacity=weight;uniforms.uTime.value=time;uniforms.uExplode.value=Math.sin(phase*Math.PI)*.55;mesh.rotation.set(.2,time*.045,.15);}};
}
