import { BusinessRule, ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['mygraph-types-script-include'],
    name: 'MyGraphTypes',
    apiName: 'x_2212197_mygraph.MyGraphTypes',
    description:
        'Element types of MyGraph: default type lookup and assignment, single default per type table, type list for the UI.',
    script: Now.include('./MyGraphTypes.server.js'),
    clientCallable: false,
    mobileCallable: false,
    sandboxCallable: false,
    active: true,
})

/* --- default type for new elements and type/table consistency (also for imports and scripts) --- */

BusinessRule({
    $id: Now.ID['mygraph-br-default-type-node'],
    name: 'MyGraph: type fits table',
    table: 'x_2212197_mygraph_node',
    when: 'before',
    action: ['insert', 'update'],
    order: 50,
    description:
        'Applies to Node and all tables extending it. On insert sets the default Node Type of the table when the type is empty or not usable for the table; on update rejects a type bound to another table.',
    script: Now.include('./validate-type.server.js'),
})

BusinessRule({
    $id: Now.ID['mygraph-br-default-type-entry'],
    name: 'MyGraph: type fits table',
    table: 'x_2212197_mygraph_node_entry',
    when: 'before',
    action: ['insert', 'update'],
    order: 50,
    description:
        'Applies to Node Entry and all tables extending it. On insert sets the default Node Entry Type of the table when the type is empty or not usable for the table; on update rejects a type bound to another table.',
    script: Now.include('./validate-type.server.js'),
})

BusinessRule({
    $id: Now.ID['mygraph-br-default-type-link'],
    name: 'MyGraph: default type',
    table: 'x_2212197_mygraph_link',
    when: 'before',
    action: ['insert'],
    order: 50,
    description: 'Sets the default Link Type when a link is created without a type.',
    script: Now.include('./apply-default-type.server.js'),
})

/* --- at most one default per type table (and per bound table) --- */

BusinessRule({
    $id: Now.ID['mygraph-br-single-default-node-type'],
    name: 'MyGraph: single default type',
    table: 'x_2212197_mygraph_node_type',
    when: 'after',
    action: ['insert', 'update'],
    description: 'Clears the Default flag on all other Node Types when one is marked as default.',
    script: Now.include('./single-default-type.server.js'),
})

BusinessRule({
    $id: Now.ID['mygraph-br-single-default-entry-type'],
    name: 'MyGraph: single default type',
    table: 'x_2212197_mygraph_entry_type',
    when: 'after',
    action: ['insert', 'update'],
    description: 'Clears the Default flag on all other Node Entry Types when one is marked as default.',
    script: Now.include('./single-default-type.server.js'),
})

BusinessRule({
    $id: Now.ID['mygraph-br-single-default-link-type'],
    name: 'MyGraph: single default type',
    table: 'x_2212197_mygraph_link_type',
    when: 'after',
    action: ['insert', 'update'],
    description: 'Clears the Default flag on all other Link Types when one is marked as default.',
    script: Now.include('./single-default-type.server.js'),
})
