/** Shapes returned by /api/x_2212197_mygraph/graph. */

export const NODE_CLASS = 'x_2212197_mygraph_node'
export const ENTRY_CLASS = 'x_2212197_mygraph_node_entry'
export const LINK_CLASS = 'x_2212197_mygraph_link'

export type ElementKind = 'node' | 'node_entry' | 'link'

export interface Layer {
    sys_id: string
    name: string
    order: number
}

export interface GlobalNode {
    sys_id: string
    name: string
    layer: string
    pos_x: number
    pos_y: number
}

export interface GlobalEdge {
    a_node: string
    b_node: string
    count: number
    link_ids: string[]
}

export interface GlobalStub {
    node: string
    link_id: string
    target_element: string
    target_name: string
    target_layer: string
    target_layer_name: string
}

export interface GlobalData {
    layers: Layer[]
    nodes: GlobalNode[]
    edges: GlobalEdge[]
    stubs: GlobalStub[]
}

export interface NodeEntry {
    sys_id: string
    name: string
    order: number
}

export interface LayerNode {
    sys_id: string
    name: string
    pos_x: number
    pos_y: number
    entries: NodeEntry[]
}

export interface LayerLink {
    sys_id: string
    name: string
    a: string
    b: string
    a_class: string
    b_class: string
}

export interface LayerStub {
    element: string
    link_id: string
    target_element: string
    target_name: string
    target_class: string
    target_layer: string
    target_layer_name: string
}

export interface LayerData {
    layer: Layer
    nodes: LayerNode[]
    links: LayerLink[]
    stubs: LayerStub[]
}

export interface Tag {
    sys_id: string
    name: string
    color: string
}

export interface ElementDetail {
    sys_id: string
    sys_class_name: string
    type: ElementKind
    name: string
    fields: Record<string, any>
    tags: Tag[]
    audit: {
        sys_created_on: string
        sys_created_by: string
        sys_updated_on: string
        sys_updated_by: string
    }
}

export interface PositionUpdate {
    sys_id: string
    pos_x: number
    pos_y: number
}

/** A selected element: nodes, node entries and links can be mixed. */
export interface Selected {
    sysId: string
    kind: ElementKind
}

export const kindOfClass = (className: string): ElementKind => {
    if (className === ENTRY_CLASS) return 'node_entry'
    if (className === LINK_CLASS) return 'link'
    return 'node'
}

export const KIND_LABEL: Record<ElementKind, string> = {
    node: 'Nodes',
    node_entry: 'Node Entries',
    link: 'Links',
}
