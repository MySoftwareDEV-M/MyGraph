import { ElementKind, Selected } from '../services/types'

export const isSelected = (selection: Selected[], sysId: string): boolean =>
    selection.some((item) => item.sysId === sysId)

/** Single click replaces the selection, Ctrl/Cmd click toggles it. */
export const applyClick = (selection: Selected[], item: Selected, additive: boolean): Selected[] => {
    if (!additive) return [item]
    if (isSelected(selection, item.sysId)) {
        return selection.filter((entry) => entry.sysId !== item.sysId)
    }
    return selection.concat([item])
}

export const mergeSelection = (selection: Selected[], items: Selected[], additive: boolean): Selected[] => {
    const base = additive ? selection.slice() : []
    items.forEach((item) => {
        if (!isSelected(base, item.sysId)) base.push(item)
    })
    return base
}

export const countByKind = (selection: Selected[]): Record<ElementKind, number> => {
    const counts: Record<ElementKind, number> = { node: 0, node_entry: 0, link: 0 }
    selection.forEach((item) => {
        counts[item.kind] = counts[item.kind] + 1
    })
    return counts
}

export const idsOfKind = (selection: Selected[], kind: ElementKind): string[] =>
    selection.filter((item) => item.kind === kind).map((item) => item.sysId)

export const sameSelection = (a: Selected[], b: Selected[]): boolean =>
    a.length === b.length && a.every((item, index) => item.sysId === b[index].sysId)
