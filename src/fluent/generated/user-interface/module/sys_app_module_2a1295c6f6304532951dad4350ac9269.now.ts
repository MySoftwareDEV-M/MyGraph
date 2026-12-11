import { Record } from '@servicenow/sdk/core'

Record({
    $id: Now.ID['2a1295c6f6304532951dad4350ac9269'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        hint: 'Open the Global View and Layer View',
        link_type: 'DIRECT',
        mobile_view_name: 'Mobile',
        order: 100,
        override_menu_roles: false,
        query: 'x_2212197_mygraph_mygraph.do',
        require_confirmation: true,
        roles: ['x_2212197_mygraph.mygraph_user'],
        sys_domain: 'global',
        sys_domain_path: '/',
        title: 'Open MyGraph',
        uncancelable: false,
    },
})
