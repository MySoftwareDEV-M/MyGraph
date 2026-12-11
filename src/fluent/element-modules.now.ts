import { Record } from '@servicenow/sdk/core'

/* Menu section "Elements": lists of the graph elements. */

Record({
    $id: Now.ID['mygraph-module-section-elements'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Elements',
        link_type: 'SEPARATOR',
        order: 300,
        roles: ['x_2212197_mygraph.mygraph_user'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})

Record({
    $id: Now.ID['mygraph-module-nodes'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Nodes',
        hint: 'All nodes, including tables extending Node',
        link_type: 'LIST',
        name: 'x_2212197_mygraph_node',
        order: 310,
        roles: ['x_2212197_mygraph.mygraph_user'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})

Record({
    $id: Now.ID['mygraph-module-entries'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Node Entries',
        hint: 'All node entries, including tables extending Node Entry',
        link_type: 'LIST',
        name: 'x_2212197_mygraph_node_entry',
        order: 320,
        roles: ['x_2212197_mygraph.mygraph_user'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})

Record({
    $id: Now.ID['mygraph-module-links'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Links',
        hint: 'All links between nodes and node entries',
        link_type: 'LIST',
        name: 'x_2212197_mygraph_link',
        order: 330,
        roles: ['x_2212197_mygraph.mygraph_user'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})
