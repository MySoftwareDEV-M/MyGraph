import { EntryType, LinkType, NodeType, TypesData } from '../services/types'

/*
 * Maps the choice values of a type to static CSS classes (see styles.css,
 * section "Element types"). Elements without a type get no classes and keep the
 * standard look. Nothing here creates CSS at runtime.
 */

export interface TypeIndex {
    nodes: Record<string, NodeType>
    entries: Record<string, EntryType>
    links: Record<string, LinkType>
    linkList: LinkType[]
    defaultLink: string
}

export const EMPTY_TYPES: TypeIndex = { nodes: {}, entries: {}, links: {}, linkList: [], defaultLink: '' }

const byId = <T extends { sys_id: string }>(items: T[]): Record<string, T> => {
    const result: Record<string, T> = {}
    items.forEach(item => {
        result[item.sys_id] = item
    })
    return result
}

export function buildTypeIndex(data: TypesData | null): TypeIndex {
    if (!data) return EMPTY_TYPES
    const linkList = data.link_types || []
    const defaultLink = linkList.filter(type => type.is_default)[0]
    return {
        nodes: byId(data.node_types || []),
        entries: byId(data.entry_types || []),
        links: byId(linkList),
        linkList,
        defaultLink: defaultLink ? defaultLink.sys_id : '',
    }
}

interface StrokeStyle {
    stroke_color: string
    stroke_style: string
    stroke_width: string
}

interface FontStyle {
    font_color: string
    font_size: string
    font_style: string
}

/** Classes for the outline of a shape or a line. */
export const strokeClasses = (type: StrokeStyle | undefined, withWidth = true): string =>
    type
        ? [
              `mg-sc--${type.stroke_color}`,
              `mg-ss--${type.stroke_style}`,
              withWidth ? `mg-sw--${type.stroke_width}` : '',
          ]
              .filter(Boolean)
              .join(' ')
        : ''

export const fillClass = (type: { fill_color: string } | undefined): string =>
    type ? `mg-fill--${type.fill_color}` : ''

/** Classes for the label text of an element. */
export const textClasses = (type: FontStyle | undefined): string =>
    type ? `mg-tc--${type.font_color} mg-tsz--${type.font_size} mg-tst--${type.font_style}` : ''

export const join = (...classes: string[]): string => classes.filter(Boolean).join(' ')

/* ---------------------------- shapes ---------------------------- */

export type ShapeGeometry =
    | { kind: 'rect'; rx: number }
    | { kind: 'polygon'; points: string }

/** Outline of a node head or an entry row inside the box x/y/w/h. */
export function shapeGeometry(shape: string | undefined, x: number, y: number, w: number, h: number): ShapeGeometry {
    switch (shape) {
        case 'rectangle':
            return { kind: 'rect', rx: 0 }
        case 'pill':
            return { kind: 'rect', rx: h / 2 }
        case 'cut_corners': {
            const c = Math.min(8, h / 3)
            return {
                kind: 'polygon',
                points: [
                    [x + c, y],
                    [x + w - c, y],
                    [x + w, y + c],
                    [x + w, y + h - c],
                    [x + w - c, y + h],
                    [x + c, y + h],
                    [x, y + h - c],
                    [x, y + c],
                ]
                    .map(point => point.join(','))
                    .join(' '),
            }
        }
        case 'hexagon': {
            const c = h / 2
            return {
                kind: 'polygon',
                points: [
                    [x + c, y],
                    [x + w - c, y],
                    [x + w, y + h / 2],
                    [x + w - c, y + h],
                    [x + c, y + h],
                    [x, y + h / 2],
                ]
                    .map(point => point.join(','))
                    .join(' '),
            }
        }
        default:
            return { kind: 'rect', rx: 4 }
    }
}

/** Horizontal text inset so labels do not run into rounded or pointed ends. */
export const textInset = (shape: string | undefined, h: number): number =>
    shape === 'pill' || shape === 'hexagon' ? h / 2 + 4 : 10

/* ---------------------------- arrows ---------------------------- */

/** SVG marker id for an arrow shape in a line color, '' for no arrow. */
export const markerId = (arrow: string | undefined, color: string | undefined): string =>
    arrow && arrow !== 'none' ? `mg-mk-${arrow}-${color || 'standard'}` : ''

/** All arrow/color combinations used by the link types, each rendered once as a marker. */
export function usedMarkers(links: LinkType[]): { id: string; arrow: string; color: string }[] {
    const seen: Record<string, boolean> = {}
    const result: { id: string; arrow: string; color: string }[] = []
    links.forEach(type => {
        ;[type.arrow_start, type.arrow_end].forEach(arrow => {
            const id = markerId(arrow, type.stroke_color)
            if (!id || seen[id]) return
            seen[id] = true
            result.push({ id, arrow, color: type.stroke_color || 'standard' })
        })
    })
    return result
}
