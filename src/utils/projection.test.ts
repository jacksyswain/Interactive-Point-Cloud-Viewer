import { describe, it, expect } from 'vitest'
import { projectPoint } from './projection'

// fake canvas
function makeCanvas(w:number,h:number){
  const c = { width: w, height: h, getBoundingClientRect: ()=>({left:0,top:0}) } as unknown as HTMLCanvasElement
  return c
}

describe('projection', ()=>{
  it('projects center point to center screen', ()=>{
    const c = makeCanvas(800,600)
    const p = projectPoint([0,0,0], c)
    expect(Math.abs(p[0]-800/2)).toBeLessThan(40)
    expect(Math.abs(p[1]-600/2)).toBeLessThan(40)
  })
})
