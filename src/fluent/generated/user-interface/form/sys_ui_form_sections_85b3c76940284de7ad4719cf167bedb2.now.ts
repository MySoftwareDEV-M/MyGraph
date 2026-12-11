import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_link',
    view: default_view,
    sections: [
        {
            caption: 'Link',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'a',
                            type: 'table_field',
                        },
                        {
                            field: 'b',
                            type: 'table_field',
                        },
                        {
                            field: 'type',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
