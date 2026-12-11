import { Form, List, Record, default_view } from '@servicenow/sdk/core'

/* Menu module, forms and the "Detail fields" related list of a project. */

Record({
    $id: Now.ID['mygraph-module-project'],
    table: 'sys_app_module',
    data: {
        active: true,
        application: 'f794f14b45cc44ff94f6172e190be44e',
        title: 'Projects',
        hint: 'Saved MyGraph views with node positions and Details and actions configuration',
        link_type: 'LIST',
        name: 'x_2212197_mygraph_project',
        order: 150,
        roles: ['x_2212197_mygraph.mygraph_user'],
        override_menu_roles: false,
        uncancelable: false,
        require_confirmation: false,
    },
})

Form({
    table: 'x_2212197_mygraph_project',
    view: default_view,
    sections: [
        {
            caption: 'Project',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        { field: 'name', type: 'table_field' },
                        { field: 'description', type: 'table_field' },
                        { field: 'config', type: 'table_field' },
                    ],
                },
            ],
        },
    ],
})

Form({
    table: 'x_2212197_mygraph_detail_field',
    view: default_view,
    sections: [
        {
            caption: 'Detail Field',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'project', type: 'table_field' },
                        { field: 'table_ref', type: 'table_field' },
                        { field: 'table', type: 'table_field' },
                        { field: 'field', type: 'table_field' },
                        { field: 'label', type: 'table_field' },
                        { field: 'order', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'node_type', type: 'table_field' },
                        { field: 'entry_type', type: 'table_field' },
                        { field: 'link_type', type: 'table_field' },
                    ],
                },
            ],
        },
    ],
})

const projectRelatedLists = Record({
    $id: Now.ID['mygraph-project-related-lists'],
    table: 'sys_ui_related_list',
    data: {
        name: 'x_2212197_mygraph_project',
        view: default_view,
    },
})

Record({
    $id: Now.ID['mygraph-project-related-list-detail-fields'],
    table: 'sys_ui_related_list_entry',
    data: {
        list_id: projectRelatedLists,
        related_list: 'x_2212197_mygraph_detail_field.project',
        position: 0,
    },
})

List({
    table: 'x_2212197_mygraph_detail_field',
    view: default_view,
    columns: ['table_ref', 'field', 'label', 'node_type', 'entry_type', 'link_type', 'order'],
})

List({
    table: 'x_2212197_mygraph_project',
    view: default_view,
    columns: ['name', 'description', 'sys_updated_on', 'sys_updated_by'],
})
