import React, { useCallback } from 'react'
import { ButtonIconic } from '@servicenow/react-components/ButtonIconic'
import { Select, SelectSelectedItemSet } from '@servicenow/react-components/Select'
import { Layer, LinkType } from '../services/types'

interface Props {
    layers: Layer[]
    layerId: string
    linkTypes: LinkType[]
    newLinkType: string
    selectedLinkCount: number
    onLayerChange: (layerSysId: string) => void
    onNewLinkTypeChange: (typeSysId: string) => void
    onZoomIn: () => void
    onZoomOut: () => void
    onZoomReset: () => void
    onDeleteLinks: () => void
}

/** Layer picker, type for new links, zoom controls and link deletion for the editing canvas. */
export default function LayerToolbar({
    layers,
    layerId,
    linkTypes,
    newLinkType,
    selectedLinkCount,
    onLayerChange,
    onNewLinkTypeChange,
    onZoomIn,
    onZoomOut,
    onZoomReset,
    onDeleteLinks,
}: Props) {
    const handleLayerSet = useCallback<SelectSelectedItemSet>(
        event => onLayerChange(String(event.detail.payload.value)),
        [onLayerChange],
    )

    const handleLinkTypeSet = useCallback<SelectSelectedItemSet>(
        event => onNewLinkTypeChange(String(event.detail.payload.value)),
        [onNewLinkTypeChange],
    )

    return (
        <div className="mg-toolbar">
            <div className="mg-toolbar__field">
                <Select
                    label="Layer"
                    size="sm"
                    search="contains"
                    items={layers.map(layer => ({
                        id: layer.sys_id,
                        label: `${layer.order} · ${layer.name}`,
                    }))}
                    selectedItem={layerId}
                    onSelectedItemSet={handleLayerSet}
                    configAria={{ trigger: { 'aria-label': 'Layer shown in the Layer View' } }}
                />
            </div>
            <div className="mg-toolbar__field">
                <Select
                    label="Link type for new links"
                    size="sm"
                    items={linkTypes.map(type => ({ id: type.sys_id, label: type.name }))}
                    selectedItem={newLinkType}
                    onSelectedItemSet={handleLinkTypeSet}
                    disabled={linkTypes.length === 0}
                    configAria={{ trigger: { 'aria-label': 'Link type assigned to newly drawn links' } }}
                />
            </div>
            <div className="mg-toolbar__buttons">
                <ButtonIconic
                    icon="magnifying-glass-plus-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Zoom in"
                    configAria={{ 'aria-label': 'Zoom in on the canvas' }}
                    onClicked={onZoomIn}
                />
                <ButtonIconic
                    icon="magnifying-glass-minus-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Zoom out"
                    configAria={{ 'aria-label': 'Zoom out of the canvas' }}
                    onClicked={onZoomOut}
                />
                <ButtonIconic
                    icon="target-outline"
                    size="sm"
                    variant="secondary"
                    tooltipContent="Reset zoom"
                    configAria={{ 'aria-label': 'Reset zoom and pan' }}
                    onClicked={onZoomReset}
                />
                <ButtonIconic
                    icon="trash-outline"
                    size="sm"
                    variant="secondary"
                    disabled={selectedLinkCount === 0}
                    tooltipContent="Delete selected links"
                    configAria={{
                        'aria-label': `Delete selected links (${selectedLinkCount})`,
                    }}
                    onClicked={onDeleteLinks}
                />
            </div>
        </div>
    )
}
