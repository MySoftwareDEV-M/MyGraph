import { Table, StringColumn, MultiLineTextColumn, IntegerColumn } from '@servicenow/sdk/core'

export const x_2212197_mygraph_layer = Table({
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
    label: 'Layer',
    name: 'x_2212197_mygraph_layer',
    schema: {
        name: StringColumn({
            mandatory: true,
            maxLength: 120,
        }),
        description: MultiLineTextColumn({
            maxLength: 4000,
        }),
        order: IntegerColumn({
            default: '100',
            mandatory: true,
        }),
    },
})
