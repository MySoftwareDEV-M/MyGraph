import React, { useCallback, useState } from 'react'
import { Button } from '@servicenow/react-components/Button'
import { Input, InputValueSet } from '@servicenow/react-components/Input'
import { Select, SelectSelectedItemSet } from '@servicenow/react-components/Select'
import { Layer, Selected, Tag } from '../services/types'
import { idsOfKind } from '../utils/selection'
import { ConfirmRequest } from './ConfirmDialog'

interface Props {
    selection: Selected[]
    layers: Layer[]
    tags: Tag[]
    onRequestConfirm: (request: ConfirmRequest) => void
    onBulkTags: (elements: string[], tags: string[], mode: 'add' | 'remove') => void
    onBulkLayer: (nodes: string[], layer: string) => void
    onCreateTag: (name: string) => void
}

/** Bulk actions for a mixed selection: tagging and layer assignment. */
export default function BulkActions({
    selection,
    layers,
    tags,
    onRequestConfirm,
    onBulkTags,
    onBulkLayer,
    onCreateTag,
}: Props) {
    const [tagId, setTagId] = useState('')
    const [newTag, setNewTag] = useState('')
    const [layerId, setLayerId] = useState('')

    const nodeIds = idsOfKind(selection, 'node')
    const allIds = selection.map(item => item.sysId)
    const tagName = (tags.filter(tag => tag.sys_id === tagId)[0] || { name: '' }).name
    const layerName = (layers.filter(layer => layer.sys_id === layerId)[0] || { name: '' }).name

    const handleTagSet = useCallback<SelectSelectedItemSet>(
        event => setTagId(String(event.detail.payload.value)),
        [],
    )
    const handleLayerSet = useCallback<SelectSelectedItemSet>(
        event => setLayerId(String(event.detail.payload.value)),
        [],
    )
    const handleNewTagSet = useCallback<InputValueSet>(
        event => setNewTag(String(event.detail.payload.value || '')),
        [],
    )

    const confirmTags = (mode: 'add' | 'remove') => {
        if (!tagId) return
        onRequestConfirm({
            title: mode === 'add' ? 'Add tag' : 'Remove tag',
            message:
                mode === 'add'
                    ? `Add tag "${tagName}" to ${allIds.length} element(s)? This cannot be undone.`
                    : `Remove tag "${tagName}" from ${allIds.length} element(s)? This cannot be undone.`,
            confirmLabel: mode === 'add' ? 'Add' : 'Remove',
            destructive: mode === 'remove',
            run: () => onBulkTags(allIds, [tagId], mode),
        })
    }

    const confirmLayer = () => {
        if (!layerId || nodeIds.length === 0) return
        onRequestConfirm({
            title: 'Assign layer',
            message: `Assign ${nodeIds.length} node(s) to layer "${layerName}"? This cannot be undone.`,
            confirmLabel: 'Assign',
            run: () => onBulkLayer(nodeIds, layerId),
        })
    }

    return (
        <div className="mg-stack">
            <section className="mg-stack" aria-label="Tags">
                <Select
                    label="Tag"
                    size="sm"
                    search="contains"
                    items={tags.map(tag => ({ id: tag.sys_id, label: tag.name }))}
                    selectedItem={tagId}
                    onSelectedItemSet={handleTagSet}
                />
                <div className="mg-actions">
                    <Button
                        label="Add tag"
                        size="sm"
                        variant="primary"
                        icon="tag-outline"
                        disabled={!tagId}
                        onClicked={() => confirmTags('add')}
                    />
                    <Button
                        label="Remove tag"
                        size="sm"
                        variant="secondary"
                        disabled={!tagId}
                        onClicked={() => confirmTags('remove')}
                    />
                </div>
                <Input
                    label="Create new tag"
                    size="sm"
                    value={newTag}
                    placeholder="Tag name"
                    onValueSet={handleNewTagSet}
                />
                <div className="mg-actions">
                    <Button
                        label="Create tag"
                        size="sm"
                        variant="secondary"
                        icon="plus-outline"
                        disabled={newTag.trim().length === 0}
                        onClicked={() => {
                            onCreateTag(newTag.trim())
                            setNewTag('')
                        }}
                    />
                </div>
            </section>

            {nodeIds.length > 0 ? (
                <section className="mg-stack" aria-label="Assign layer">
                    <Select
                        label="Target layer"
                        size="sm"
                        search="contains"
                        items={layers.map(layer => ({
                            id: layer.sys_id,
                            label: `${layer.order} · ${layer.name}`,
                        }))}
                        selectedItem={layerId}
                        onSelectedItemSet={handleLayerSet}
                    />
                    <div className="mg-actions">
                        <Button
                            label={`Assign layer (${nodeIds.length})`}
                            size="sm"
                            variant="secondary"
                            icon="layers-middle-outline"
                            disabled={!layerId}
                            onClicked={confirmLayer}
                        />
                    </div>
                </section>
            ) : null}
        </div>
    )
}
