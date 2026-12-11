import React from 'react'
import { Button } from '@servicenow/react-components/Button'
import { Dropdown } from '@servicenow/react-components/Dropdown'
import { Layer, Tag } from '../services/types'
import { EMPTY_FILTER, FilterKey, GraphFilter, activeFilterCount } from '../utils/filter'
import { TypeIndex } from '../utils/typeStyles'

interface Props {
    filter: GraphFilter
    layers: Layer[]
    tags: Tag[]
    types: TypeIndex
    onChange: (next: GraphFilter) => void
}

interface Option {
    id: string
    label: string
}

const values = <T extends { sys_id: string; name: string }>(items: T[]): Option[] =>
    items.map(item => ({ id: item.sys_id, label: item.name }))

/**
 * Predefined filters for both views: layers, and types and tags per element kind.
 * An empty selection means "all". Within one field the values are alternatives,
 * the fields are combined (all must match).
 */
export default function FilterBar({ filter, layers, tags, types, onChange }: Props) {
    const tagOptions = values(tags)
    const fields: { key: FilterKey; label: string; options: Option[] }[] = [
        {
            key: 'layers',
            label: 'Layers',
            options: layers.map(layer => ({ id: layer.sys_id, label: `${layer.order} · ${layer.name}` })),
        },
        { key: 'node_types', label: 'Node types', options: values(Object.values(types.nodes)) },
        { key: 'node_tags', label: 'Node tags', options: tagOptions },
        { key: 'entry_types', label: 'Entry types', options: values(Object.values(types.entries)) },
        { key: 'entry_tags', label: 'Entry tags', options: tagOptions },
        { key: 'link_types', label: 'Link types', options: values(types.linkList) },
        { key: 'link_tags', label: 'Link tags', options: tagOptions },
    ]

    const set = (key: FilterKey, ids: (string | number)[]) =>
        onChange({ ...filter, [key]: ids.map(id => String(id)) })

    return (
        <section className="mg-filters" aria-label="Filters">
            {fields.map(field => (
                <div key={field.key} className="mg-filters__field">
                    <Dropdown
                        label={field.label}
                        labelPosition="top"
                        size="sm"
                        select="multi"
                        search="contains"
                        placeholder="All"
                        items={field.options}
                        selectedItems={filter[field.key]}
                        disabled={field.options.length === 0}
                        onSelectedItemsSet={event => set(field.key, event.detail.payload.value)}
                        configAria={{ trigger: { 'aria-label': `Filter by ${field.label.toLowerCase()}` } }}
                    />
                </div>
            ))}
            <div className="mg-filters__actions">
                <Button
                    label="Clear filters"
                    size="sm"
                    variant="tertiary"
                    icon="filter-hide-outline"
                    disabled={activeFilterCount(filter) === 0}
                    onClicked={() => onChange(EMPTY_FILTER)}
                />
            </div>
        </section>
    )
}
