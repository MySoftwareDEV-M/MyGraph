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
            element: 'node',
        },
    ],
    label: 'Node Entry',
    name: 'x_2212197_mygraph_node_entry',
    schema: {
        type: ReferenceColumn({
            label: 'Type',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_entry_type',
            default:
                "javascript:new x_2212197_mygraph.MyGraphTypes().defaultTypeId('x_2212197_mygraph_entry_type', typeof current != 'undefined' ? current.getTableName() : '')",
            useReferenceQualifier: 'advanced',
            referenceQual: 'javascript:new x_2212197_mygraph.MyGraphTypes().typeQualifier(current)',
            hint: 'Determines how the element is displayed. Maintained under MyGraph > Node Entry Types.',
        }),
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
