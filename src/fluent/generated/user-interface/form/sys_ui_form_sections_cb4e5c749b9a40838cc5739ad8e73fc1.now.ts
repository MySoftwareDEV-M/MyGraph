import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_element',
    view: default_view,
    sections: [
        {
            caption: 'Graph Element',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'name',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
