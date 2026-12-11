/**
 * Integrity rules for MyGraph links (before insert/update):
 *  1. both endpoints must be set
 *  2. no self links (a == b)
 *  3. endpoints must be Nodes or Node Entries, never Links
 *  4. no duplicate pairing, checked in both directions (links are undirected)
 *  5. name is generated as "<name of a> — <name of b>"
 */
(function validateLink(current, previous) {
    var ALLOWED_ENDPOINT_CLASSES = ['x_2212197_mygraph_node', 'x_2212197_mygraph_node_entry'];

    var CLASS_LABELS = {
        x_2212197_mygraph_node: 'Node',
        x_2212197_mygraph_node_entry: 'Node Entry',
        x_2212197_mygraph_link: 'Link',
        x_2212197_mygraph_element: 'Graph Element'
    };

    function describeClass(className) {
        return CLASS_LABELS[className] || className;
    }

    function abort(message) {
        gs.addErrorMessage(message);
        current.setAbortAction(true);
    }

    /**
     * The graph element hierarchy has no sys_class_name column, so the concrete
     * class of an endpoint cannot be read off the base table. It is determined
     * by probing the child tables by sys_id (indexed, at most three gets).
     */
    function loadEndpoint(sysId) {
        var probes = ['x_2212197_mygraph_node', 'x_2212197_mygraph_node_entry', 'x_2212197_mygraph_link'];
        for (var i = 0; i < probes.length; i++) {
            var child = new GlideRecord(probes[i]);
            if (child.get(sysId)) {
                return { className: probes[i], name: child.getValue('name') || '' };
            }
        }
        var element = new GlideRecord('x_2212197_mygraph_element');
        if (!element.get(sysId)) {
            return null;
        }
        return { className: 'x_2212197_mygraph_element', name: element.getValue('name') || '' };
    }

    function linkExists(a, b, selfId) {
        var link = new GlideRecord('x_2212197_mygraph_link');
        link.addQuery('a', a);
        link.addQuery('b', b);
        if (selfId) {
            link.addQuery('sys_id', '!=', selfId);
        }
        link.setLimit(1);
        link.query();
        return link.hasNext();
    }

    var a = current.getValue('a') || '';
    var b = current.getValue('b') || '';

    if (!a || !b) {
        abort('A link requires both endpoints: Endpoint A and Endpoint B must be set.');
        return;
    }

    if (a === b) {
        abort('A link cannot connect an element to itself. Endpoint A and Endpoint B must be different elements.');
        return;
    }

    var infoA = loadEndpoint(a);
    var infoB = loadEndpoint(b);

    if (!infoA || !infoB) {
        abort('A link endpoint refers to a graph element that does not exist.');
        return;
    }

    if (ALLOWED_ENDPOINT_CLASSES.indexOf(infoA.className) === -1) {
        abort('Endpoint A must be a Node or a Node Entry, but it is a ' + describeClass(infoA.className) + '.');
        return;
    }

    if (ALLOWED_ENDPOINT_CLASSES.indexOf(infoB.className) === -1) {
        abort('Endpoint B must be a Node or a Node Entry, but it is a ' + describeClass(infoB.className) + '.');
        return;
    }

    var selfId = current.getUniqueValue() || '';
    if (linkExists(a, b, selfId) || linkExists(b, a, selfId)) {
        abort(
            'These two elements are already linked. Links are undirected, so only one link per pair is allowed: "' +
                infoA.name +
                '" / "' +
                infoB.name +
                '".'
        );
        return;
    }

    current.setValue('name', infoA.name + ' — ' + infoB.name);
})(current, previous);
