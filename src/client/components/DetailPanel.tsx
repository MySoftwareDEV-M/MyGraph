import React, { useEffect, useState } from 'react'
import { Badge } from '@servicenow/react-components/Badge'
import { LabelValueStacked } from '@servicenow/react-components/LabelValueStacked'
import { Loader } from '@servicenow/react-components/Loader'
import { TextLink } from '@servicenow/react-components/TextLink'
import { api } from '../services/api'
import { ElementDetail, ElementKind, Layer, Selected, Tag } from '../services/types'
import { text } from '../utils/fields'
import { countByKind } from '../utils/selection'
import BulkActions from './BulkActions'
import { ConfirmRequest } from './ConfirmDialog'

interface Props {
    selection: Selected[]
    layers: Layer[]
    tags: Tag[]
    onError: (error: unknown) => void
    onRequestConfirm: (request: ConfirmRequest) => void
    onBulkTags: (elements: string[], tagIds: string[], mode: 'add' | 'remove') => void
    onBulkLayer: (nodes: string[], layer: string) => void
    onCreateTag: (name: string) => void
    /** Incremented by the Reload button; reloads the shown record. */
    reloadKey: number
}

const TYPE_LABEL: Record<ElementKind, string> = {
    node: 'Node',
    node_entry: 'Node Entry',
    link: 'Link',
}

const COUNT_LABEL: Record<ElementKind, string> = {
    node: 'Nodes',
    node_entry: 'Node Entries',
    link: 'Links',
}

/** Record details for a single selection, bulk actions for a multi selection. */
export default function DetailPanel(props: Props) {
    const { selection, onError, reloadKey } = props
    const [detail, setDetail] = useState<ElementDetail | null>(null)
    const [loading, setLoading] = useState(false)
    const single = selection.length === 1 ? selection[0].sysId : ''

    useEffect(() => {
        if (!single) {
            setDetail(null)
            return undefined
        }
        let cancelled = false
        setLoading(true)
        api.getElement(single)
            .then(result => {
                if (!cancelled) setDetail(result)
            })
            .catch(error => {
                if (!cancelled) onError(error)
            })
            .then(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [single, reloadKey, onError])

    if (selection.length === 0) {
        return (
            <p className="mg-muted">
                Nothing selected. Click nodes, node entries or links in either view; use
                Ctrl/Cmd for multiple selection.
            </p>
        )
    }

    if (single) {
        if (loading) return <Loader label="Loading record…" size="md" announceLabel />
        if (!detail) return <p className="mg-muted">No record information available.</p>

        const fieldKeys = Object.keys(detail.fields || {})
        const items = [
            { label: 'Element', value: TYPE_LABEL[detail.type] || detail.sys_class_name },
            { label: 'Name', value: detail.name || '—' },
        ]
            .concat(
                fieldKeys.map(key => ({
                    label: key,
                    value: text(detail.fields[key]) || '—',
                })),
            )
            .concat([
                {
                    label: 'Tags',
                    value:
                        detail.tags && detail.tags.length > 0
                            ? detail.tags.map(tag => tag.name).join(', ')
                            : '—',
                },
                {
                    label: 'Created',
                    value: `${text(detail.audit.sys_created_on)} · ${text(
                        detail.audit.sys_created_by,
                    )}`,
                },
                {
                    label: 'Updated',
                    value: `${text(detail.audit.sys_updated_on)} · ${text(
                        detail.audit.sys_updated_by,
                    )}`,
                },
            ])

        return (
            <div className="mg-stack">
                <LabelValueStacked items={items} align="vertical" size="sm" />
                <TextLink
                    label="Open record"
                    href={`/${detail.sys_class_name}.do?sys_id=${detail.sys_id}`}
                    opensWindow
                    underlined
                />
            </div>
        )
    }

    const counts = countByKind(selection)
    const kinds: ElementKind[] = ['node', 'node_entry', 'link']

    return (
        <div className="mg-stack">
            <ul className="mg-counts" aria-label="Selection by type">
                {kinds
                    .filter(kind => counts[kind] > 0)
                    .map(kind => (
                        <li key={kind} className="mg-counts__item">
                            <Badge value={counts[kind]} color="info" size="sm" />
                            <span>{COUNT_LABEL[kind]}</span>
                        </li>
                    ))}
            </ul>
            <BulkActions
                selection={selection}
                layers={props.layers}
                tags={props.tags}
                onRequestConfirm={props.onRequestConfirm}
                onBulkTags={props.onBulkTags}
                onBulkLayer={props.onBulkLayer}
                onCreateTag={props.onCreateTag}
            />
        </div>
    )
}
