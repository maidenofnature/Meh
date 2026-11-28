import * as THREE from '../vendor/three.module.js';
export function createRibbons(quality){
 const group=new THREE.Group();
 const material=new THREE.MeshPhysicalMaterial({color:0xb99aff,metalness:.04,roughness:.075,transmission:.85,thickness:.22,ior:1.46,iridescence:.18,clearcoat:1,envMapIntensity:2,transparent:true,side:THREE.DoubleSide});
 // A closed two-turn Möbius parameterization, with rounded elliptical cross section.
 for(let k=0;k<2;k++){
 const n=quality?240:120,m=16,verts=[],indices=[];
 for(let i=0;i<=n;i++){const a=i/n*Math.PI*4;for(let j=0;j<=m;j++){const b=j/m*Math.PI*2,w=.23*Math.cos(b),d=.045*Math.sin(b),r=1.02+w*Math.cos(a/2)-d*Math.sin(a/2);verts.push(r*Math.cos(a),w*Math.sin(a/2)+d*Math.cos(a/2)+.12*Math.sin(2*a),r*Math.sin(a));if(i<n&&j<m){const q=i*(m+1)+j;indices.push(q,q+m+1,q+1,q+1,q+m+1,q+m+2);}}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,material);mesh.rotation.set(.55+k*1.15,.3+k*.6,.3);mesh.scale.setScalar(1-k*.22);group.add(mesh);
 }
 return {group,update(t,w){group.visible=w>.005;material.opacity=w;group.rotation.set(.25*Math.sin(t*.18),t*.09,.25);}};
}
