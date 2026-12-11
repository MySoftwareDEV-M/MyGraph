import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_tag',
    view: default_view,
    sections: [
        {
            caption: 'Tag',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                        {
                            field: 'color',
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
