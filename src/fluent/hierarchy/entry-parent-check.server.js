/**
 * Before insert/update on Node Entry: the parent must be another entry of the
 * same node and must not be the entry itself or one of its descendants. When an
 * entry moves to another node, a parent of the old node is cleared.
 */
(function executeRule(current, previous) {
    var parentId = current.getValue('parent');
    if (!parentId) {
        return;
    }
    var parent = new GlideRecord('x_2212197_mygraph_node_entry');
    if (!parent.get(parentId)) {
        current.setValue('parent', '');
        return;
    }
    if (parent.getValue('node') !== current.getValue('node')) {
        if (current.operation() === 'update' && current.node.changes() && !current.parent.changes()) {
            current.setValue('parent', '');
            return;
        }
        gs.addErrorMessage('The parent must be an entry of the same node.');
        current.setAbortAction(true);
        return;
    }
    /* walk up from the parent; reaching this entry means a cycle */
    var selfId = current.getUniqueValue();
    var seen = {};
    var walker = parentId;
    for (var depth = 0; walker && depth < 100; depth++) {
        if (walker === selfId || seen[walker]) {
            gs.addErrorMessage('The parent cannot be the entry itself or one of its child entries.');
            current.setAbortAction(true);
            return;
        }
        seen[walker] = true;
        var step = new GlideRecord('x_2212197_mygraph_node_entry');
        walker = step.get(walker) ? step.getValue('parent') : '';
    }
})(current, previous);
