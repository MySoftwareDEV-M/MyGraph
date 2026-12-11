import { Acl } from '@servicenow/sdk/core'

Acl({
    $id: Now.ID['d28cc08b5bed470cae6ab84f6da6e0ef'],
    description: 'Read access to the MyGraph REST API (/api/x_2212197_mygraph/graph).',
    localOrExisting: 'Existing',
    type: 'rest_endpoint',
    securityAttribute: 'user_is_authenticated',
    operation: 'execute',
    roles: ['x_2212197_mygraph.mygraph_user'],
    name: 'x_2212197_mygraph_graph_read',
})
