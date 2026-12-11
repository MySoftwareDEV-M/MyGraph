import { List, default_view } from '@servicenow/sdk/core'

List({
    table: 'x_2212197_mygraph_layer',
    view: default_view,
    columns: ['name', 'description', 'order'],
})
