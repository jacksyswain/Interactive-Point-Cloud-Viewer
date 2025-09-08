import React, { useEffect, useRef, useState } from 'react'
import { mat4 } from 'gl-matrix'
import { projectPoint } from '../utils/projection'

type Point = { x:number,y:number,z:number, r:number,g:number,b:number, id:number }

function generatePoints(n:number): Float32Array {
  const a = new Float32Array(n*6)
  for(let i=0;i<n;i++){
    const base = i*6
    a[base+0] = (Math.random()-0.5)*200
    a[base+1] = (Math.random()-0.5)*200
    a[base+2] = (Math.random()-0.5)*200
    // rgb
    a[base+3] = Math.random()
    a[base+4] = Math.random()
    a[base+5] = Math.random()
  }
  return a
}

export default function PointCloudRenderer({ pointCount }: { pointCount:number }){
  const canvasRef = useRef<HTMLCanvasElement|null>(null)
  const glRef = useRef<WebGL2RenderingContext|null>(null)
  const bufRef = useRef<WebGLBuffer|null>(null)
  const animRef = useRef<number|undefined>(undefined)
  const [tooltip, setTooltip] = useState<{x:number;y:number;text:string}|null>(null)
  const dataRef = useRef<Float32Array | null>(null)

  useEffect(()=>{
    const canvas = canvasRef.current!
    canvas.width = Math.max(1, Math.floor(canvas.clientWidth * devicePixelRatio))
    canvas.height = Math.max(1, Math.floor(canvas.clientHeight * devicePixelRatio))
    const gl = canvas.getContext('webgl2') as WebGL2RenderingContext | null
    if(!gl) {
      console.error('WebGL2 not supported in this browser')
      return
    }
    glRef.current = gl

    const vert = `#version 300 es
    in vec3 position;
    in vec3 color;
    uniform mat4 u_proj;
    uniform float u_pointSize;
    out vec3 v_color;
    void main(){
      gl_Position = u_proj * vec4(position,1.0);
      gl_PointSize = u_pointSize;
      v_color = color;
    }`

    const frag = `#version 300 es
    precision highp float;
    in vec3 v_color;
    out vec4 outColor;
    void main(){
      float dist = length(gl_PointCoord - vec2(0.5));
      if(dist>0.5) discard;
      outColor = vec4(v_color,1.0);
    }`

    function compile(src:string,type:number){
      const s = gl.createShader(type)!
      gl.shaderSource(s,src)
      gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
        throw new Error(gl.getShaderInfoLog(s) || 'shader error')
      }
      return s
    }

    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(vert, gl.VERTEX_SHADER))
    gl.attachShader(prog, compile(frag, gl.FRAGMENT_SHADER))
    gl.linkProgram(prog)
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link error')

    const posLoc = gl.getAttribLocation(prog, 'position')
    const colorLoc = gl.getAttribLocation(prog, 'color')
    const projLoc = gl.getUniformLocation(prog,'u_proj')
    const pointSizeLoc = gl.getUniformLocation(prog,'u_pointSize')

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    // create VBO
    if(bufRef.current) gl.deleteBuffer(bufRef.current)
    const vbo = gl.createBuffer()!
    bufRef.current = vbo

    function upload(data:Float32Array){
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    }

    // initial data
    dataRef.current = generatePoints(pointCount)
    upload(dataRef.current)

    function render(){
      if(!canvas) return
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clearColor(0.95,0.95,1,1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(prog)

      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      const stride = 6*4
      gl.enableVertexAttribArray(posLoc)
      gl.vertexAttribPointer(posLoc,3,gl.FLOAT,false,stride,0)
      gl.enableVertexAttribArray(colorLoc)
      gl.vertexAttribPointer(colorLoc,3,gl.FLOAT,false,stride,3*4)

      // projection matrix: simple orbit camera
      const proj = mat4.create()
      const aspect = canvas.width / canvas.height
      mat4.perspective(proj, Math.PI/4, aspect, 0.1, 1000)
      // camera transform
      const view = mat4.create()
      mat4.translate(view, view, [0,0,-300])
      const pv = mat4.create()
      mat4.mul(pv, proj, view)
      gl.uniformMatrix4fv(projLoc, false, pv as any)

      // point size adaptive
      const total = dataRef.current!.length/6
      const pointSize = Math.max(1, Math.min(10, 200/Math.sqrt(total)))
      gl.uniform1f(pointSizeLoc, pointSize)

      gl.drawArrays(gl.POINTS, 0, total)

      animRef.current = requestAnimationFrame(render)
    }

    render()

    return ()=>{
      if(animRef.current) cancelAnimationFrame(animRef.current)
      gl.deleteBuffer(vbo)
      gl.getAttachedShaders(prog).forEach(s=>gl.deleteShader(s))
      gl.deleteProgram(prog)
    }
  }, [pointCount])

  // hover handler - project a small subset and find nearest point on mousemove
  useEffect(()=>{
    const canvas = canvasRef.current!
    function onMove(e:MouseEvent){
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left)
      const y = (e.clientY - rect.top)
      const data = dataRef.current
      if(!data) return
      const N = data.length/6
      const sample = Math.min(2000, N)
      let bestDist = Infinity
      let bestIdx = -1
      for(let i=0;i<sample;i++){
        const idx = Math.floor((i * N / sample))
        const base = idx*6
        const sx = projectPoint([data[base], data[base+1], data[base+2]], canvas)
        const dx = sx[0]-x
        const dy = sx[1]-y
        const d = dx*dx+dy*dy
        if(d<bestDist){ bestDist=d; bestIdx=idx }
      }
      if(bestIdx>=0 && bestDist < 80){
        const b = bestIdx*6
        setTooltip({x:e.clientX, y:e.clientY, text:`id:${bestIdx} x:${data[b].toFixed(2)} y:${data[b+1].toFixed(2)} z:${data[b+2].toFixed(2)}`})
      } else setTooltip(null)
    }
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mouseleave', ()=>setTooltip(null))
    return ()=>{
      canvas.removeEventListener('mousemove', onMove)
    }
  }, [])

  return (
    <div style={{width:'100%',height:'100%'}}>
      <canvas ref={canvasRef} style={{width:'100%',height:'100%'}} />
      {tooltip && <div className="tooltip" style={{left:tooltip.x+10, top:tooltip.y+10}}>{tooltip.text}</div>}
    </div>
  )
}
