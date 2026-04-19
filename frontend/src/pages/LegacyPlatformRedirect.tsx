import React from 'react'
import { Navigate, useParams } from 'react-router-dom'

const LEGACY_PAGE_REDIRECTS: Record<string, string> = {
  'overview/scope': '/platform/chapters/millennial-wood-stone',
  'overview/atlas': '/platform/chapters/millennial-wood-stone',
  'typologies/residences': '/platform/chapters/dwelling-wisdom',
  'typologies/government': '/platform/chapters/governance-order',
  'typologies/palaces': '/platform/chapters/ritual-apex',
  'typologies/bridges': '/platform/chapters/engineering-ingenuity',
  'knowledge/science': '/platform/chapters/craft-tradition',
  'knowledge/figures': '/platform/chapters/craft-tradition',
  'knowledge/texts': '/platform/chapters/craft-tradition',
  'conservation/priority': '/platform/chapters/craft-tradition',
}

const LEGACY_GROUP_REDIRECTS: Record<string, string> = {
  overview: '/platform/chapters',
  typologies: '/platform/chapters',
  knowledge: '/platform/chapters',
  conservation: '/platform/chapters',
}

export default function LegacyPlatformRedirect() {
  const params = useParams<{ legacyGroup: string; legacyPage?: string }>()
  const pageKey = params.legacyPage ? `${params.legacyGroup}/${params.legacyPage}` : ''

  if (pageKey && LEGACY_PAGE_REDIRECTS[pageKey]) {
    return <Navigate to={LEGACY_PAGE_REDIRECTS[pageKey]} replace />
  }

  if (params.legacyGroup && LEGACY_GROUP_REDIRECTS[params.legacyGroup]) {
    return <Navigate to={LEGACY_GROUP_REDIRECTS[params.legacyGroup]} replace />
  }

  return <Navigate to="/platform" replace />
}
