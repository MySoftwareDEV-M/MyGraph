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
}

const SPAN_ITEMS = [
    { id: '1', label: '1 Ebene' },
    { id: '2', label: '2 Ebenen' },
    { id: '3', label: '3 Ebenen' },
]

/** Layer window controls: start layer, span 1-3 and stepping one layer at a time. */
export default function GlobalToolbar({
    layers,
    startLayer,
    span,
    onStartLayerChange,
    onSpanChange,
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
                    label="Startebene"
                    size="sm"
                    search="contains"
                    items={layers.map(layer => ({
                        id: layer.sys_id,
                        label: `${layer.order} · ${layer.name}`,
                    }))}
                    selectedItem={startLayer}
                    onSelectedItemSet={handleLayerSet}
                    configAria={{ trigger: { 'aria-label': 'Startebene der Global View' } }}
                />
            </div>
            <div className="mg-toolbar__field mg-toolbar__field--narrow">
                <Select
                    label="Fenster"
                    size="sm"
                    items={SPAN_ITEMS}
                    selectedItem={String(span)}
                    onSelectedItemSet={handleSpanSet}
                    configAria={{ trigger: { 'aria-label': 'Anzahl der angezeigten Ebenen' } }}
                />
            </div>
            <div className="mg-toolbar__buttons">
                <ButtonIconic
                    icon="chevron-up-outline"
                    size="sm"
                    variant="secondary"
                    disabled={index <= 0}
                    tooltipContent="Eine Ebene nach oben"
                    configAria={{ 'aria-label': 'Fenster eine Ebene nach oben verschieben' }}
                    onClicked={() => step(-1)}
                />
                <ButtonIconic
                    icon="chevron-down-outline"
                    size="sm"
                    variant="secondary"
                    disabled={index < 0 || index >= layers.length - 1}
                    tooltipContent="Eine Ebene nach unten"
                    configAria={{ 'aria-label': 'Fenster eine Ebene nach unten verschieben' }}
                    onClicked={() => step(1)}
                />
            </div>
        </div>
    )
}
