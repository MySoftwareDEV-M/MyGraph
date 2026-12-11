import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ElementKind, LayerData, LayerStub, PositionUpdate, Selected } from '../services/types'
import { useViewport } from '../hooks/useViewport'
import {
    ORIGIN,
    Point,
    anchorOf,
    buildBasePositions,
    buildEntrySlots,
    buildLayerIndex,
} from '../utils/anchors'
import {
    CANVAS_PAD,
    HEAD_H,
    NODE_W,
    ROW_H,
    STUB_LEN,
    clamp,
    curve,
    maxScroll,
    nodeHeight,
    rectFromPoints,
    rectsOverlap,
    pointInRect,
    visibleRows,
} from '../utils/layout'
import { applyClick, idsOfKind, mergeSelection } from '../utils/selection'
import { DisplayNode, buildCollapsedView } from '../utils/collapse'
import LayerLinks from './LayerLinks'
import LayerNodeShape from './LayerNodeShape'
import { LinkMarkers } from './TypeShapes'
import { TypeIndex } from '../utils/typeStyles'

type Interaction =
    | { kind: 'none' }
    | { kind: 'pan' }
    | { kind: 'marquee'; x0: number; y0: number; x1: number; y1: number; additive: boolean }
    | { kind: 'drag'; ids: string[]; origin: Record<string, Point>; startX: number; startY: number; moved: boolean }
    | { kind: 'link-new'; from: string; x: number; y: number }
    | { kind: 'link-move'; linkId: string; end: 'a' | 'b'; x: number; y: number }

interface Props {
    data: LayerData
    selection: Selected[]
    types: TypeIndex
    canvas: ReturnType<typeof useViewport>
    onSelectionChange: (next: Selected[]) => void
    onPersistPositions: (updates: PositionUpdate[]) => void
    onCreateLink: (a: string, b: string) => void
    onReassignLink: (linkSysId: string, end: 'a' | 'b', target: string) => void
    onJumpToStub: (stub: LayerStub) => void
    onDeleteRequest: () => void
    /** Parent entries that are collapsed (entry sys_id -> true). */
    collapsed: Record<string, boolean>
    onToggleCollapse: (entrySysId: string) => void
}

const STEP = 8
/** Extra margin around the visible area in which nodes are still rendered. */
const CULL_MARGIN = 80

