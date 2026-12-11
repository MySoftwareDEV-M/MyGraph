import { Acl } from '@servicenow/sdk/core'

Acl({
    $id: Now.ID['1919ac4c814e4f37b2b459d97ecebbed'],
    localOrExisting: 'Existing',
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_node',
})
