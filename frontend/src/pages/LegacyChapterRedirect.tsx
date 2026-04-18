import React from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { getPlatformPageByChapterOrder } from '../content/platformSite'

export default function LegacyChapterRedirect() {
  const params = useParams<{ id: string }>()
  const location = useLocation()
  const order = Number(params.id)
  const page = getPlatformPageByChapterOrder(order)

  if (!page) {
    return <Navigate to="/platform" replace />
  }

  return <Navigate to={`${page.route}${location.search}${location.hash}`} replace />
}
