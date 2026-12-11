import { Table, ReferenceColumn, OverrideColumn } from '@servicenow/sdk/core'

export const x_2212197_mygraph_link = Table({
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
            element: 'a',
        },
        {
            name: 'index2',
            unique: false,
            element: 'b',
        },
    ],
    label: 'Link',
    name: 'x_2212197_mygraph_link',
    schema: {
        a: ReferenceColumn({
            cascadeRule: 'delete',
            label: 'Endpoint A',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_element',
        }),
        b: ReferenceColumn({
            cascadeRule: 'delete',
            label: 'Endpoint B',
            mandatory: true,
            referenceTable: 'x_2212197_mygraph_element',
        }),
        name: OverrideColumn({
            baseTable: 'x_2212197_mygraph_element',
            readOnlyOption: 'display_read_only',
            mandatory: false,
        }),
    },
})
