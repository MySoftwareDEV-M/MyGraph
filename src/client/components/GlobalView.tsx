import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useGlobalViewport } from '../hooks/useGlobalViewport'
import { GlobalData, GlobalNode, GlobalStub, Layer, NodeType, Selected } from '../services/types'
import {
    BAND_GAP,
    BAND_LABEL_H,
    GLOBAL_NODE_H,
    GLOBAL_NODE_W,
    STUB_LEN,
    clamp,
    curve,
    edgeWidth,
} from '../utils/layout'
import { isSelected } from '../utils/selection'
import {
    TypeIndex,
    fillClass,
    join,
    strokeClasses,
    textClasses,
    textInset,
} from '../utils/typeStyles'
import { ShapeOutline } from './TypeShapes'

interface Props {
    data: GlobalData
    selection: Selected[]
    types: TypeIndex
    viewport: ReturnType<typeof useGlobalViewport>
    onSelectNode: (nodeSysId: string, additive: boolean) => void
    onJumpToStub: (stub: GlobalStub) => void
}

/** One horizontal band: a layer's label plus its clipped content window. */
interface Band {
    layer: Layer
    index: number
    top: number
    height: number
    contentTop: number
    contentHeight: number
}

/** A node in screen coordinates (already zoomed and panned). */
interface Placed {
    sys_id: string
    name: string
    x: number
    y: number
    w: number
    h: number
    band: Band
    visible: boolean
}

interface PanDrag {
    layer: string
    x: number
    y: number
    moved: boolean
}

const MIN_BAND_H = 80
const DRAG_THRESHOLD = 3
const NO_NODES: GlobalNode[] = []

interface BandNodesProps {
    nodes: GlobalNode[]
    selection: Selected[]
    nodeTypes: Record<string, NodeType>
    onActivate: (nodeSysId: string, additive: boolean, viaClick: boolean) => void
}

/**
 * Collapsed nodes of one layer in content coordinates. Memoised: zooming and
 * moving a section only changes the transform of the surrounding group.
 */
const BandNodes = React.memo(function BandNodes({ nodes, selection, nodeTypes, onActivate }: BandNodesProps) {
    return (
        <>
            {nodes.map(node => {
                const selected = isSelected(selection, node.sys_id)
                const type = nodeTypes[node.type]
                const shape = type && type.shape
                const x = Math.max(0, node.pos_x)
                const y = Math.max(0, node.pos_y)
                return (
                    <g
                        key={node.sys_id}
                        className="mg-focusable"
                        role="button"
                        tabIndex={0}
                        aria-pressed={selected}
                        aria-label={`Node ${node.name}`}
                        onClick={event =>
                            onActivate(node.sys_id, event.ctrlKey || event.metaKey, true)
                        }
                        onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                onActivate(node.sys_id, event.ctrlKey || event.metaKey, false)
                            }
                        }}
                    >
                        <title>{node.name}</title>
                        <ShapeOutline
                            shape={shape}
                            className={join(
                                'mg-node',
                                strokeClasses(type),
                                fillClass(type),
                                selected ? 'mg-node--selected' : '',
                            )}
                            x={x}
                            y={y}
                            width={GLOBAL_NODE_W}
                            height={GLOBAL_NODE_H}
                        />
                        <text
                            className={join('mg-node__title', textClasses(type))}
                            x={x + textInset(shape, GLOBAL_NODE_H)}
                            y={y + GLOBAL_NODE_H / 2 + 4}
                        >
                            {node.name}
                        </text>
                    </g>
                )
            })}
        </>
    )
})

/**
 * Read-only overview across up to three neighbouring layers. The layers share the
 * available space as equal bands; inside each band the content is zoomed (one zoom
 * level for all layers) and can be moved independently per layer. Nodes are
 * collapsed (name only) and positions mirror the Layer View.
 */
