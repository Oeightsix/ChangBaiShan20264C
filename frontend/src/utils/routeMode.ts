export function isPresentPath(pathname: string) {
  return pathname === '/present' || pathname.startsWith('/present/')
}

export function toModeRoute(route: string, presentMode: boolean) {
  if (!route.startsWith('/platform')) return route
  return presentMode ? route.replace('/platform', '/present') : route
}
