import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_element_tag',
    view: default_view,
    sections: [
        {
            caption: 'Element Tag',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        {
                            field: 'element',
                            type: 'table_field',
                        },
                        {
                            field: 'tag',
                            type: 'table_field',
                        },
                    ],
                },
            ],
        },
    ],
})
