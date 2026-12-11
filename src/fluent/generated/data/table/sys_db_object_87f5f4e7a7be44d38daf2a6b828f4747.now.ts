import { Table, StringColumn } from '@servicenow/sdk/core'

export const x_2212197_mygraph_element = Table({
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
    display: 'name',
    extensible: true,
    label: 'Graph Element',
    name: 'x_2212197_mygraph_element',
    schema: {
        name: StringColumn({
            mandatory: true,
            maxLength: 120,
        }),
    },
})
