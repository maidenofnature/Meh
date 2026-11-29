// Displace after morphing so the membrane retains its living movement.
export function livingMaterial(THREE,options,strength=.055) {
  const material=new THREE.MeshPhysicalMaterial(options);
  const uniforms={uTime:{value:0},uStrength:{value:strength}};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`uniform float uTime;uniform float uStrength;\n${shader.vertexShader}`.replace(
      '#include <morphtarget_vertex>',
      `#include <morphtarget_vertex>
       vec3 organicP=transformed;
       float a=organicP.x*3.1+uTime*.42;
       float b=organicP.y*2.7-uTime*.31;
       float c=organicP.z*4.2+organicP.y*2.+uTime*.28;
       float wave=sin(a)*cos(b)+sin(c)*.45;
       vec3 organicN=normalize(objectNormal);
       vec3 grad=vec3(3.1*cos(a)*cos(b),-2.7*sin(a)*sin(b)+.9*cos(c),1.89*cos(c));
       transformed+=organicN*wave*uStrength;
       #ifndef FLAT_SHADED
         vec3 tangentGrad=grad-organicN*dot(grad,organicN);
         vNormal=normalize(normalMatrix*normalize(organicN-uStrength*tangentGrad));
       #endif`
    );
  };
  material.customProgramCacheKey=()=> 'havva-living-v2';
  material.userData.uniforms=uniforms;return material;
}

export const particleVertex=`
uniform float uTime;uniform float uSpread;uniform float uPixelRatio;
attribute float aSize;varying float vAlpha;
void main(){
  vec3 p=position;
  p.x+=sin(uTime*.14+p.y*1.4)*.12;
  p.y+=cos(uTime*.12+p.z)*.13;
  p+=normalize(position)*uSpread;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(aSize*uPixelRatio*(40./max(.1,-mv.z)),1.,7.);
  vAlpha=.35+.25*sin(position.x*5.+uTime*.5);
}`;
export const particleFragment=`
varying float vAlpha;
void main(){
  float glow=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));
  gl_FragColor=vec4(.74,.56,1.,glow*glow*vAlpha);
}`;
