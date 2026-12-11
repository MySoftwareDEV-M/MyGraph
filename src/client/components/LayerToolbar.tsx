import React, { useCallback } from 'react'
import { ButtonIconic } from '@servicenow/react-components/ButtonIconic'
import { Select, SelectSelectedItemSet } from '@servicenow/react-components/Select'
import { Layer } from '../services/types'

interface Props {
    layers: Layer[]
    layerId: string
    selectedLinkCount: number
    onLayerChange: (layerSysId: string) => void
    onZoomIn: () => void
    onZoomOut: () => void
    onZoomReset: () => void
    onDeleteLinks: () => void
}

/** Layer picker, zoom controls and link deletion for the editing canvas. */
export default function LayerToolbar({
    layers,
    layerId,
    selectedLinkCount,
    onLayerChange,
    onZoomIn,
    onZoomOut,
    onZoomReset,
    onDeleteLinks,
}: Props) {
    const handleLayerSet = useCallback<SelectSelectedItemSet>(
        event => onLayerChange(String(event.detail.payload.value)),
        [onLayerChange],
    )

    return (
        <div className="mg-toolbar">
            <div className="mg-toolbar__field">
                <Select
                    label="Ebene"
                    size="sm"
                    search="contains"
                    items={layers.map(layer => ({
                        id: layer.sys_id,
                        label: `${layer.order} · ${layer.name}`,
                    }))}
                    selectedItem={layerId}
                    onSelectedItemSet={handleLayerSet}
                    configAria={{ trigger: { 'aria-label': 'Ebene der Layer View' } }}
                />
            </div>
            <div className="mg-toolbar__buttons">
                <ButtonIconic
                    icon="magnifying-glass-plus-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Vergrößern"
                    configAria={{ 'aria-label': 'Zeichenfläche vergrößern' }}
                    onClicked={onZoomIn}
                />
                <ButtonIconic
                    icon="magnifying-glass-minus-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Verkleinern"
                    configAria={{ 'aria-label': 'Zeichenfläche verkleinern' }}
                    onClicked={onZoomOut}
                />
                <ButtonIconic
                    icon="target-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Zoom zurücksetzen"
                    configAria={{ 'aria-label': 'Zoom und Verschiebung zurücksetzen' }}
                    onClicked={onZoomReset}
                />
                <ButtonIconic
                    icon="trash-outline"
                    size="sm"
                    variant="secondary"
                    disabled={selectedLinkCount === 0}
                    tooltipContent="Ausgewählte Links löschen"
                    configAria={{
                        'aria-label': `Ausgewählte Links löschen (${selectedLinkCount})`,
                    }}
                    onClicked={onDeleteLinks}
                />
            </div>
        </div>
    )
}
