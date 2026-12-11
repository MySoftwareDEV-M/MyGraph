/** Geometry shared by the Global View (collapsed) and the Layer View (expanded). */

export const NODE_W = 210
export const HEAD_H = 32
export const ROW_H = 22
export const MAX_BODY_H = 132

export const GLOBAL_NODE_W = 168
export const GLOBAL_NODE_H = 30
export const BAND_LABEL_H = 28
export const BAND_GAP = 12

export const CANVAS_PAD = 48
export const STUB_LEN = 34

export const clamp = (input: number, min: number, max: number): number =>
    Math.min(Math.max(input, min), Math.max(min, max))

/** Height of the scrollable entry area of an expanded node. */
export const bodyHeight = (entryCount: number): number =>
    entryCount === 0 ? 0 : Math.min(entryCount * ROW_H, MAX_BODY_H)

export const nodeHeight = (entryCount: number): number => HEAD_H + bodyHeight(entryCount)

/** Index range [first, last) of the entry rows inside a node's visible body window. */
export const visibleRows = (entryCount: number, scroll: number): { first: number; last: number } => {
    const first = Math.max(0, Math.floor(scroll / ROW_H))
    const last = Math.min(entryCount, Math.ceil((scroll + bodyHeight(entryCount)) / ROW_H))
    return { first, last }
}

export const maxScroll =(entryCount: number): number => Math.max(0, entryCount * ROW_H - bodyHeight(entryCount))

/** Y of an entry row centre, clamped to the visible body window. */
export const entryCentreY = (nodeY: number, index: number, entryCount: number, scroll: number): number => {
    const bodyTop = nodeY + HEAD_H
    const bodyBottom = bodyTop + bodyHeight(entryCount)
    const raw = bodyTop + index * ROW_H + ROW_H / 2 - scroll
    return clamp(raw, bodyTop + 2, Math.max(bodyTop + 2, bodyBottom - 2))
}

export interface Rect {
    x: number
    y: number
    width: number
    height: number
}

export const rectFromPoints = (x0: number, y0: number, x1: number, y1: number): Rect => ({
    x: Math.min(x0, x1),
    y: Math.min(y0, y1),
    width: Math.abs(x1 - x0),
    height: Math.abs(y1 - y0),
})

export const rectsOverlap = (a: Rect, b: Rect): boolean =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y

export const pointInRect = (x: number, y: number, rect: Rect): boolean =>
    x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height

/** Line thickness of a rolled up Global View edge, driven by its link count. */
export const edgeWidth = (count: number): number => clamp(1.25 + (count - 1) * 0.75, 1.25, 6)

/** Length of the straight horizontal piece at both ends of a link, so that markers sit on a straight line. */
export const LINK_STRAIGHT = 18

/**
 * Link path between two anchors: a straight horizontal piece leaves the start,
 * a bezier bends over to the end, and a straight horizontal piece enters it.
 * startDir is the direction the link leaves the start (+1 = to the right,
 * -1 = to the left), endDir the direction it travels when entering the end.
 * Both default to the direction from start to end.
 */
export const curve = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    startDir?: 1 | -1,
    endDir?: 1 | -1,
): string => {
    const towards: 1 | -1 = x2 >= x1 ? 1 : -1
    const d1 = startDir || towards
    const d2 = endDir || towards
    const sx = x1 + d1 * LINK_STRAIGHT
    const ex = x2 - d2 * LINK_STRAIGHT
    const delta = clamp(Math.abs(ex - sx) / 2, 16, 90)
    return `M ${x1} ${y1} H ${sx} C ${sx + d1 * delta} ${y1}, ${ex - d2 * delta} ${y2}, ${ex} ${y2} H ${x2}`
}
