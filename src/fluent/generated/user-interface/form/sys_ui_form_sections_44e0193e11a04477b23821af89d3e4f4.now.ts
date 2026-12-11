import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_layer',
    view: default_view,
    sections: [
        {
            caption: 'Layer',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'order',
                            type: 'table_field',
                        },
                        {
                            field: 'description',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
