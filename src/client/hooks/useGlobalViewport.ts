import { useCallback, useRef, useState } from 'react'
import { clamp } from '../utils/layout'

const MIN_SCALE = 0.3
const MAX_SCALE = 2.5

/** Offset of a layer's content inside its band, in screen pixels. */
export interface BandPan {
    tx: number
    ty: number
}

export const DEFAULT_PAN: BandPan = { tx: 16, ty: 12 }

/** Geometry of the currently visible bands, reported by the Global View. */
export interface BandFrame {
    layerIds: string[]
    width: number
    height: number
}

/** Pointer position inside one band's content area, used as zoom anchor. */
export interface ZoomFocus {
    layer: string
    x: number
    y: number
}

interface State {
    scale: number
    pans: Record<string, BandPan>
}

const INITIAL: State = { scale: 1, pans: {} }

/**
 * Viewport of the Global View: one zoom level shared by all layers, and an
 * independent section (pan) per layer. Bands keep their size; only the content
 * inside each band is zoomed and moved.
 */
export function useGlobalViewport() {
    const [state, setState] = useState<State>(INITIAL)
    const stateRef = useRef<State>(INITIAL)
    const frameRef = useRef<BandFrame>({ layerIds: [], width: 0, height: 0 })

    const commit = useCallback((next: State) => {
        stateRef.current = next
        setState(next)
    }, [])

    const panOf = useCallback(
        (layerId: string): BandPan => state.pans[layerId] || DEFAULT_PAN,
        [state.pans],
    )

    /**
     * Zooms every visible layer by the same factor. The layer under the pointer
     * keeps the pointed-at spot in place; all other layers zoom around their centre.
     */
    const zoom = useCallback(
        (factor: number, focus?: ZoomFocus) => {
            const current = stateRef.current
            const frame = frameRef.current
            const scale = clamp(current.scale * factor, MIN_SCALE, MAX_SCALE)
            if (scale === current.scale) return
            const ratio = scale / current.scale
            const pans = { ...current.pans }
            frame.layerIds.forEach(layerId => {
                const pan = pans[layerId] || DEFAULT_PAN
                const focused = focus && focus.layer === layerId
                const anchorX = focused ? focus.x : frame.width / 2
                const anchorY = focused ? focus.y : frame.height / 2
                pans[layerId] = {
                    tx: anchorX - (anchorX - pan.tx) * ratio,
                    ty: anchorY - (anchorY - pan.ty) * ratio,
                }
            })
            commit({ scale, pans })
        },
        [commit],
    )

    const panBy = useCallback(
        (layerId: string, dx: number, dy: number) => {
            const current = stateRef.current
            const pan = current.pans[layerId] || DEFAULT_PAN
            commit({
                scale: current.scale,
                pans: { ...current.pans, [layerId]: { tx: pan.tx + dx, ty: pan.ty + dy } },
            })
        },
        [commit],
    )

    const reset = useCallback(() => commit(INITIAL), [commit])

    /** Restores a saved state (e.g. from a project). */
    const set = useCallback(
        (next: State | undefined) =>
            commit(next && next.scale > 0 ? { scale: next.scale, pans: next.pans || {} } : INITIAL),
        [commit],
    )

    return { scale: state.scale, pans: state.pans, panOf, frameRef, zoom, panBy, reset, set }
}
