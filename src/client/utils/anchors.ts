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

export interface LayerIndex {
    /** Canvas position of every node head. */
    positions: Record<string, Point>
    /** Connection anchors for node heads and entry rows. */
    anchors: Record<string, Anchor>
    /** Entry sys_id -> owning node sys_id. */
    owner: Record<string, string>
    /** Node sys_id -> node height including the entry area. */
    heights: Record<string, number>
}

export const basePosition = (node: LayerNode): Point => ({
    x: Math.max(0, node.pos_x) + ORIGIN,
    y: Math.max(0, node.pos_y) + ORIGIN,
})

export function buildLayerIndex(
    nodes: LayerNode[],
    overrides: Record<string, Point>,
    scrolls: Record<string, number>
): LayerIndex {
    const positions: Record<string, Point> = {}
    const anchors: Record<string, Anchor> = {}
    const owner: Record<string, string> = {}
    const heights: Record<string, number> = {}

    nodes.forEach((node) => {
        const override = overrides[node.sys_id]
        const position = override || basePosition(node)
        positions[node.sys_id] = position
        heights[node.sys_id] = nodeHeight(node.entries.length)
        anchors[node.sys_id] = {
            leftX: position.x,
            rightX: position.x + NODE_W,
            y: position.y + HEAD_H / 2,
            cx: position.x + NODE_W / 2,
        }
        const scroll = scrolls[node.sys_id] || 0
        node.entries.forEach((entry, index) => {
            owner[entry.sys_id] = node.sys_id
            anchors[entry.sys_id] = {
                leftX: position.x,
                rightX: position.x + NODE_W,
                y: entryCentreY(position.y, index, node.entries.length, scroll),
                cx: position.x + NODE_W / 2,
            }
        })
    })

    return { positions, anchors, owner, heights }
}

/** Picks the facing sides of two anchors so links never cross their own node. */
export const endpoints = (a: Anchor, b: Anchor): { from: Point; to: Point } => {
    const aIsLeft = a.cx <= b.cx
    return {
        from: { x: aIsLeft ? a.rightX : a.leftX, y: a.y },
        to: { x: aIsLeft ? b.leftX : b.rightX, y: b.y },
    }
}
