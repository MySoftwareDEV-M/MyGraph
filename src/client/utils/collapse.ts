import { LayerData, LayerLink, LayerNode, LayerStub, NodeEntry } from '../services/types'

/** An entry row as shown in the Layer View, after collapsing. */
export interface DisplayEntry extends NodeEntry {
    collapsed: boolean
    /** Number of descendants hidden below this entry while it is collapsed. */
    hidden: number
}

export interface DisplayNode extends Omit<LayerNode, 'entries'> {
    entries: DisplayEntry[]
}

/** A drawn link: one real link, or several links bundled onto collapsed parents. */
export interface DisplayLink {
    key: string
    /** First link of the bundle; its a / b are replaced by the drawn endpoints. */
    link: LayerLink
    ids: string[]
    /** True when at least one end was moved onto a collapsed parent. */
    redirected: boolean
}

export interface CollapsedView {
    nodes: DisplayNode[]
    /** Hidden entry sys_id -> visible (collapsed) ancestor sys_id. */
    redirect: Record<string, string>
    links: DisplayLink[]
    stubs: LayerStub[]
}

/**
 * Applies the collapsed parents to the loaded layer: hidden descendants are left
 * out of the rows, and links and stubs of hidden entries are moved onto the
 * collapsed ancestor that is still visible. Links that end up with the same
 * endpoints are bundled into one drawn link.
 */
export function buildCollapsedView(data: LayerData, collapsed: Record<string, boolean>): CollapsedView {
    const redirect: Record<string, string> = {}
    const nodes: DisplayNode[] = data.nodes.map(node => {
        const entries: DisplayEntry[] = []
        // Entries arrive depth first: everything deeper than a collapsed entry
        // directly after it belongs to its subtree.
        let hideBelow = -1
        let owner: DisplayEntry | null = null
        node.entries.forEach(entry => {
            const depth = entry.depth || 0
            if (hideBelow >= 0 && depth > hideBelow && owner) {
                redirect[entry.sys_id] = owner.sys_id
                owner.hidden += 1
                return
            }
            const isCollapsed = !!entry.has_children && !!collapsed[entry.sys_id]
            const row: DisplayEntry = { ...entry, depth, collapsed: isCollapsed, hidden: 0 }
            entries.push(row)
            hideBelow = isCollapsed ? depth : -1
            owner = isCollapsed ? row : null
        })
        return { ...node, entries }
    })

    const target = (id: string) => redirect[id] || id
    const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

    // Pairs that carry at least one redirected link are drawn as one bundle,
    // including real links between the same two visible elements.
    const bundled: Record<string, boolean> = {}
    data.links.forEach(link => {
        const a = target(link.a)
        const b = target(link.b)
        if (a !== link.a || b !== link.b) bundled[pairKey(a, b)] = true
    })

    const links: DisplayLink[] = []
    const bundles: Record<string, DisplayLink> = {}
    data.links.forEach(link => {
        const a = target(link.a)
        const b = target(link.b)
        if (a === b) return // both ends inside the same collapsed subtree
        const key = pairKey(a, b)
        if (!bundled[key]) {
            links.push({ key: link.sys_id, link, ids: [link.sys_id], redirected: false })
            return
        }
        const bundle = bundles[key]
        if (bundle) {
            bundle.ids.push(link.sys_id)
            return
        }
        bundles[key] = { key, link: { ...link, a, b }, ids: [link.sys_id], redirected: true }
        links.push(bundles[key])
    })

    const seenStub: Record<string, boolean> = {}
    const stubs: LayerStub[] = []
    data.stubs.forEach(stub => {
        const element = target(stub.element)
        const key = `${element}|${stub.target_element}`
        if (seenStub[key]) return
        seenStub[key] = true
        stubs.push(element === stub.element ? stub : { ...stub, element })
    })

    return { nodes, redirect, links, stubs }
}
