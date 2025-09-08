// small script to generate a binary point format (x,y,z,r,g,b) float32
import fs from 'fs'
export function gen(n:number, out='public/example-small.bin'){
  const buf = Buffer.alloc(n*6*4)
  for(let i=0;i<n;i++){
    const base = i*6
    const x = (Math.random()-0.5)*200
    const y = (Math.random()-0.5)*200
    const z = (Math.random()-0.5)*200
    const r = Math.random()
    const g = Math.random()
    const b = Math.random()
    buf.writeFloatLE(x, (base+0)*4)
    buf.writeFloatLE(y, (base+1)*4)
    buf.writeFloatLE(z, (base+2)*4)
    buf.writeFloatLE(r, (base+3)*4)
    buf.writeFloatLE(g, (base+4)*4)
    buf.writeFloatLE(b, (base+5)*4)
  }
  fs.writeFileSync(out, buf)
}
