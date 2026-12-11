import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_node',
    view: default_view,
    sections: [
        {
            caption: 'Node',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'layer',
                            type: 'table_field',
                        },
                        {
                            field: 'type',
                            type: 'table_field',
                        },
                    ],
                    rightElements: [
                        {
                            field: 'pos_x',
                            type: 'table_field',
                        },
                        {
                            field: 'pos_y',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
