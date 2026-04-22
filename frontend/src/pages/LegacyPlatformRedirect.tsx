import React from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { isPresentPath, toModeRoute } from '../utils/routeMode'

const LEGACY_PAGE_REDIRECTS: Record<string, string> = {
  'chapters/millennial-wood-stone': '/platform/millennial-wood-stone',
  'chapters/dwelling-wisdom': '/platform/dwelling-wisdom',
  'chapters/governance-order': '/platform/governance-order',
  'chapters/ritual-apex': '/platform/ritual-apex',
  'chapters/engineering-ingenuity': '/platform/engineering-ingenuity',
  'chapters/craft-tradition': '/platform/craft-tradition',
  'overview/scope': '/platform/millennial-wood-stone',
  'overview/atlas': '/platform/millennial-wood-stone',
  'typologies/residences': '/platform/dwelling-wisdom',
  'typologies/government': '/platform/governance-order',
  'typologies/palaces': '/platform/ritual-apex',
  'typologies/bridges': '/platform/engineering-ingenuity',
  'knowledge/science': '/platform/craft-tradition',
  'knowledge/figures': '/platform/craft-tradition',
  'knowledge/texts': '/platform/craft-tradition',
  'conservation/priority': '/platform/craft-tradition',
}

const LEGACY_GROUP_REDIRECTS: Record<string, string> = {
  chapters: '/platform',
  overview: '/platform',
  typologies: '/platform',
  knowledge: '/platform',
  conservation: '/platform',
}

export default function LegacyPlatformRedirect() {
  const params = useParams<{ legacyGroup: string; legacyPage?: string }>()
  const location = useLocation()
  const presentMode = isPresentPath(location.pathname)
  const pageKey = params.legacyPage ? `${params.legacyGroup}/${params.legacyPage}` : ''

  if (pageKey && LEGACY_PAGE_REDIRECTS[pageKey]) {
    const route = toModeRoute(LEGACY_PAGE_REDIRECTS[pageKey], presentMode)
    return <Navigate to={`${route}${location.search}${location.hash}`} replace />
  }

  if (params.legacyGroup && LEGACY_GROUP_REDIRECTS[params.legacyGroup]) {
    const route = toModeRoute(LEGACY_GROUP_REDIRECTS[params.legacyGroup], presentMode)
    return <Navigate to={`${route}${location.search}${location.hash}`} replace />
  }

  return <Navigate to={toModeRoute('/platform', presentMode)} replace />
}
