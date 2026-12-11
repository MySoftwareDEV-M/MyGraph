import { LayerNode } from '../services/types'
import { HEAD_H, NODE_W, entryCentreY, nodeHeight } from './layout'

/** Canvas padding applied to the stored pos_x / pos_y values. */
export const ORIGIN = 16

export interface Point {
    x: number
    y: number
}

export interface Anchor {
    leftX: number
    rightX: number
    y: number
    cx: number
}

/** Where an entry sits inside its node; built once per loaded layer. */
export interface EntrySlot {
    node: string
    index: number
    count: number
}

export interface LayerIndex {
    /** Canvas position of every node head. */
    positions: Record<string, Point>
    /**
     * Connection anchors for node heads and for the entries that carry links or
     * stubs. Other entries get their anchor on demand via anchorOf().
     */
    anchors: Record<string, Anchor>
    /** Node sys_id -> node height including the entry area. */
    heights: Record<string, number>
}

export const basePosition = (node: LayerNode): Point => ({
    x: Math.max(0, node.pos_x) + ORIGIN,
    y: Math.max(0, node.pos_y) + ORIGIN,
})

/** Stored positions of all nodes; stable objects so memoised nodes skip re-rendering. */
export function buildBasePositions(nodes: LayerNode[]): Record<string, Point> {
    const result: Record<string, Point> = {}
    nodes.forEach(node => {
        result[node.sys_id] = basePosition(node)
    })
    return result
}

export function buildEntrySlots(nodes: LayerNode[]): Record<string, EntrySlot> {
    const result: Record<string, EntrySlot> = {}
    nodes.forEach(node => {
        const count = node.entries.length
        node.entries.forEach((entry, index) => {
            result[entry.sys_id] = { node: node.sys_id, index, count }
        })
    })
    return result
}

const nodeAnchor = (position: Point): Anchor => ({
    leftX: position.x,
    rightX: position.x + NODE_W,
    y: position.y + HEAD_H / 2,
    cx: position.x + NODE_W / 2,
})

const entryAnchor = (position: Point, slot: EntrySlot, scroll: number): Anchor => ({
    leftX: position.x,
    rightX: position.x + NODE_W,
    y: entryCentreY(position.y, slot.index, slot.count, scroll),
    cx: position.x + NODE_W / 2,
})

/**
 * Positions, heights and anchors for the current drag/scroll state. Cost grows
 * with the number of nodes and linked entries only, not with all entries, because
 * it runs on every pointer move while dragging.
 */
export function buildLayerIndex(
    nodes: LayerNode[],
    base: Record<string, Point>,
    overrides: Record<string, Point>,
    scrolls: Record<string, number>,
    slots: Record<string, EntrySlot>,
    anchoredEntries: string[],
): LayerIndex {
    const positions: Record<string, Point> = {}
    const anchors: Record<string, Anchor> = {}
    const heights: Record<string, number> = {}

    nodes.forEach(node => {
        const position = overrides[node.sys_id] || base[node.sys_id] || basePosition(node)
        positions[node.sys_id] = position
        heights[node.sys_id] = nodeHeight(node.entries.length)
        anchors[node.sys_id] = nodeAnchor(position)
    })

    anchoredEntries.forEach(entryId => {
        const slot = slots[entryId]
        const position = slot ? positions[slot.node] : undefined
        if (!slot || !position) return
        anchors[entryId] = entryAnchor(position, slot, scrolls[slot.node] || 0)
    })

    return { positions, anchors, heights }
}

/** Anchor of any node or entry, computed on demand for entries without links. */
export function anchorOf(
    index: LayerIndex,
    slots: Record<string, EntrySlot>,
    scrolls: Record<string, number>,
    id: string,
): Anchor | null {
    if (index.anchors[id]) return index.anchors[id]
    const slot = slots[id]
    const position = slot ? index.positions[slot.node] : undefined
    if (!slot || !position) return null
    return entryAnchor(position, slot, scrolls[slot.node] || 0)
}

/** Picks the facing sides of two anchors so links never cross their own node. */
export const endpoints = (a: Anchor, b: Anchor): { from: Point; to: Point; dir: 1 | -1 } => {
    const aIsLeft = a.cx <= b.cx
    return {
        from: { x: aIsLeft ? a.rightX : a.leftX, y: a.y },
        to: { x: aIsLeft ? b.leftX : b.rightX, y: b.y },
        /** +1: leaves a to the right and enters b from the left; -1: the other way round. */
        dir: aIsLeft ? 1 : -1,
    }
}
