import { BusinessRule } from '@servicenow/sdk/core'

BusinessRule({
    $id: Now.ID['79892630d629414aaad522002d98f762'],
    name: 'MyGraph Link Integrity',
    table: 'x_2212197_mygraph_link',
    when: 'before',
    action: ['update', 'insert'],
    description:
        'Validates MyGraph links: prevents self links, restricts endpoints to Nodes and Node Entries, prevents duplicate pairings in both directions and generates the link name.',
    script: Now.include('./sys_script_79892630d629414aaad522002d98f762.server.js'),
})
