import { Form, default_view } from '@servicenow/sdk/core'

Form({
    table: 'x_2212197_mygraph_node_type',
    view: default_view,
    sections: [
        {
            caption: 'Node Type',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'name', type: 'table_field' },
                        { field: 'is_default', type: 'table_field' },
                        { field: 'table', type: 'table_field' },
                        { field: 'fill_color', type: 'table_field' },
                        { field: 'shape', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'stroke_color', type: 'table_field' },
                        { field: 'stroke_style', type: 'table_field' },
                        { field: 'stroke_width', type: 'table_field' },
                        { field: 'font_color', type: 'table_field' },
                        { field: 'font_size', type: 'table_field' },
                        { field: 'font_style', type: 'table_field' },
                    ],
                },
                {
                    layout: 'one-column',
                    elements: [
                        { field: 'description', type: 'table_field' },
                    ],
                },
            ],
        },
    ],
})

Form({
    table: 'x_2212197_mygraph_entry_type',
    view: default_view,
    sections: [
        {
            caption: 'Node Entry Type',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'name', type: 'table_field' },
                        { field: 'is_default', type: 'table_field' },
                        { field: 'table', type: 'table_field' },
                        { field: 'fill_color', type: 'table_field' },
                        { field: 'shape', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'stroke_color', type: 'table_field' },
                        { field: 'stroke_style', type: 'table_field' },
                        { field: 'stroke_width', type: 'table_field' },
                        { field: 'font_color', type: 'table_field' },
                        { field: 'font_size', type: 'table_field' },
                        { field: 'font_style', type: 'table_field' },
                    ],
                },
                {
                    layout: 'one-column',
                    elements: [
                        { field: 'description', type: 'table_field' },
                    ],
                },
            ],
        },
    ],
})

Form({
    table: 'x_2212197_mygraph_link_type',
    view: default_view,
    sections: [
        {
            caption: 'Link Type',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'name', type: 'table_field' },
                        { field: 'is_default', type: 'table_field' },
                        { field: 'arrow_start', type: 'table_field' },
                        { field: 'arrow_end', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'stroke_color', type: 'table_field' },
                        { field: 'stroke_style', type: 'table_field' },
                        { field: 'stroke_width', type: 'table_field' },
                        { field: 'font_color', type: 'table_field' },
                        { field: 'font_size', type: 'table_field' },
                        { field: 'font_style', type: 'table_field' },
                    ],
                },
                {
                    layout: 'one-column',
                    elements: [
                        { field: 'description', type: 'table_field' },
                    ],
                },
            ],
        },
    ],
})
