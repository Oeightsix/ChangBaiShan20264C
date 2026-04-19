import React from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { PlatformSectionAnalytics } from '../components/platform/PlatformDataPanels'
import PlatformOverviewExplorer from '../components/platform/PlatformOverviewExplorer'
import { getPlatformGroupBySlug } from '../content/platformSite'

export default function PlatformSectionPage() {
  const params = useParams<{ groupSlug: string }>()
  const group = getPlatformGroupBySlug(params.groupSlug)

  if (!group) {
    return <Navigate to="/platform" replace />
  }

  if (group.slug === 'overview') {
    return (
      <div className="platform-section-page">
        <section className="platform-section-hero">
          <div>
            <span className="platform-section-kicker" style={{ color: group.accent }}>
              Section Hub
            </span>
            <h1>{group.title}</h1>
            <p>{group.description}</p>
          </div>
          <div className="platform-home-panel">
            <span>Section Role</span>
            <strong>全国地图入口 + 省域下钻 + 专题导流</strong>
            <p>这个栏目优先承担平台入口和地图浏览职责，然后再把用户引向更深的专题内容。</p>
          </div>
        </section>

        <PlatformOverviewExplorer />

        <PlatformSectionAnalytics groupSlug={group.slug} />

        <section className="platform-section-grid">
          {group.pages.map((page) => (
            <article key={page.id} className="platform-section-card">
              <span className="platform-card-kicker" style={{ color: page.accent }}>
                Topic Page
              </span>
              <h2>{page.title}</h2>
              <p>{page.description}</p>
              <div className="platform-card-meta">
                <strong>{page.summary}</strong>
              </div>
              <Link to={page.route} className="platform-inline-link">
                进入这个专题页
              </Link>
            </article>
          ))}
        </section>
      </div>
    )
  }

  return (
    <div className="platform-section-page">
      <section className="platform-section-hero">
        <span className="platform-section-kicker" style={{ color: group.accent }}>
          Section Hub
        </span>
        <h1>{group.title}</h1>
        <p>{group.description}</p>
      </section>

      <section className="platform-section-summary">
        <div className="platform-section-summary-card">
          <span>栏目定位</span>
          <strong>{group.summary}</strong>
        </div>
        <div className="platform-section-summary-card">
          <span>内容规模</span>
          <strong>{group.pages.length} 个嵌套页面</strong>
        </div>
        <div className="platform-section-summary-card">
          <span>浏览路径</span>
          <strong>栏目页 → 专题页 → 页内步骤</strong>
        </div>
      </section>

      <PlatformSectionAnalytics groupSlug={group.slug} />

      <section className="platform-section-grid">
        {group.pages.map((page) => (
          <article key={page.id} className="platform-section-card">
            <span className="platform-card-kicker" style={{ color: page.accent }}>
              Topic Page
            </span>
            <h2>{page.title}</h2>
            <p>{page.description}</p>
            <div className="platform-card-meta">
              <strong>{page.summary}</strong>
            </div>
            <Link to={page.route} className="platform-inline-link">
              进入这个页面
            </Link>
          </article>
        ))}
      </section>
    </div>
  )
}
