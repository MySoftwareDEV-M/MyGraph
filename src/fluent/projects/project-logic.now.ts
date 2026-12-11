import { BusinessRule, ScriptInclude } from '@servicenow/sdk/core'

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
