import React from 'react'
import { Link } from 'react-router-dom'
import GovernorOfficeModelViewer from '../components/visualizations/GovernorOfficeModelViewer'

export default function GovernorOfficeModelPage() {
  return (
    <main className="governor-model-page">
      <div className="governor-model-page__head">
        <div>
          <p>Archive Model</p>
          <h1>直隶总督署三维模型</h1>
          <span>从官府典藏案例进入，单独查看可旋转、缩放和平移的 GLB 建模。</span>
        </div>
        <Link to="/platform/governance-order#yamen-3d-sand-table">返回官府章节</Link>
      </div>

      <GovernorOfficeModelViewer />
    </main>
  )
}
