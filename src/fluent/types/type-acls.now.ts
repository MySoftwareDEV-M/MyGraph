import { Acl } from '@servicenow/sdk/core'

/* Read for all MyGraph users; maintaining types is reserved to mygraph_editor. */

Acl({
    $id: Now.ID['mygraph-acl-element_type-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_element_type',
})

Acl({
    $id: Now.ID['mygraph-acl-element_type-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_element_type',
})

Acl({
    $id: Now.ID['mygraph-acl-element_type-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_element_type',
})

Acl({
    $id: Now.ID['mygraph-acl-element_type-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_element_type',
})

Acl({
    $id: Now.ID['mygraph-acl-node_type-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_node_type',
})

Acl({
    $id: Now.ID['mygraph-acl-node_type-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_node_type',
})

Acl({
    $id: Now.ID['mygraph-acl-node_type-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_node_type',
})

Acl({
    $id: Now.ID['mygraph-acl-node_type-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_node_type',
})

Acl({
    $id: Now.ID['mygraph-acl-entry_type-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_entry_type',
})

Acl({
    $id: Now.ID['mygraph-acl-entry_type-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_entry_type',
})

Acl({
    $id: Now.ID['mygraph-acl-entry_type-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_entry_type',
})

Acl({
    $id: Now.ID['mygraph-acl-entry_type-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_entry_type',
})

Acl({
    $id: Now.ID['mygraph-acl-link_type-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_link_type',
})

Acl({
    $id: Now.ID['mygraph-acl-link_type-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_link_type',
})

Acl({
    $id: Now.ID['mygraph-acl-link_type-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_link_type',
})

Acl({
    $id: Now.ID['mygraph-acl-link_type-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_link_type',
})
