import React, { useEffect, useState } from 'react'
import { Badge } from '@servicenow/react-components/Badge'
import { Button } from '@servicenow/react-components/Button'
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
    /** Active project: its Details and actions configuration decides the fields shown. */
    projectId: string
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
    const { selection, onError, reloadKey, projectId } = props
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
        api.getElement(single, projectId)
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
    }, [single, reloadKey, projectId, onError])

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

        const configured = detail.configured && detail.configured.length > 0 ? detail.configured : null
        const fieldKeys = configured ? [] : Object.keys(detail.fields || {})
        const elementLabel = TYPE_LABEL[detail.type] || detail.sys_class_name
        const head = [
            {
                label: 'Element',
                value:
                    detail.table_label && detail.table_label !== elementLabel
                        ? `${elementLabel} (${detail.table_label})`
                        : elementLabel,
            },
            { label: 'Name', value: detail.name || '—' },
        ]
        const items = (configured ? [] : head)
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
                {configured ? (
                    <>
                        <LabelValueStacked items={head} align="vertical" size="sm" />
                        <dl className="mg-fields" aria-label="Configured fields">
                            {configured.map(item => (
                                <div key={item.field} className="mg-fields__item">
                                    <dt className="mg-fields__label">{item.label}</dt>
                                    <dd className="mg-fields__value">
                                        {item.kind === 'url' ? (
                                            item.value ? (
                                                <Button
                                                    label="Link"
                                                    size="sm"
                                                    variant="secondary"
                                                    icon="open-link-right-outline"
                                                    tooltipContent={item.value}
                                                    onClicked={() =>
                                                        window.open(item.value, '_blank', 'noopener,noreferrer')
                                                    }
                                                />
                                            ) : (
                                                '—'
                                            )
                                        ) : (
                                            item.value || '—'
                                        )}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </>
                ) : null}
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
