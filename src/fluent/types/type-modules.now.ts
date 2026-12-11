import { Record } from '@servicenow/sdk/core'

/* List modules for maintaining the element types (editors only). */

Record({
    $id: Now.ID['mygraph-module-node_type'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Node Types',
        hint: 'Maintain node types and their styling',
        link_type: 'LIST',
        name: 'x_2212197_mygraph_node_type',
        order: 200,
        roles: ['x_2212197_mygraph.mygraph_editor'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})

Record({
    $id: Now.ID['mygraph-module-entry_type'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Node Entry Types',
        hint: 'Maintain node entry types and their styling',
        link_type: 'LIST',
        name: 'x_2212197_mygraph_entry_type',
        order: 210,
        roles: ['x_2212197_mygraph.mygraph_editor'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})

Record({
    $id: Now.ID['mygraph-module-link_type'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Link Types',
        hint: 'Maintain link types and their styling',
        link_type: 'LIST',
        name: 'x_2212197_mygraph_link_type',
        order: 220,
        roles: ['x_2212197_mygraph.mygraph_editor'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})
