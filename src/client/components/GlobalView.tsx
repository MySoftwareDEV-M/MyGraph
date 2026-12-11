import React, { useMemo } from 'react'
import { GlobalData, GlobalStub, Selected } from '../services/types'
import {
    BAND_H,
    BAND_LABEL_H,
    CANVAS_PAD,
    GLOBAL_NODE_H,
    GLOBAL_NODE_W,
    STUB_LEN,
    bandTop,
    curve,
    edgeWidth,
    globalNodeY,
} from '../utils/layout'
import { isSelected } from '../utils/selection'

interface Props {
    data: GlobalData
    selection: Selected[]
    onSelectNode: (nodeSysId: string, additive: boolean) => void
    onJumpToStub: (stub: GlobalStub) => void
}

interface Placed {
    sys_id: string
    name: string
    x: number
    y: number
    band: number
}

/**
 * Read-only overview across up to three neighbouring layers. Nodes are collapsed
 * (name only), positions mirror the Layer View and cannot be dragged here.
 */
export default function GlobalView({ data, selection, onSelectNode, onJumpToStub }: Props) {
    const layers = useMemo(
        () => data.layers.slice().sort((a, b) => a.order - b.order),
        [data.layers],
    )

    const placed = useMemo<Record<string, Placed>>(() => {
        const bands: Record<string, number> = {}
        layers.forEach((layer, index) => {
            bands[layer.sys_id] = index
        })
        const result: Record<string, Placed> = {}
        data.nodes.forEach(node => {
            const band = bands[node.layer]
            if (band === undefined) return
            result[node.sys_id] = {
                sys_id: node.sys_id,
                name: node.name,
                x: Math.max(0, node.pos_x) + 16,
                y: globalNodeY(band, node.pos_y),
                band,
            }
        })
        return result
    }, [data.nodes, layers])

    const nodeList = Object.keys(placed).map(key => placed[key])
    const width = Math.max(
        720,
        nodeList.reduce((max, node) => Math.max(max, node.x + GLOBAL_NODE_W), 0) +
            STUB_LEN +
            CANVAS_PAD * 2,
    )
    const height = bandTop(Math.max(layers.length - 1, 0)) + BAND_H + CANVAS_PAD / 2
    const stubX = width - CANVAS_PAD / 2

    return (
        <svg
            className="mg-svg"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="group"
            aria-label="Global View: Ebenen als gestapelte Bänder"
        >
            <defs>
                <marker
                    id="mg-stub-arrow-global"
                    markerWidth="8"
                    markerHeight="8"
                    refX="7"
                    refY="4"
                    orient="auto"
                >
                    <path className="mg-arrow" d="M 0 0 L 8 4 L 0 8 z" />
                </marker>
            </defs>

            {layers.map((layer, index) => (
                <g key={layer.sys_id}>
                    <rect
                        className="mg-band"
                        x={0}
                        y={bandTop(index)}
                        width={width}
                        height={BAND_H}
                        rx={6}
                    />
                    <text className="mg-band__label" x={12} y={bandTop(index) + 18}>
                        {`Ebene ${layer.order} · ${layer.name}`}
                    </text>
                    <line
                        className="mg-band__rule"
                        x1={0}
                        x2={width}
                        y1={bandTop(index) + BAND_LABEL_H - 6}
                        y2={bandTop(index) + BAND_LABEL_H - 6}
                    />
                </g>
            ))}

            {data.edges.map(edge => {
                const a = placed[edge.a_node]
                const b = placed[edge.b_node]
                if (!a || !b) return null
                const left = a.x <= b.x ? a : b
                const right = a.x <= b.x ? b : a
                const x1 = left.x + GLOBAL_NODE_W
                const y1 = left.y + GLOBAL_NODE_H / 2
                const x2 = right.x
                const y2 = right.y + GLOBAL_NODE_H / 2
                const label = `${a.name} — ${b.name}: ${edge.count} Link${
                    edge.count === 1 ? '' : 's'
                }`
                return (
                    <g key={`${edge.a_node}-${edge.b_node}`} role="presentation">
                        <title>{label}</title>
                        <path
                            className="mg-edge"
                            d={curve(x1, y1, x2, y2)}
                            strokeWidth={edgeWidth(edge.count)}
                        />
                        {edge.count > 1 ? (
                            <text
                                className="mg-edge__count"
                                x={(x1 + x2) / 2}
                                y={(y1 + y2) / 2 - 4}
                                textAnchor="middle"
                            >
                                {edge.count}
                            </text>
                        ) : null}
                    </g>
                )
            })}

            {data.stubs.map(stub => {
                const node = placed[stub.node]
                if (!node) return null
                const y = node.y + GLOBAL_NODE_H / 2
                const label = `${stub.target_name} (${stub.target_layer_name})`
                return (
                    <g
                        key={`${stub.link_id}-${stub.node}`}
                        className="mg-stub mg-focusable"
                        role="button"
                        tabIndex={0}
                        aria-label={`Verbindung zu ${label} – zur Ebene springen`}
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
                            y1={y}
                            y2={y}
                            markerEnd="url(#mg-stub-arrow-global)"
                        />
                        <text
                            className="mg-stub__label"
                            x={stubX - STUB_LEN - 6}
                            y={y + 4}
                            textAnchor="end"
                        >
                            {label}
                        </text>
                    </g>
                )
            })}

            {nodeList.map(node => {
                const selected = isSelected(selection, node.sys_id)
                return (
                    <g
                        key={node.sys_id}
                        className="mg-focusable"
                        role="button"
                        tabIndex={0}
                        aria-pressed={selected}
                        aria-label={`Node ${node.name}`}
                        onClick={event => onSelectNode(node.sys_id, event.ctrlKey || event.metaKey)}
                        onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                onSelectNode(node.sys_id, event.ctrlKey || event.metaKey)
                            }
                        }}
                    >
                        <title>{node.name}</title>
                        <rect
                            className={selected ? 'mg-node mg-node--selected' : 'mg-node'}
                            x={node.x}
                            y={node.y}
                            width={GLOBAL_NODE_W}
                            height={GLOBAL_NODE_H}
                            rx={4}
                        />
                        <text
                            className="mg-node__title"
                            x={node.x + 10}
                            y={node.y + GLOBAL_NODE_H / 2 + 4}
                        >
                            {node.name}
                        </text>
                    </g>
                )
            })}
        </svg>
    )
}
