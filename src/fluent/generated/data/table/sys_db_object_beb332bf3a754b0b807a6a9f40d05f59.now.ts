import { Table, ReferenceColumn } from '@servicenow/sdk/core'

export const x_2212197_mygraph_element_tag = Table({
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
    index: [
        {
            name: 'index',
            unique: false,
            element: 'element',
        },
        {
            name: 'index2',
            unique: false,
            element: 'tag',
        },
    ],
    label: 'Element Tag',
    name: 'x_2212197_mygraph_element_tag',
    schema: {
        element: ReferenceColumn({
            cascadeRule: 'delete',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_element',
        }),
        tag: ReferenceColumn({
            cascadeRule: 'delete',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_tag',
        }),
    },
})
