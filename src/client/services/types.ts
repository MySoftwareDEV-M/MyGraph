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
    /** True when the project has no position for the node yet (placed in a grid by the server). */
    auto?: boolean
    type: string
}

export interface GlobalEdge {
    a_node: string
    b_node: string
    count: number
    link_ids: string[]
    /** Link Type shared by all rolled-up links, '' when they differ. */
    type: string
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
    type: string
    /** Parent entry in the same node, '' for top-level entries. */
    parent: string
    /** Nesting level, 0 = top level. Entries arrive in tree order (depth first). */
    depth: number
    has_children: boolean
}

export interface LayerNode {
    sys_id: string
    name: string
    pos_x: number
    pos_y: number
    type: string
    entries: NodeEntry[]
    auto?: boolean
}

export interface LayerLink {
    sys_id: string
    name: string
    a: string
    b: string
    a_class: string
    b_class: string
    type: string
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

/** A field configured for "Details and actions" in the project. */
export interface DetailItem {
    field: string
    label: string
    /** url: shown as a "Link" button that opens a new tab. */
    kind: 'url' | 'text'
    value: string
}

export interface ElementDetail {
    sys_id: string
    /** Most specific table of the record (may extend Node / Node Entry / Link). */
    sys_class_name: string
    table_label?: string
    /** Fields configured in the project; null when none apply (default fields are shown). */
    configured?: DetailItem[] | null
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

export interface ProjectSummary {
    sys_id: string
    name: string
    description: string
}

/** Saved view configuration of a project (stored as JSON). */
export interface ProjectConfig {
    start?: string
    layer?: string
    span?: number
    pane?: string
    filter?: Record<string, string[]>
    layerViewport?: { scale: number; tx: number; ty: number }
    globalViewport?: { scale: number; pans: Record<string, { tx: number; ty: number }> }
}

export interface ProjectData extends ProjectSummary {
    config: ProjectConfig
    collapsed: string[]
    can_write: boolean
}

export interface ProjectSave {
    config: ProjectConfig
    positions: PositionUpdate[]
    collapsed: string[]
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

/* ------------------------------------------------------------------ */
/* Element types: styling values are choice values of the type tables */
/* ------------------------------------------------------------------ */

export interface ElementTypeStyle {
    sys_id: string
    name: string
    is_default: boolean
    stroke_color: string
    stroke_style: string
    stroke_width: string
    font_color: string
    font_size: string
    font_style: string
}

export interface NodeType extends ElementTypeStyle {
    fill_color: string
    shape: string
}

export type EntryType = NodeType

export interface LinkType extends ElementTypeStyle {
    arrow_start: string
    arrow_end: string
}

export interface TypesData {
    node_types: NodeType[]
    entry_types: EntryType[]
    link_types: LinkType[]
}
