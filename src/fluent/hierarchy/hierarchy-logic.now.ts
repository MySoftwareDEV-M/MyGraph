import { BusinessRule } from '@servicenow/sdk/core'

/* Parent/child relations between Node Entries of the same node. */

BusinessRule({
    $id: Now.ID['mygraph-br-entry-parent-check'],
    name: 'MyGraph: entry parent check',
    table: 'x_2212197_mygraph_node_entry',
    when: 'before',
    action: ['insert', 'update'],
    order: 60,
    description: 'The parent of a Node Entry must belong to the same node and must not create a cycle.',
    script: Now.include('./entry-parent-check.server.js'),
})

BusinessRule({
    $id: Now.ID['mygraph-br-entry-children-detach'],
    name: 'MyGraph: detach children on node change',
    table: 'x_2212197_mygraph_node_entry',
    when: 'after',
    action: ['update'],
    condition: "current.node.changes()",
    description: 'When a Node Entry moves to another node, its child entries become top-level entries of the old node.',
    script: Now.include('./entry-children-detach.server.js'),
})
