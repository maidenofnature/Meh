// The physical material retains Three's lighting, transmission and iridescence.
// Only its surface is displaced; every state shares this slow organic pulse.
export function livingMaterial(THREE, options, strength = 0.07) {
  const material = new THREE.MeshPhysicalMaterial(options);
  const uniforms = { uTime: { value: 0 }, uStrength: { value: strength } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `uniform float uTime; uniform float uStrength;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float wave = sin(position.x * 3.1 + uTime * .42) * cos(position.y * 2.7 - uTime * .31)
                  + sin(position.z * 4.2 + position.y * 2.0 + uTime * .28) * .45;
       transformed += normal * wave * uStrength;`
    );
  };
  material.customProgramCacheKey = () => 'havva-living-v1';
  material.userData.uniforms = uniforms;
  return material;
}

export const particleVertex = `
uniform float uTime;
uniform float uSpread;
uniform float uPixelRatio;
attribute float aSize;
varying float vAlpha;
void main(){
  vec3 p = position;
  p.x += sin(uTime * .14 + p.y * 1.4) * .12;
  p.y += cos(uTime * .12 + p.z) * .13;
  p += normalize(position) * uSpread;
  vec4 mv = modelViewMatrix * vec4(p,1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(7.0, aSize * uPixelRatio * (40.0 / -mv.z));
  vAlpha = .35 + .25 * sin(position.x * 5.0 + uTime * .5);
}`;
export const particleFragment = `
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - .5);
  float glow = 1.0 - smoothstep(0.0,.5,d);
  gl_FragColor = vec4(vec3(.74,.56,1.), glow * glow * vAlpha);
}`;
