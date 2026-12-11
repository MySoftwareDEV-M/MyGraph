import { useCallback, useEffect, useRef } from 'react'
import { api } from '../services/api'
import { PositionUpdate } from '../services/types'

const DEBOUNCE_MS = 400

/**
 * Debounced persistence of node positions. Positions are global for all users,
 * so every drop is written through POST /nodes/positions.
 */
export function usePositionSaver(onError: (error: unknown) => void, onSaved: () => void) {
    const pending = useRef<Record<string, PositionUpdate>>({})
    const timer = useRef<number | undefined>(undefined)

    const flush = useCallback(() => {
        const positions = Object.keys(pending.current).map((key) => pending.current[key])
        pending.current = {}
        if (positions.length === 0) return
        api.savePositions(positions)
            .then((result) => {
                if (result && result.errors && result.errors.length > 0) {
                    onError(new Error(result.errors.join(' ')))
                }
                onSaved()
            })
            .catch(onError)
    }, [onError, onSaved])

    const queue = useCallback(
        (positions: PositionUpdate[]) => {
            positions.forEach((position) => {
                pending.current[position.sys_id] = position
            })
            if (timer.current !== undefined) window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => {
                timer.current = undefined
                flush()
            }, DEBOUNCE_MS)
        },
        [flush]
    )

    useEffect(
        () => () => {
            if (timer.current !== undefined) window.clearTimeout(timer.current)
        },
        []
    )

    return { queue }
}
