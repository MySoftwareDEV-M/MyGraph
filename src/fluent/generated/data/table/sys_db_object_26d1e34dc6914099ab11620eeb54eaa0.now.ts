import { Table, FloatColumn, ReferenceColumn } from '@servicenow/sdk/core'

export const x_2212197_mygraph_node = Table({
    actions: {
        read: true,
        update: false,
        delete: false,
        create: false,
    },
    allowClientScripts: false,
    allowConfiguration: false,
    allowNewFields: false,
    allowUiActions: false,
    allowWebServiceAccess: true,
    extends: 'x_2212197_mygraph_element',
    extensible: true,
    index: [
        {
            name: 'index_type',
            unique: false,
            element: 'type',
        },
        {
            name: 'index',
            unique: false,
            element: 'layer',
        },
    ],
    label: 'Node',
    name: 'x_2212197_mygraph_node',
    schema: {
        type: ReferenceColumn({
            label: 'Type',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_node_type',
            default:
                "javascript:new x_2212197_mygraph.MyGraphTypes().defaultTypeId('x_2212197_mygraph_node_type', typeof current != 'undefined' ? current.getTableName() : '')",
            useReferenceQualifier: 'advanced',
            referenceQual: 'javascript:new x_2212197_mygraph.MyGraphTypes().typeQualifier(current)',
            hint: 'Determines how the element is displayed. Maintained under MyGraph > Node Types.',
        }),
        pos_x: FloatColumn({
            default: '0',
            label: 'Position X',
        }),
        pos_y: FloatColumn({
            default: '0',
            label: 'Position Y',
        }),
        layer: ReferenceColumn({
            cascadeRule: 'delete',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_layer',
        }),
    },
})
