import { useCallback, useRef, useState } from 'react'
import { clamp } from '../utils/layout'

export interface Viewport {
    scale: number
    tx: number
    ty: number
}

const INITIAL: Viewport = { scale: 1, tx: 0, ty: 0 }

/** Zoom and pan state for an SVG canvas with ~300 visible nodes. */
export function useViewport() {
    const [viewport, setViewport] = useState<Viewport>(INITIAL)
    const viewportRef = useRef<Viewport>(INITIAL)

    const commit = useCallback((next: Viewport) => {
        viewportRef.current = next
        setViewport(next)
    }, [])

    const zoomAt = useCallback(
        (factor: number, pointerX: number, pointerY: number) => {
            const current = viewportRef.current
            const scale = clamp(current.scale * factor, 0.3, 2.5)
            const ratio = scale / current.scale
            commit({
                scale,
                tx: pointerX - (pointerX - current.tx) * ratio,
                ty: pointerY - (pointerY - current.ty) * ratio,
            })
        },
        [commit]
    )

    const panBy = useCallback(
        (dx: number, dy: number) => {
            const current = viewportRef.current
            commit({ scale: current.scale, tx: current.tx + dx, ty: current.ty + dy })
        },
        [commit]
    )

    const reset = useCallback(() => commit(INITIAL), [commit])

    /** Restores a saved viewport (e.g. from a project). */
    const set = useCallback(
        (next: Viewport | undefined) => commit(next && next.scale > 0 ? next : INITIAL),
        [commit],
    )

    /** Converts client coordinates into canvas content coordinates. */
    const toContent = useCallback((clientX: number, clientY: number, rect: DOMRect) => {
        const current = viewportRef.current
        return {
            x: (clientX - rect.left - current.tx) / current.scale,
            y: (clientY - rect.top - current.ty) / current.scale,
        }
    }, [])

    return { viewport, viewportRef, zoomAt, panBy, reset, set, toContent }
}
