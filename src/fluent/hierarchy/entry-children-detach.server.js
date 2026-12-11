/**
 * After update on Node Entry, when the entry moved to another node: its child
 * entries stay in the old node and become top-level entries there.
 */
(function executeRule(current, previous) {
    var children = new GlideRecord('x_2212197_mygraph_node_entry');
    children.addQuery('parent', current.getUniqueValue());
    children.addQuery('node', '!=', current.getValue('node'));
    children.query();
    while (children.next()) {
        children.setValue('parent', '');
        children.update();
    }
})(current, previous);
