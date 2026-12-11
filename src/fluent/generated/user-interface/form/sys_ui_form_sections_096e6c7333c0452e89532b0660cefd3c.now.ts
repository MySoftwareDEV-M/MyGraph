import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_node_entry',
    view: default_view,
    sections: [
        {
            caption: 'Node Entry',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'node',
                            type: 'table_field',
                        },
                        {
                            field: 'parent',
                            type: 'table_field',
                        },
                        {
                            field: 'type',
                            type: 'table_field',
                        },
                        {
                            field: 'order',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
