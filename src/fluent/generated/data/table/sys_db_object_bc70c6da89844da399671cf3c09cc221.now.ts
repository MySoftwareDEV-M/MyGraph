import { Table, StringColumn, MultiLineTextColumn } from '@servicenow/sdk/core'

export const x_2212197_mygraph_tag = Table({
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
    label: 'Tag',
    name: 'x_2212197_mygraph_tag',
    schema: {
        name: StringColumn({
            mandatory: true,
            maxLength: 80,
        }),
        description: MultiLineTextColumn({
            maxLength: 4000,
        }),
        color: StringColumn({
            maxLength: 20,
        }),
    },
})
