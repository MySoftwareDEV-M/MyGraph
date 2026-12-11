import React from 'react'
import { LayerLink, LayerStub, LinkType, Selected } from '../services/types'
import { LayerIndex, endpoints } from '../utils/anchors'
import { STUB_LEN, curve } from '../utils/layout'
import { isSelected } from '../utils/selection'
import { join, markerId, strokeClasses } from '../utils/typeStyles'

interface Props {
    links: LayerLink[]
    stubs: LayerStub[]
    index: LayerIndex
    selection: Selected[]
    linkTypes: Record<string, LinkType>
    stubX: number
    onSelectLink: (linkSysId: string, additive: boolean) => void
    onEndpointMouseDown: (event: React.MouseEvent, linkSysId: string, end: 'a' | 'b') => void
    onJumpToStub: (stub: LayerStub) => void
}

/** Links on entry granularity plus edge stubs pointing at other layers. */
export default function LayerLinks({
    links,
    stubs,
    index,
    selection,
    linkTypes,
    stubX,
    onSelectLink,
    onEndpointMouseDown,
    onJumpToStub,
}: Props) {
    return (
        <g>
            {links.map(link => {
                const a = index.anchors[link.a]
                const b = index.anchors[link.b]
                if (!a || !b) return null
                const { from, to, dir } = endpoints(a, b)
                const path = curve(from.x, from.y, to.x, to.y, dir, dir)
                const selected = isSelected(selection, link.sys_id)
                const type = linkTypes[link.type]
                const start = type ? markerId(type.arrow_start, type.stroke_color) : ''
                const end = type ? markerId(type.arrow_end, type.stroke_color) : ''
                return (
                    <g key={link.sys_id}>
                        <g
                            data-el-id={link.sys_id}
                            data-el-kind="link"
                            className="mg-focusable"
                            role="button"
                            tabIndex={0}
                            aria-pressed={selected}
                            aria-label={`Link ${link.name}`}
                            onMouseDown={event => {
                                event.stopPropagation()
                                onSelectLink(link.sys_id, event.ctrlKey || event.metaKey)
                            }}
                            onKeyDown={event => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault()
                                    onSelectLink(link.sys_id, event.ctrlKey || event.metaKey)
                                }
                            }}
                        >
                            <title>{link.name}</title>
                            <path
                                className="mg-link__hit"
                                d={path}
                            />
                            <path
                                className={join(
                                    'mg-link',
                                    strokeClasses(type),
                                    selected ? 'mg-link--selected' : '',
                                )}
                                d={path}
                                markerStart={start ? `url(#${start})` : undefined}
                                markerEnd={end ? `url(#${end})` : undefined}
                            />
                        </g>
                        {selected ? (
                            <g>
                                <circle
                                    className="mg-endpoint"
                                    cx={from.x}
                                    cy={from.y}
                                    r={5}
                                    role="button"
                                    tabIndex={-1}
                                    aria-label={`Reassign endpoint A of ${link.name}`}
                                    onMouseDown={event =>
                                        onEndpointMouseDown(event, link.sys_id, 'a')
                                    }
                                />
                                <circle
                                    className="mg-endpoint"
                                    cx={to.x}
                                    cy={to.y}
                                    r={5}
                                    role="button"
                                    tabIndex={-1}
                                    aria-label={`Reassign endpoint B of ${link.name}`}
                                    onMouseDown={event =>
                                        onEndpointMouseDown(event, link.sys_id, 'b')
                                    }
                                />
                            </g>
                        ) : null}
                    </g>
                )
            })}

            {stubs.map(stub => {
                const anchor = index.anchors[stub.element]
                if (!anchor) return null
                const label = `${stub.target_name} (${stub.target_layer_name})`
                return (
                    <g
                        key={`${stub.link_id}-${stub.element}`}
                        className="mg-stub mg-focusable"
                        role="button"
                        tabIndex={0}
                        aria-label={`Link to ${label} – jump to layer`}
                        onMouseDown={event => event.stopPropagation()}
                        onClick={() => onJumpToStub(stub)}
                        onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                onJumpToStub(stub)
                            }
                        }}
                    >
                        <title>{`Jump to layer ${stub.target_layer_name}: ${stub.target_name}`}</title>
                        <line
                            className="mg-stub__line"
                            x1={stubX - STUB_LEN}
                            x2={stubX}
                            y1={anchor.y}
                            y2={anchor.y}
                            markerEnd="url(#mg-stub-arrow-layer)"
                        />
                        <text
                            className="mg-stub__label"
                            x={stubX - STUB_LEN - 6}
                            y={anchor.y + 4}
                            textAnchor="end"
                        >
                            {label}
                        </text>
                    </g>
                )
            })}
        </g>
    )
}
