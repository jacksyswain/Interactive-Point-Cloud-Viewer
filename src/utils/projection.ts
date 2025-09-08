import { mat4, vec4 } from 'gl-matrix'

// A tiny projection helper used by both renderer and tests
export function projectPoint(pt:[number,number,number], canvas:HTMLCanvasElement){
  const aspect = canvas.width / canvas.height
  const proj = mat4.create()
  mat4.perspective(proj, Math.PI/4, aspect, 0.1, 1000)
  const view = mat4.create()
  mat4.translate(view, view, [0,0,-300])
  const pv = mat4.create()
  mat4.mul(pv, proj, view)

  const v = vec4.fromValues(pt[0], pt[1], pt[2], 1)
  vec4.transformMat4(v, v, pv)
  if(v[3] !== 0){ v[0]/=v[3]; v[1]/=v[3]; }
  const x = (v[0]*0.5 + 0.5) * canvas.width / devicePixelRatio
  const y = (-v[1]*0.5 + 0.5) * canvas.height / devicePixelRatio
  return [x,y]
}
