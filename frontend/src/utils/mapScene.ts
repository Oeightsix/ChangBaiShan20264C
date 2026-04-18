import mapboxgl from 'mapbox-gl'
import { CHINA_CENTER, CHINA_ZOOM, MAPBOX_TOKEN, MAP_STYLE } from '../config/map'

mapboxgl.accessToken = MAPBOX_TOKEN

type StageMapOptions = Omit<mapboxgl.MapboxOptions, 'container' | 'style'> & {
  container: HTMLElement
  style?: string | mapboxgl.StyleSpecification
}

export function createStageMap({
  container,
  center = CHINA_CENTER,
  zoom = CHINA_ZOOM,
  style = MAP_STYLE,
  attributionControl = true,
  renderWorldCopies = false,
  ...rest
}: StageMapOptions) {
  return new mapboxgl.Map({
    container,
    style,
    center,
    zoom,
    attributionControl,
    renderWorldCopies,
    ...rest,
  })
}

export function ensurePaperOverlay(map: mapboxgl.Map) {
  const container = map.getContainer()
  if (container.querySelector('.map-stage-paper')) return

  const overlay = document.createElement('div')
  overlay.className = 'map-stage-paper'
  container.appendChild(overlay)
}