/** Editing canvas for exactly one layer: drag, link, select, zoom and pan. */
export default function LayerView({
    data,
    selection,
    types,
    canvas,
    onSelectionChange,
    onPersistPositions,
    onCreateLink,
    onReassignLink,
    onJumpToStub,
    onDeleteRequest,
    collapsed,
    onToggleCollapse,
}: Props) {
    const svgRef = useRef<SVGSVGElement | null>(null)
    const [overrides, setOverrides] = useState<Record<string, Point>>({})
    const [scrolls, setScrolls] = useState<Record<string, number>>({})
    const [interaction, setInteraction] = useState<Interaction>({ kind: 'none' })
    const interactionRef = useRef<Interaction>({ kind: 'none' })
    const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
    const spaceRef = useRef(false)
    const selectionRef = useRef<Selected[]>(selection)
    const [size, setSize] = useState({ width: 0, height: 0 })

    selectionRef.current = selection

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

    const setInter = useCallback((next: Interaction) => {
        interactionRef.current = next
        setInteraction(next)
    }, [])

    useEffect(() => {
        setOverrides({})
    }, [data])

    useEffect(() => {
        setScrolls({})
    }, [data.layer.sys_id])

    // Rows, links and stubs after collapsing parent entries; everything below
    // works on the shown rows only, so a collapsed subtree costs nothing.
    const shown = useMemo(() => buildCollapsedView(data, collapsed), [data, collapsed])
    const nodes: DisplayNode[] = shown.nodes

    // Collapsing makes nodes shorter: keep their scroll offsets inside the new range.
    useEffect(() => {
        setScrolls(current => {
            let changed = false
            const next: Record<string, number> = {}
            nodes.forEach(node => {
                const value = current[node.sys_id]
                if (value === undefined) return
                const limited = Math.min(value, maxScroll(node.entries.length))
                if (limited !== value) changed = true
                next[node.sys_id] = limited
            })
            return changed ? next : current
        })
    }, [nodes])

    // Built once per loaded layer: independent of drag and scroll state.
    const base = useMemo(() => buildBasePositions(data.nodes), [data.nodes])
    const slots = useMemo(() => buildEntrySlots(nodes), [nodes])
    const anchoredEntries = useMemo(() => {
        const ids: Record<string, boolean> = {}
        shown.links.forEach(drawn => {
            if (slots[drawn.link.a]) ids[drawn.link.a] = true
            if (slots[drawn.link.b]) ids[drawn.link.b] = true
        })
        shown.stubs.forEach(stub => {
            if (slots[stub.element]) ids[stub.element] = true
        })
        return Object.keys(ids)
    }, [shown, slots])

    // Rebuilt on every drag step: cost depends on nodes and linked entries only.
    const index = useMemo(
        () => buildLayerIndex(nodes, base, overrides, scrolls, slots, anchoredEntries),
        [nodes, base, overrides, scrolls, slots, anchoredEntries],
    )

    const entryCounts = useMemo(() => {
        const counts: Record<string, number> = {}
        nodes.forEach(node => {
            counts[node.sys_id] = node.entries.length
        })
        return counts
    }, [nodes])

    const contentWidth = Math.max(
        720,
        nodes.reduce(
            (max, node) => Math.max(max, (index.positions[node.sys_id] || { x: 0 }).x + NODE_W),
            0,
        ) +
            STUB_LEN +
            CANVAS_PAD * 2,
    )
    const stubX = contentWidth - CANVAS_PAD / 2

    const rectOf = () =>
        svgRef.current ? svgRef.current.getBoundingClientRect() : new DOMRect(0, 0, 1, 1)

    const toContent = useCallback(
        (clientX: number, clientY: number) => canvas.toContent(clientX, clientY, rectOf()),
        [canvas],
    )

    const elementAt = (clientX: number, clientY: number) => {
        const target = document.elementFromPoint(clientX, clientY)
        const host = target && target.closest ? target.closest('[data-el-id]') : null
        if (!host) return null
        const id = host.getAttribute('data-el-id') || ''
        const kind = (host.getAttribute('data-el-kind') || 'node') as ElementKind
        return id ? { id, kind } : null
    }

    const scrollNode = useCallback(
        (nodeSysId: string, delta: number) => {
            setScrolls(current => {
                const limit = maxScroll(entryCounts[nodeSysId] || 0)
                const next = clamp((current[nodeSysId] || 0) + delta, 0, limit)
                return { ...current, [nodeSysId]: next }
            })
        },
        [entryCounts],
    )

    const persistDragged = useCallback(
        (ids: string[], positions: Record<string, Point>) => {
            const updates: PositionUpdate[] = ids
                .filter(id => positions[id])
                .map(id => ({
                    sys_id: id,
                    pos_x: Math.max(0, Math.round(positions[id].x - ORIGIN)),
                    pos_y: Math.max(0, Math.round(positions[id].y - ORIGIN)),
                }))
            if (updates.length > 0) onPersistPositions(updates)
        },
        [onPersistPositions],
    )

    const selectElement = useCallback(
        (id: string, kind: ElementKind, additive: boolean) => {
            onSelectionChange(applyClick(selectionRef.current, { sysId: id, kind }, additive))
        },
        [onSelectionChange],
    )

    const handleElementMouseDown = useCallback(
        (event: React.MouseEvent, id: string, kind: ElementKind) => {
            if (event.button !== 0) return
            event.stopPropagation()
            const additive = event.ctrlKey || event.metaKey
            const current = selectionRef.current
            let next = current
            if (additive) {
                next = applyClick(current, { sysId: id, kind }, true)
            } else if (!current.some(item => item.sysId === id)) {
                next = [{ sysId: id, kind }]
            }
            onSelectionChange(next)

            if (kind !== 'node') return
            const ids = idsOfKind(next, 'node')
            const origin: Record<string, Point> = {}
            ids.forEach(nodeId => {
                const position = index.positions[nodeId]
                if (position) origin[nodeId] = { x: position.x, y: position.y }
            })
            const start = toContent(event.clientX, event.clientY)
            setInter({ kind: 'drag', ids, origin, startX: start.x, startY: start.y, moved: false })
        },
        [index.positions, onSelectionChange, setInter, toContent],
    )

    const handleConnectorMouseDown = useCallback(
        (event: React.MouseEvent, id: string) => {
            if (event.button !== 0) return
            event.stopPropagation()
            event.preventDefault()
            const point = toContent(event.clientX, event.clientY)
            setInter({ kind: 'link-new', from: id, x: point.x, y: point.y })
        },
        [setInter, toContent],
    )

    const handleEndpointMouseDown = useCallback(
        (event: React.MouseEvent, linkSysId: string, end: 'a' | 'b') => {
            if (event.button !== 0) return
            event.stopPropagation()
            event.preventDefault()
            const point = toContent(event.clientX, event.clientY)
            setInter({ kind: 'link-move', linkId: linkSysId, end, x: point.x, y: point.y })
        },
        [setInter, toContent],
    )

    const handleBackgroundMouseDown = useCallback(
        (event: React.MouseEvent) => {
            pointerRef.current = { x: event.clientX, y: event.clientY }
            if (event.button === 1 || spaceRef.current) {
                event.preventDefault()
                setInter({ kind: 'pan' })
                return
            }
            if (event.button !== 0) return
            const point = toContent(event.clientX, event.clientY)
            setInter({
                kind: 'marquee',
                x0: point.x,
                y0: point.y,
                x1: point.x,
                y1: point.y,
                additive: event.ctrlKey || event.metaKey,
            })
        },
        [setInter, toContent],
    )

    useEffect(() => {
        if (interaction.kind === 'none') return undefined

        const onMove = (event: MouseEvent) => {
            const active = interactionRef.current
            const point = toContent(event.clientX, event.clientY)
            if (active.kind === 'pan') {
                canvas.panBy(
                    event.clientX - pointerRef.current.x,
                    event.clientY - pointerRef.current.y,
                )
                pointerRef.current = { x: event.clientX, y: event.clientY }
            } else if (active.kind === 'marquee') {
                setInter({ ...active, x1: point.x, y1: point.y })
            } else if (active.kind === 'drag') {
                const dx = point.x - active.startX
                const dy = point.y - active.startY
                setOverrides(current => {
                    const next = { ...current }
                    active.ids.forEach(id => {
                        const origin = active.origin[id]
                        if (!origin) return
                        next[id] = {
                            x: Math.max(0, origin.x + dx),
                            y: Math.max(0, origin.y + dy),
                        }
                    })
                    return next
                })
                if (!active.moved) setInter({ ...active, moved: true })
            } else if (active.kind === 'link-new' || active.kind === 'link-move') {
                setInter({ ...active, x: point.x, y: point.y })
            }
        }

        const onUp = (event: MouseEvent) => {
            const active = interactionRef.current
            if (active.kind === 'drag') {
                if (active.moved) {
                    setOverrides(current => {
                        persistDragged(active.ids, current)
                        return current
                    })
                }
            } else if (active.kind === 'marquee') {
                const area = rectFromPoints(active.x0, active.y0, active.x1, active.y1)
                const hits: Selected[] = []
                if (area.width > 3 || area.height > 3) {
                    nodes.forEach(node => {
                        const position = index.positions[node.sys_id]
                        if (!position) return
                        const nodeRect = {
                            x: position.x,
                            y: position.y,
                            width: NODE_W,
                            height: nodeHeight(node.entries.length),
                        }
                        if (rectsOverlap(nodeRect, area)) {
                            hits.push({ sysId: node.sys_id, kind: 'node' })
                        }
                        const scroll = scrolls[node.sys_id] || 0
                        const rows = visibleRows(node.entries.length, scroll)
                        for (let row = rows.first; row < rows.last; row++) {
                            const entry = node.entries[row]
                            const rowRect = {
                                x: position.x,
                                y: position.y + HEAD_H + row * ROW_H - scroll,
                                width: NODE_W,
                                height: ROW_H,
                            }
                            if (rectsOverlap(rowRect, area)) {
                                hits.push({ sysId: entry.sys_id, kind: 'node_entry' })
                            }
                        }
                    })
                    shown.links.forEach(drawn => {
                        const a = index.anchors[drawn.link.a]
                        const b = index.anchors[drawn.link.b]
                        if (!a || !b) return
                        const midX = (a.rightX + b.leftX) / 2
                        const midY = (a.y + b.y) / 2
                        if (pointInRect(midX, midY, area)) {
                            drawn.ids.forEach(id => hits.push({ sysId: id, kind: 'link' }))
                        }
                    })
                    onSelectionChange(mergeSelection(selectionRef.current, hits, active.additive))
                } else if (!active.additive) {
                    onSelectionChange([])
                }
            } else if (active.kind === 'link-new') {
                const target = elementAt(event.clientX, event.clientY)
                if (target && target.id !== active.from && target.kind !== 'link') {
                    onCreateLink(active.from, target.id)
                }
            } else if (active.kind === 'link-move') {
                const target = elementAt(event.clientX, event.clientY)
                if (target && target.kind !== 'link') {
                    onReassignLink(active.linkId, active.end, target.id)
                }
            }
            setInter({ kind: 'none' })
        }

        window.addEventListener('mousemove', onMove)
        window.addEventListener('mouseup', onUp)
        return () => {
            window.removeEventListener('mousemove', onMove)
            window.removeEventListener('mouseup', onUp)
        }
    }, [
        interaction.kind,
        canvas,
        shown,
        nodes,
        index,
        onCreateLink,
        onReassignLink,
        onSelectionChange,
        persistDragged,
        scrolls,
        setInter,
        toContent,
    ])

    // Stable callbacks for the memoised node shapes: they always call the latest
    // handler, so nodes do not re-render just because a handler was recreated.
    const handlersRef = useRef({
        elementMouseDown: handleElementMouseDown,
        connectorMouseDown: handleConnectorMouseDown,
        select: selectElement,
        scroll: scrollNode,
        toggle: onToggleCollapse,
    })
    handlersRef.current = {
        elementMouseDown: handleElementMouseDown,
        connectorMouseDown: handleConnectorMouseDown,
        select: selectElement,
        scroll: scrollNode,
        toggle: onToggleCollapse,
    }
    const stableToggle = useCallback((entrySysId: string) => handlersRef.current.toggle(entrySysId), [])
    const stableElementMouseDown = useCallback(
        (event: React.MouseEvent, id: string, kind: ElementKind) =>
            handlersRef.current.elementMouseDown(event, id, kind),
        [],
    )
    const stableConnectorMouseDown = useCallback(
        (event: React.MouseEvent, id: string) => handlersRef.current.connectorMouseDown(event, id),
        [],
    )
    const stableSelect = useCallback(
        (id: string, kind: ElementKind, additive: boolean) =>
            handlersRef.current.select(id, kind, additive),
        [],
    )
    const stableScroll = useCallback(
        (nodeSysId: string, delta: number) => handlersRef.current.scroll(nodeSysId, delta),
        [],
    )

    useEffect(() => {
        const element = svgRef.current
        if (!element) return undefined
        const onWheel = (event: WheelEvent) => {
            const target = event.target as Element | null
            const host = target && target.closest ? target.closest('[data-scroll-node]') : null
            const limit = host ? parseFloat(host.getAttribute('data-scroll-max') || '0') : 0
            event.preventDefault()
            if (host && limit > 0) {
                scrollNode(host.getAttribute('data-scroll-node') || '', event.deltaY)
                return
            }
            const rect = element.getBoundingClientRect()
            canvas.zoomAt(
                event.deltaY < 0 ? 1.1 : 1 / 1.1,
                event.clientX - rect.left,
                event.clientY - rect.top,
            )
        }
        element.addEventListener('wheel', onWheel, { passive: false })
        return () => element.removeEventListener('wheel', onWheel)
    }, [canvas, scrollNode])

    useEffect(() => {
        const down = (event: KeyboardEvent) => {
            if (event.code === 'Space') spaceRef.current = true
        }
        const up = (event: KeyboardEvent) => {
            if (event.code === 'Space') spaceRef.current = false
        }
        window.addEventListener('keydown', down)
        window.addEventListener('keyup', up)
        return () => {
            window.removeEventListener('keydown', down)
            window.removeEventListener('keyup', up)
        }
    }, [])

    const handleCanvasKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'Escape') {
            onSelectionChange([])
            return
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            onDeleteRequest()
            return
        }
        const nodeIds = idsOfKind(selection, 'node')
        if (nodeIds.length === 0) return
        const step = event.shiftKey ? 1 : STEP
        let dx = 0
        let dy = 0
        if (event.key === 'ArrowLeft') dx = -step
        else if (event.key === 'ArrowRight') dx = step
        else if (event.key === 'ArrowUp') dy = -step
        else if (event.key === 'ArrowDown') dy = step
        else return
        event.preventDefault()
        setOverrides(current => {
            const next = { ...current }
            nodeIds.forEach(id => {
                const position = next[id] || index.positions[id]
                if (!position) return
                next[id] = { x: Math.max(0, position.x + dx), y: Math.max(0, position.y + dy) }
            })
            persistDragged(nodeIds, next)
            return next
        })
    }

    const preview =
        interaction.kind === 'link-new'
            ? (() => {
                  const anchor = anchorOf(index, slots, scrolls, interaction.from)
                  if (!anchor) return null
                  return curve(anchor.rightX, anchor.y, interaction.x, interaction.y)
              })()
            : interaction.kind === 'link-move'
              ? (() => {
                    const link = data.links.filter(item => item.sys_id === interaction.linkId)[0]
                    if (!link) return null
                    const fixedId = interaction.end === 'a' ? link.b : link.a
                    const fixed = anchorOf(index, slots, scrolls, shown.redirect[fixedId] || fixedId)
                    if (!fixed) return null
                    return curve(fixed.rightX, fixed.y, interaction.x, interaction.y)
                })()
              : null

    // Only nodes overlapping the visible area (plus a margin) are rendered.
    const view = {
        x: -canvas.viewport.tx / canvas.viewport.scale - CULL_MARGIN,
        y: -canvas.viewport.ty / canvas.viewport.scale - CULL_MARGIN,
        width: size.width / canvas.viewport.scale + CULL_MARGIN * 2,
        height: size.height / canvas.viewport.scale + CULL_MARGIN * 2,
    }
    const isInView = (node: DisplayNode) => {
        const position = index.positions[node.sys_id]
        if (!position) return false
        if (size.width === 0) return true
        return rectsOverlap(
            { x: position.x, y: position.y, width: NODE_W, height: index.heights[node.sys_id] },
            view,
        )
    }

    const marquee =
        interaction.kind === 'marquee'
            ? rectFromPoints(interaction.x0, interaction.y0, interaction.x1, interaction.y1)
            : null

    return (
        <svg
            ref={svgRef}
            className="mg-svg mg-svg--canvas"
            role="group"
            tabIndex={0}
            aria-label={`Layer View: layer ${data.layer.name}, ${nodes.length} nodes`}
            onKeyDown={handleCanvasKeyDown}
        >
            <defs>
                <marker
                    id="mg-stub-arrow-layer"
                    markerWidth="8"
                    markerHeight="8"
                    refX="7"
                    refY="4"
                    orient="auto"
                >
                    <path className="mg-arrow" d="M 0 0 L 8 4 L 0 8 z" />
                </marker>
                <LinkMarkers types={types.linkList} />
            </defs>
            <rect
                className="mg-canvas__bg"
                x={0}
                y={0}
                width="100%"
                height="100%"
                onMouseDown={handleBackgroundMouseDown}
            />
            <g
                transform={`translate(${canvas.viewport.tx}, ${canvas.viewport.ty}) scale(${canvas.viewport.scale})`}
            >
                <LayerLinks
                    links={shown.links}
                    stubs={shown.stubs}
                    index={index}
                    selection={selection}
                    linkTypes={types.links}
                    stubX={stubX}
                    onSelectLinks={(ids, additive) =>
                        ids.length === 1
                            ? selectElement(ids[0], 'link', additive)
                            : onSelectionChange(
                                  mergeSelection(
                                      selectionRef.current,
                                      ids.map(id => ({ sysId: id, kind: 'link' as ElementKind })),
                                      additive,
                                  ),
                              )
                    }
                    onEndpointMouseDown={handleEndpointMouseDown}
                    onJumpToStub={onJumpToStub}
                />
                {nodes.filter(isInView).map(node => (
                    <LayerNodeShape
                        key={node.sys_id}
                        node={node}
                        position={index.positions[node.sys_id]}
                        scroll={scrolls[node.sys_id] || 0}
                        selection={selection}
                        nodeType={types.nodes[node.type]}
                        entryTypes={types.entries}
                        onElementMouseDown={stableElementMouseDown}
                        onConnectorMouseDown={stableConnectorMouseDown}
                        onSelect={stableSelect}
                        onScroll={stableScroll}
                        onToggle={stableToggle}
                    />
                ))}
                {preview ? <path className="mg-link__preview" d={preview} /> : null}
                {marquee ? (
                    <rect
                        className="mg-marquee"
                        x={marquee.x}
                        y={marquee.y}
                        width={marquee.width}
                        height={marquee.height}
                    />
                ) : null}
            </g>
        </svg>
    )
}
