import React, { useState } from 'react'
import PointCloudRenderer from './components/PointCloudRenderer'

export default function App() {
  const [count, setCount] = useState(200000)
  return (
    <div className="app">
      <div className="header">
        <strong>PointCloud Viewer</strong> — drag to pan, wheel to zoom, hover for details
        <div style={{float:'right'}}>
          Points: <input value={count} onChange={e=>setCount(Number(e.target.value))} style={{width:100}} />
        </div>
      </div>
      <div className="canvas-wrap" style={{height:'calc(100vh - 48px)'}}>
        <PointCloudRenderer pointCount={count} />
      </div>
    </div>
  )
}