export default function GlobalView({
    data,
    selection,
    types,
    viewport,
    onSelectNode,
    onJumpToStub,
}: Props) {
    const svgRef = useRef<SVGSVGElement | null>(null)
    const [size, setSize] = useState({ width: 0, height: 0 })
    const [panning, setPanning] = useState(false)
    const dragRef = useRef<PanDrag | null>(null)
    const suppressClickRef = useRef(false)
    const { scale, panOf, frameRef, zoom, panBy } = viewport

    useEffect(() => {
        const element = svgRef.current
        if (!element) return undefined
        const update = () => {
            const rect = element.getBoundingClientRect()
            setSize(current =>
                current.width === rect.width && current.height === rect.height
                    ? current
                    : { width: rect.width, height: rect.height },
            )
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(element)
        return () => observer.disconnect()
    }, [])

    const layers = useMemo(
        () => data.layers.slice().sort((a, b) => a.order - b.order),
        [data.layers],
    )

    const bands = useMemo<Band[]>(() => {
        const count = layers.length
        if (count === 0 || size.height === 0) return []
        const height = Math.max(MIN_BAND_H, (size.height - BAND_GAP * (count - 1)) / count)
        return layers.map((layer, index) => {
            const top = index * (height + BAND_GAP)
            return {
                layer,
                index,
                top,
                height,
                contentTop: top + BAND_LABEL_H,
                contentHeight: height - BAND_LABEL_H,
            }
        })
    }, [layers, size.height])

    const bandsRef = useRef<Band[]>(bands)
    bandsRef.current = bands
    frameRef.current = {
        layerIds: layers.map(layer => layer.sys_id),
        width: size.width,
        height: bands.length > 0 ? bands[0].contentHeight : 0,
    }

    const placed = useMemo<Record<string, Placed>>(() => {
        const byLayer: Record<string, Band> = {}
        bands.forEach(band => {
            byLayer[band.layer.sys_id] = band
        })
        const result: Record<string, Placed> = {}
        data.nodes.forEach(node => {
            const band = byLayer[node.layer]
            if (!band) return
            const pan = panOf(node.layer)
            const x = pan.tx + Math.max(0, node.pos_x) * scale
            const y = band.contentTop + pan.ty + Math.max(0, node.pos_y) * scale
            const w = GLOBAL_NODE_W * scale
            const h = GLOBAL_NODE_H * scale
            result[node.sys_id] = {
                sys_id: node.sys_id,
                name: node.name,
                x,
                y,
                w,
                h,
                band,
                visible:
                    x + w > 0 &&
                    x < size.width &&
                    y + h > band.contentTop &&
                    y < band.contentTop + band.contentHeight,
            }
        })
        return result
    }, [bands, data.nodes, panOf, scale, size.width])

    // Mouse wheel: zoom all layers, anchored at the pointer in the hovered layer.
    useEffect(() => {
        const element = svgRef.current
        if (!element) return undefined
        const onWheel = (event: WheelEvent) => {
            event.preventDefault()
            const rect = element.getBoundingClientRect()
            const x = event.clientX - rect.left
            const y = event.clientY - rect.top
            const band = bandsRef.current.filter(
                item => y >= item.top && y <= item.top + item.height,
            )[0]
            zoom(
                event.deltaY < 0 ? 1.1 : 1 / 1.1,
                band ? { layer: band.layer.sys_id, x, y: y - band.contentTop } : undefined,
            )
        }
        element.addEventListener('wheel', onWheel, { passive: false })
        return () => element.removeEventListener('wheel', onWheel)
    }, [zoom])

    // Dragging inside a band moves that layer's section only.
    useEffect(() => {
        if (!panning) return undefined
        const onMove = (event: MouseEvent) => {
            const drag = dragRef.current
            if (!drag) return
            const dx = event.clientX - drag.x
            const dy = event.clientY - drag.y
            if (!drag.moved && Math.abs(dx) + Math.abs(dy) < DRAG_THRESHOLD) return
            drag.moved = true
            panBy(drag.layer, dx, dy)
            drag.x = event.clientX
            drag.y = event.clientY
        }
        const onUp = () => {
            if (dragRef.current && dragRef.current.moved) suppressClickRef.current = true
            dragRef.current = null
            setPanning(false)
        }
        window.addEventListener('mousemove', onMove)
        window.addEventListener('mouseup', onUp)
        return () => {
            window.removeEventListener('mousemove', onMove)
            window.removeEventListener('mouseup', onUp)
        }
    }, [panning, panBy])

    const startPan = (event: React.MouseEvent, layerId: string) => {
        if (event.button !== 0 && event.button !== 1) return
        event.preventDefault()
        suppressClickRef.current = false
        dragRef.current = { layer: layerId, x: event.clientX, y: event.clientY, moved: false }
        setPanning(true)
    }

    const clampToBand = (x: number, y: number, band: Band) => ({
        x: clamp(x, 0, size.width),
        y: clamp(y, band.contentTop, band.contentTop + band.contentHeight),
    })

    const nodesByLayer = useMemo(() => {
        const result: Record<string, GlobalNode[]> = {}
        data.nodes.forEach(node => {
            if (!result[node.layer]) result[node.layer] = []
            result[node.layer].push(node)
        })
        return result
    }, [data.nodes])

    // Stable for the memoised bands; a click that ended a drag does not select.
    const onSelectRef = useRef(onSelectNode)
    onSelectRef.current = onSelectNode
    const activateNode = useCallback((nodeSysId: string, additive: boolean, viaClick: boolean) => {
        if (viaClick && suppressClickRef.current) {
            suppressClickRef.current = false
            return
        }
        onSelectRef.current(nodeSysId, additive)
    }, [])

    const stubX = size.width - 8

    return (
        <svg
            ref={svgRef}
            className={panning ? 'mg-svg mg-svg--canvas mg-svg--panning' : 'mg-svg mg-svg--canvas'}
            role="group"
            aria-label="Global View: layers as stacked bands. Mouse wheel zooms, drag inside a layer to move its section."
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
                {bands.map(band => (
                    <clipPath key={band.layer.sys_id} id={`mg-band-clip-${band.index}`}>
                        <rect
                            x={0}
                            y={band.contentTop}
                            width={size.width}
                            height={band.contentHeight}
                        />
                    </clipPath>
                ))}
            </defs>

            {bands.map(band => (
                <g key={band.layer.sys_id} onMouseDown={event => startPan(event, band.layer.sys_id)}>
                    <rect
                        className="mg-band mg-band--pannable"
                        x={0.5}
                        y={band.top + 0.5}
                        width={Math.max(0, size.width - 1)}
                        height={band.height - 1}
                        rx={6}
                    />
                    <text className="mg-band__label" x={12} y={band.top + 18}>
                        {`Layer ${band.layer.order} · ${band.layer.name}`}
                    </text>
                    <line
                        className="mg-band__rule"
                        x1={0}
                        x2={size.width}
                        y1={band.contentTop - 6}
                        y2={band.contentTop - 6}
                    />
                </g>
            ))}

            {data.edges.map(edge => {
                const a = placed[edge.a_node]
                const b = placed[edge.b_node]
                if (!a || !b || (!a.visible && !b.visible)) return null
                const left = a.x <= b.x ? a : b
                const right = a.x <= b.x ? b : a
                const from = clampToBand(left.x + left.w, left.y + left.h / 2, left.band)
                const to = clampToBand(right.x, right.y + right.h / 2, right.band)
                const label = `${a.name} — ${b.name}: ${edge.count} link${
                    edge.count === 1 ? '' : 's'
                }`
                return (
                    <g key={`${edge.a_node}-${edge.b_node}`} role="presentation">
                        <title>{label}</title>
                        <path
                            className={join('mg-edge', strokeClasses(types.links[edge.type], false))}
                            d={curve(from.x, from.y, to.x, to.y, 1, 1)}
                            strokeWidth={edgeWidth(edge.count)}
                        />
                        {edge.count > 1 ? (
                            <text
                                className="mg-edge__count"
                                x={(from.x + to.x) / 2}
                                y={(from.y + to.y) / 2 - 4}
                                textAnchor="middle"
                            >
                                {edge.count}
                            </text>
                        ) : null}
                    </g>
                )
            })}

            {bands.map(band => {
                const pan = panOf(band.layer.sys_id)
                return (
                    <g
                        key={band.layer.sys_id}
                        clipPath={`url(#mg-band-clip-${band.index})`}
                        onMouseDown={event => startPan(event, band.layer.sys_id)}
                    >
                        <g
                            transform={`translate(${pan.tx}, ${band.contentTop + pan.ty}) scale(${scale})`}
                        >
                            <BandNodes
                                nodes={nodesByLayer[band.layer.sys_id] || NO_NODES}
                                selection={selection}
                                nodeTypes={types.nodes}
                                onActivate={activateNode}
                            />
                        </g>
                    </g>
                )
            })}

            {data.stubs.map(stub => {
                const node = placed[stub.node]
                if (!node || !node.visible) return null
                const band = node.band
                const y = clamp(
                    node.y + node.h / 2,
                    band.contentTop + 8,
                    band.contentTop + band.contentHeight - 8,
                )
                const label = `${stub.target_name} (${stub.target_layer_name})`
                return (
                    <g
                        key={`${stub.link_id}-${stub.node}`}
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
        </svg>
    )
}
