import { List, default_view } from '@servicenow/sdk/core'

List({
    table: 'x_2212197_mygraph_node',
    view: default_view,
    columns: ['name', 'layer', 'pos_x', 'pos_y'],
})
