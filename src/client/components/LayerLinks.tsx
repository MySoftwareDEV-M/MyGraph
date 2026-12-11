import React from 'react'
import { LayerLink, LayerStub, Selected } from '../services/types'
import { LayerIndex, endpoints } from '../utils/anchors'
import { STUB_LEN, curve } from '../utils/layout'
import { isSelected } from '../utils/selection'

interface Props {
    links: LayerLink[]
    stubs: LayerStub[]
    index: LayerIndex
    selection: Selected[]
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
                const { from, to } = endpoints(a, b)
                const selected = isSelected(selection, link.sys_id)
                return (
                    <g key={link.sys_id}>
                        <g
                            data-el-id={link.sys_id}
                            data-el-kind="link"
                            className="mg-focusable"
                            role="button"
                            tabIndex={0}
                            aria-pressed={selected}
                            aria-label={`Verbindung ${link.name}`}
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
                                d={curve(from.x, from.y, to.x, to.y)}
                            />
                            <path
                                className={selected ? 'mg-link mg-link--selected' : 'mg-link'}
                                d={curve(from.x, from.y, to.x, to.y)}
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
                                    aria-label={`Endpunkt A von ${link.name} neu zuordnen`}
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
                                    aria-label={`Endpunkt B von ${link.name} neu zuordnen`}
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
                        aria-label={`Verbindung zu ${label} – zur Ebene springen`}
                        onMouseDown={event => event.stopPropagation()}
                        onClick={() => onJumpToStub(stub)}
                        onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                onJumpToStub(stub)
                            }
                        }}
                    >
                        <title>{`Zur Ebene ${stub.target_layer_name} springen: ${stub.target_name}`}</title>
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
