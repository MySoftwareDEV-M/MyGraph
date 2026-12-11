import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api'
import { GlobalData, Layer, LayerData } from '../services/types'

/**
 * Loads layers plus both views; both views read the same backing data.
 * filter is the query fragment from filterQuery(); a change reloads both views.
 */
export function useGraphData(
    startLayer: string,
    span: number,
    layerId: string,
    filter: string,
    project: string,
    onError: (error: unknown) => void,
) {
    const [layers, setLayers] = useState<Layer[]>([])
    const [layersLoading, setLayersLoading] = useState(true)
    const [globalData, setGlobalData] = useState<GlobalData | null>(null)
    const [globalLoading, setGlobalLoading] = useState(false)
    const [layerData, setLayerData] = useState<LayerData | null>(null)
    const [layerLoading, setLayerLoading] = useState(false)
    const [ticks, setTicks] = useState({ layers: 0, global: 0, layer: 0 })

    const reloadLayers = useCallback(() => setTicks((current) => ({ ...current, layers: current.layers + 1 })), [])
    const reloadGlobal = useCallback(() => setTicks((current) => ({ ...current, global: current.global + 1 })), [])
    const reloadLayer = useCallback(() => setTicks((current) => ({ ...current, layer: current.layer + 1 })), [])
    const reloadBoth = useCallback(() => {
        setTicks((current) => ({
            layers: current.layers,
            global: current.global + 1,
            layer: current.layer + 1,
        }))
    }, [])

    useEffect(() => {
        let cancelled = false
        setLayersLoading(true)
        api.getLayers()
            .then((result) => {
                if (cancelled) return
                setLayers((result && result.layers) || [])
            })
            .catch((error) => {
                if (!cancelled) onError(error)
            })
            .then(() => {
                if (!cancelled) setLayersLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [ticks.layers, onError])

    useEffect(() => {
        if (!startLayer) {
            setGlobalData(null)
            return undefined
        }
        let cancelled = false
        setGlobalLoading(true)
        api.getGlobal(startLayer, span, filter, project)
            .then((result) => {
                if (!cancelled) setGlobalData(result)
            })
            .catch((error) => {
                if (!cancelled) onError(error)
            })
            .then(() => {
                if (!cancelled) setGlobalLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [startLayer, span, filter, project, ticks.global, onError])

    useEffect(() => {
        if (!layerId) {
            setLayerData(null)
            return undefined
        }
        let cancelled = false
        setLayerLoading(true)
        api.getLayer(layerId, filter, project)
            .then((result) => {
                if (!cancelled) setLayerData(result)
            })
            .catch((error) => {
                if (!cancelled) onError(error)
            })
            .then(() => {
                if (!cancelled) setLayerLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [layerId, filter, project, ticks.layer, onError])

    return {
        layers,
        layersLoading,
        globalData,
        globalLoading,
        layerData,
        layerLoading,
        reloadLayers,
        reloadGlobal,
        reloadLayer,
        reloadBoth,
    }
}
