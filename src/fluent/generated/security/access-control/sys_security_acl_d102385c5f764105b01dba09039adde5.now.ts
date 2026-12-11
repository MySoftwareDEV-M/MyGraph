import { Acl } from '@servicenow/sdk/core'

Acl({
    $id: Now.ID['d102385c5f764105b01dba09039adde5'],
    description: 'Write access to the MyGraph REST API (/api/x_2212197_mygraph/graph).',
    localOrExisting: 'Existing',
    type: 'rest_endpoint',
    securityAttribute: 'user_is_authenticated',
    operation: 'execute',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    name: 'x_2212197_mygraph_graph_write',
})
