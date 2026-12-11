import {
    FieldNameColumn,
    FloatColumn,
    IntegerColumn,
    MultiLineTextColumn,
    ReferenceColumn,
    StringColumn,
    Table,
    TableNameColumn,
} from '@servicenow/sdk/core'

/*
 * Projects: a shared, named state of the MyGraph views. A project stores the view
 * configuration (filters, zoom, sections, layers), the node positions and the
 * collapsed parent entries, plus the "Details and actions" field configuration.
 */

const ACTIONS = { read: true, create: false, update: false, delete: false }

export const x_2212197_mygraph_project = Table({
    name: 'x_2212197_mygraph_project',
    label: 'Project',
    display: 'name',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    schema: {
        name: StringColumn({ label: 'Name', mandatory: true, maxLength: 100 }),
        description: MultiLineTextColumn({ label: 'Description', maxLength: 1000 }),
        config: StringColumn({
            label: 'View configuration',
            maxLength: 16000,
            readOnly: true,
            hint: 'Filters, zoom, sections and layers as JSON; written by "Save project" in MyGraph.',
        }),
    },
})

export const x_2212197_mygraph_project_position = Table({
    name: 'x_2212197_mygraph_project_position',
    label: 'Project Node Position',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    index: [{ name: 'index_project_node', unique: true, element: ['project', 'node'] }],
    schema: {
        project: ReferenceColumn({
            label: 'Project',
            referenceTable: 'x_2212197_mygraph_project',
            mandatory: true,
            cascadeRule: 'delete',
        }),
        node: ReferenceColumn({
            label: 'Node',
            referenceTable: 'x_2212197_mygraph_node',
            mandatory: true,
            cascadeRule: 'delete',
        }),
        pos_x: FloatColumn({ label: 'Position X', default: '0' }),
        pos_y: FloatColumn({ label: 'Position Y', default: '0' }),
    },
})

export const x_2212197_mygraph_project_collapsed = Table({
    name: 'x_2212197_mygraph_project_collapsed',
    label: 'Project Collapsed Entry',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    index: [{ name: 'index_project_entry', unique: true, element: ['project', 'entry'] }],
    schema: {
        project: ReferenceColumn({
            label: 'Project',
            referenceTable: 'x_2212197_mygraph_project',
            mandatory: true,
            cascadeRule: 'delete',
        }),
        entry: ReferenceColumn({
            label: 'Node Entry',
            referenceTable: 'x_2212197_mygraph_node_entry',
            mandatory: true,
            cascadeRule: 'delete',
        }),
    },
})

export const x_2212197_mygraph_detail_field = Table({
    name: 'x_2212197_mygraph_detail_field',
    label: 'Detail Field',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    index: [{ name: 'index_project', unique: false, element: 'project' }],
    schema: {
        project: ReferenceColumn({
            label: 'Project',
            referenceTable: 'x_2212197_mygraph_project',
            mandatory: true,
            cascadeRule: 'delete',
        }),
        table_ref: ReferenceColumn({
            label: 'Element table',
            referenceTable: 'sys_db_object',
            useReferenceQualifier: 'advanced',
            referenceQual: 'javascript:new x_2212197_mygraph.MyGraphProjects().detailTableQualifier()',
            hint: 'Node, Node Entry or Link, or a table extending one of them. Applies to this table and all tables extending it.',
        }),
        table: TableNameColumn({
            label: 'Table',
            mandatory: true,
            hint: 'Node, Node Entry or Link, or a table extending one of them. Applies to this table and all tables extending it.',
        }),
        field: FieldNameColumn({
            label: 'Field',
            mandatory: true,
            dependent: 'table',
            hint: 'URL fields are shown as a "Link" button that opens a new tab.',
        }),
        label: StringColumn({ label: 'Label', maxLength: 80, hint: 'Optional; empty uses the field label.' }),
        node_type: ReferenceColumn({
            label: 'Node Type',
            referenceTable: 'x_2212197_mygraph_node_type',
            hint: 'Only for Node tables. Empty: all Node Types.',
        }),
        entry_type: ReferenceColumn({
            label: 'Node Entry Type',
            referenceTable: 'x_2212197_mygraph_entry_type',
            hint: 'Only for Node Entry tables. Empty: all Node Entry Types.',
        }),
        link_type: ReferenceColumn({
            label: 'Link Type',
            referenceTable: 'x_2212197_mygraph_link_type',
            hint: 'Only for Link tables. Empty: all Link Types.',
        }),
        order: IntegerColumn({ label: 'Order', default: '100', mandatory: true }),
    },
})
