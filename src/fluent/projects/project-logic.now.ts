import { BusinessRule, ClientScript, ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['mygraph-projects-script-include'],
    name: 'MyGraphProjects',
    apiName: 'x_2212197_mygraph.MyGraphProjects',
    description:
        'Projects of MyGraph: list, load, create and save view configuration, node positions and collapsed entries; Details and actions fields.',
    script: Now.include('./MyGraphProjects.server.js'),
    clientCallable: false,
    mobileCallable: false,
    sandboxCallable: false,
    active: true,
})

BusinessRule({
    $id: Now.ID['mygraph-br-detail-field-check'],
    name: 'MyGraph: detail field check',
    table: 'x_2212197_mygraph_detail_field',
    when: 'before',
    action: ['insert', 'update'],
    description:
        'The table must be Node, Node Entry or Link (or extend one of them); type references that do not fit the table are cleared.',
    script: Now.include('./detail-field-check.server.js'),
})

ClientScript({
    $id: Now.ID['mygraph-cs-detail-field-table'],
    name: 'MyGraph: detail field table name',
    table: 'x_2212197_mygraph_detail_field',
    type: 'onChange',
    field: 'table_ref',
    uiType: 'all',
    active: true,
    description: 'Copies the selected table name into "Table name" so the Field choices follow the table.',
    script: Now.include('./detail-field-table.client.js'),
})

ClientScript({
    $id: Now.ID['mygraph-cs-detail-field-load'],
    name: 'MyGraph: detail field form',
    table: 'x_2212197_mygraph_detail_field',
    type: 'onLoad',
    uiType: 'all',
    active: true,
    description: 'Element table is mandatory; Table only mirrors its name and is read-only.',
    script: Now.include('./detail-field-load.client.js'),
})
