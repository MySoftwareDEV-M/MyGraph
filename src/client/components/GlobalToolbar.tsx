import React, { useCallback } from 'react'
import { ButtonIconic } from '@servicenow/react-components/ButtonIconic'
import { Select, SelectSelectedItemSet } from '@servicenow/react-components/Select'
import { Layer } from '../services/types'

interface Props {
    layers: Layer[]
    startLayer: string
    span: number
    onStartLayerChange: (layerSysId: string) => void
    onSpanChange: (span: number) => void
    onZoomIn: () => void
    onZoomOut: () => void
    onZoomReset: () => void
}

const SPAN_ITEMS = [
    { id: '1', label: '1 layer' },
    { id: '2', label: '2 layers' },
    { id: '3', label: '3 layers' },
]

/** Layer window controls (start layer, span 1-3, stepping one layer at a time) and zoom. */
export default function GlobalToolbar({
    layers,
    startLayer,
    span,
    onStartLayerChange,
    onSpanChange,
    onZoomIn,
    onZoomOut,
    onZoomReset,
}: Props) {
    const index = layers.findIndex(layer => layer.sys_id === startLayer)

    const handleLayerSet = useCallback<SelectSelectedItemSet>(
        event => onStartLayerChange(String(event.detail.payload.value)),
        [onStartLayerChange],
    )

    const handleSpanSet = useCallback<SelectSelectedItemSet>(
        event => onSpanChange(parseInt(String(event.detail.payload.value), 10) || 1),
        [onSpanChange],
    )

    const step = useCallback(
        (delta: number) => {
            const next = layers[index + delta]
            if (next) onStartLayerChange(next.sys_id)
        },
        [layers, index, onStartLayerChange],
    )

    return (
        <div className="mg-toolbar">
            <div className="mg-toolbar__field">
                <Select
                    label="Start layer"
                    size="sm"
                    search="contains"
                    items={layers.map(layer => ({
                        id: layer.sys_id,
                        label: `${layer.order} · ${layer.name}`,
                    }))}
                    selectedItem={startLayer}
                    onSelectedItemSet={handleLayerSet}
                    configAria={{ trigger: { 'aria-label': 'Start layer of the Global View' } }}
                />
            </div>
            <div className="mg-toolbar__field mg-toolbar__field--narrow">
                <Select
                    label="Window"
                    size="sm"
                    items={SPAN_ITEMS}
                    selectedItem={String(span)}
                    onSelectedItemSet={handleSpanSet}
                    configAria={{ trigger: { 'aria-label': 'Number of layers shown' } }}
                />
            </div>
            <div className="mg-toolbar__buttons">
                <ButtonIconic
                    icon="chevron-up-outline"
                    size="sm"
                    variant="secondary"
                    disabled={index <= 0}
                    tooltipContent="One layer up"
                    configAria={{ 'aria-label': 'Move the window one layer up' }}
                    onClicked={() => step(-1)}
                />
                <ButtonIconic
                    icon="chevron-down-outline"
                    size="sm"
                    variant="secondary"
                    disabled={index < 0 || index >= layers.length - 1}
                    tooltipContent="One layer down"
                    configAria={{ 'aria-label': 'Move the window one layer down' }}
                    onClicked={() => step(1)}
                />
                <ButtonIconic
                    icon="magnifying-glass-plus-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Zoom in"
                    configAria={{ 'aria-label': 'Zoom in on the Global View' }}
                    onClicked={onZoomIn}
                />
                <ButtonIconic
                    icon="magnifying-glass-minus-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Zoom out"
                    configAria={{ 'aria-label': 'Zoom out of the Global View' }}
                    onClicked={onZoomOut}
                />
                <ButtonIconic
                    icon="target-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Reset zoom and sections"
                    configAria={{ 'aria-label': 'Reset zoom and sections of all layers' }}
                    onClicked={onZoomReset}
                />
            </div>
        </div>
    )
}
