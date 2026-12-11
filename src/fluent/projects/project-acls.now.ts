import { Acl } from '@servicenow/sdk/core'

/* Projects are shared: every MyGraph user reads them, mygraph_editor maintains them. */

Acl({
    $id: Now.ID['mygraph-acl-project-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_project',
})

Acl({
    $id: Now.ID['mygraph-acl-project-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project',
})

Acl({
    $id: Now.ID['mygraph-acl-project-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project',
})

Acl({
    $id: Now.ID['mygraph-acl-project-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project',
})

Acl({
    $id: Now.ID['mygraph-acl-project_position-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_project_position',
})

Acl({
    $id: Now.ID['mygraph-acl-project_position-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project_position',
})

Acl({
    $id: Now.ID['mygraph-acl-project_position-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project_position',
})

Acl({
    $id: Now.ID['mygraph-acl-project_position-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project_position',
})

Acl({
    $id: Now.ID['mygraph-acl-project_collapsed-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_project_collapsed',
})

Acl({
    $id: Now.ID['mygraph-acl-project_collapsed-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project_collapsed',
})

Acl({
    $id: Now.ID['mygraph-acl-project_collapsed-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project_collapsed',
})

Acl({
    $id: Now.ID['mygraph-acl-project_collapsed-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_project_collapsed',
})

Acl({
    $id: Now.ID['mygraph-acl-detail_field-read'],
    type: 'record',
    operation: 'read',
    roles: ['x_2212197_mygraph.mygraph_user'],
    table: 'x_2212197_mygraph_detail_field',
})

Acl({
    $id: Now.ID['mygraph-acl-detail_field-write'],
    type: 'record',
    operation: 'write',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_detail_field',
})

Acl({
    $id: Now.ID['mygraph-acl-detail_field-create'],
    type: 'record',
    operation: 'create',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_detail_field',
})

Acl({
    $id: Now.ID['mygraph-acl-detail_field-delete'],
    type: 'record',
    operation: 'delete',
    roles: ['x_2212197_mygraph.mygraph_editor'],
    table: 'x_2212197_mygraph_detail_field',
})
