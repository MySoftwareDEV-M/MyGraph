import { Table, ReferenceColumn, IntegerColumn } from '@servicenow/sdk/core'

export const x_2212197_mygraph_node_entry = Table({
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
            element: 'node',
        },
    ],
    label: 'Node Entry',
    name: 'x_2212197_mygraph_node_entry',
    schema: {
        node: ReferenceColumn({
            cascadeRule: 'delete',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_node',
        }),
        order: IntegerColumn({
            default: '100',
            mandatory: true,
        }),
    },
})
