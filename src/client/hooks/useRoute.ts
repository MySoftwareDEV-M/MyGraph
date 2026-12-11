import { useCallback, useEffect, useRef, useState } from 'react'
import { clamp } from '../utils/layout'

export type Pane = 'both' | 'global' | 'layer'

export interface Route {
    /** First layer of the Global View window. */
    start: string
    /** Layer shown in the Layer View. */
    layer: string
    /** Number of layers in the Global View window (1-3). */
    span: number
    pane: Pane
}

const readRoute = (): Route => {
    const params = new URLSearchParams(window.location.search)
    const pane = params.get('pane')
    return {
        start: params.get('start') || '',
        layer: params.get('layer') || '',
        span: clamp(parseInt(params.get('span') || '2', 10) || 2, 1, 3),
        pane: pane === 'global' || pane === 'layer' ? pane : 'both',
    }
}

/** URL driven view state so a view combination can be bookmarked and shared. */
export function useRoute() {
    const [route, setRoute] = useState<Route>(readRoute)
    const routeRef = useRef<Route>(route)
    routeRef.current = route

    const navigate = useCallback((next: Partial<Route>, replace?: boolean) => {
        const merged: Route = { ...routeRef.current, ...next }
        routeRef.current = merged
        setRoute(merged)

        const params = new URLSearchParams(window.location.search)
        if (merged.start) params.set('start', merged.start)
        if (merged.layer) params.set('layer', merged.layer)
        params.set('span', String(merged.span))
        params.set('pane', merged.pane)
        const url = `${window.location.pathname}?${params.toString()}`
        if (replace) window.history.replaceState({}, '', url)
        else window.history.pushState({}, '', url)
    }, [])

    useEffect(() => {
        const onPopState = () => setRoute(readRoute())
        window.addEventListener('popstate', onPopState)
        return () => window.removeEventListener('popstate', onPopState)
    }, [])

    return { route, navigate }
}
