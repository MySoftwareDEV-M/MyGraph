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
    index: [
        {
            name: 'index',
            unique: false,
            element: 'layer',
        },
    ],
    label: 'Node',
    name: 'x_2212197_mygraph_node',
    schema: {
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
