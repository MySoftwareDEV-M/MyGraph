/**
 * MyGraphService — the complete server side data and mutation logic of MyGraph.
 *
 * All Scripted REST resources of /api/x_2212197_mygraph/graph are thin wrappers
 * around the methods of this class. Nothing in here reads the whole graph:
 * every view works with targeted queries over the current window and builds
 * in-memory maps instead of querying per node (no N+1).
 *
 * Tables (never changed here):
 *   x_2212197_mygraph_element     name                       (base, extensible)
 *   x_2212197_mygraph_layer       name, order, description
 *   x_2212197_mygraph_node        layer, pos_x, pos_y, type  (extends element)
 *   x_2212197_mygraph_node_entry  node, order, type          (extends element)
 *   x_2212197_mygraph_link        a, b, type                 (extends element; a = start, b = end)
 *   x_2212197_mygraph_*_type      styling per type, see MyGraphTypes
 *   x_2212197_mygraph_tag         name, color, description
 *   x_2212197_mygraph_element_tag element, tag
 */
var MyGraphService = Class.create();

MyGraphService.prototype = {
    TABLE_ELEMENT: 'x_2212197_mygraph_element',
    TABLE_LAYER: 'x_2212197_mygraph_layer',
    TABLE_NODE: 'x_2212197_mygraph_node',
    TABLE_ENTRY: 'x_2212197_mygraph_node_entry',
    TABLE_LINK: 'x_2212197_mygraph_link',
    TABLE_TAG: 'x_2212197_mygraph_tag',
    TABLE_ELEMENT_TAG: 'x_2212197_mygraph_element_tag',
    TABLE_NODE_TYPE: 'x_2212197_mygraph_node_type',
    TABLE_ENTRY_TYPE: 'x_2212197_mygraph_entry_type',
    TABLE_LINK_TYPE: 'x_2212197_mygraph_link_type',

    /** Maximum number of adjacent layers the global view may show at once. */
    MAX_SPAN: 3,
    /** Default window size of the global view. */
    DEFAULT_SPAN: 3,
    /** Maximum number of sys_ids per IN list. */
    CHUNK_SIZE: 200,

    initialize: function () {},

    /* ================================================================== */
    /* Request / response helpers (used by the REST resource wrappers)     */
    /* ================================================================== */

    /**
     * Reads and parses the JSON request body. Returns an empty object when the
     * body is missing or not parseable.
     */
    readBody: function (request) {
        if (!request || !request.body) {
            return {};
        }
        try {
            var data = request.body.data;
            if (data !== null && data !== undefined && data !== '') {
                return data;
            }
        } catch (e) {
            /* no parsed body available, fall back to the raw string */
        }
        try {
            var raw = request.body.dataString;
            if (raw) {
                return JSON.parse(raw);
            }
        } catch (e2) {
            this._fail(400, 'The request body is not valid JSON.');
        }
        return {};
    },

    /** Reads a path parameter, e.g. {layerSysId}. */
    pathParam: function (request, name) {
        if (!request || !request.pathParams) {
            return '';
        }
        return this._str(request.pathParams[name]);
    },

    /** Reads a query parameter and tolerates the array form. */
    queryParam: function (request, name) {
        if (!request || !request.queryParams) {
            return '';
        }
        var value = request.queryParams[name];
        if (value === null || value === undefined) {
            return '';
        }
        if (typeof value === 'object' && typeof value.length === 'number') {
            return value.length ? this._str(value[0]) : '';
        }
        return this._str(value);
    },

    /** Writes the uniform error format { error: '...' } with a matching status. */
    writeError: function (response, error) {
        var info = this.toErrorResponse(error);
        response.setStatus(info.status);
        response.setBody({ error: info.error });
    },

    /** Maps a thrown error onto an HTTP status and a readable message. */
    toErrorResponse: function (error) {
        if (error && error.myGraphStatus) {
            return { status: error.myGraphStatus, error: this._str(error.message) || 'Request failed.' };
        }
        var message = '';
        try {
            message = this._str(error && error.message ? error.message : error);
        } catch (e) {
            message = '';
        }
        gs.error('[MyGraphService] unexpected error: ' + message);
        return { status: 500, error: 'Unexpected server error. ' + message };
    },

    /* ================================================================== */
    /* Filters                                                             */
    /* ================================================================== */

    FILTER_KEYS: ['layers', 'node_types', 'entry_types', 'link_types', 'node_tags', 'entry_tags', 'link_tags'],

    emptyFilter: function () {
        var filter = {};
        for (var i = 0; i < this.FILTER_KEYS.length; i++) {
            filter[this.FILTER_KEYS[i]] = [];
        }
        return filter;
    },

    /**
     * Reads the predefined filters from the query parameters: comma separated
     * sys_ids per key. Anything that is not a sys_id is dropped, so the values
     * can be put into encoded queries safely. Empty list = no restriction.
     */
    readFilter: function (request) {
        var filter = this.emptyFilter();
        for (var i = 0; i < this.FILTER_KEYS.length; i++) {
            var key = this.FILTER_KEYS[i];
            var parts = this.queryParam(request, key).split(',');
            for (var p = 0; p < parts.length; p++) {
                var id = this._trim(parts[p]);
                if (/^[0-9a-f]{32}$/.test(id)) {
                    filter[key].push(id);
                }
            }
        }
        return filter;
    },

    _filterActive: function (filter) {
        for (var i = 0; i < this.FILTER_KEYS.length; i++) {
            if (filter[this.FILTER_KEYS[i]].length) {
                return true;
            }
        }
        return false;
    },

    /**
     * Encoded query restricting an element table by type (typeIN) and tag (an
     * element_tag record with one of the tags must exist). '' = no restriction.
     */
    _elementCondition: function (types, tags) {
        var parts = [];
        if (types && types.length) {
            parts.push('typeIN' + types.join(','));
        }
        if (tags && tags.length) {
            parts.push('RLQUERY' + this.TABLE_ELEMENT_TAG + '.element,>=1^tagIN' + tags.join(',') + '^ENDRLQUERY');
        }
        return parts.join('^');
    },

    _visibleLayers: function (allLayers, filter) {
        if (!filter.layers.length) {
            return allLayers;
        }
        var wanted = {};
        for (var i = 0; i < filter.layers.length; i++) {
            wanted[filter.layers[i]] = true;
        }
        var result = [];
        for (var l = 0; l < allLayers.length; l++) {
            if (wanted[allLayers[l].sys_id]) {
                result.push(allLayers[l]);
            }
        }
        return result;
    },

    /**
     * Which link targets outside the current view are visible under the filter:
     * a node in a visible layer that passes the node filter, or an entry that
     * passes the entry filter and whose node is visible. Returns null when no
     * filter is active (everything visible, no extra queries).
     */
    _visibleTargets: function (ids, filter, visibleLayers) {
        if (!this._filterActive(filter)) {
            return null;
        }
        var visible = {};
        if (!ids || !ids.length) {
            return visible;
        }
        var self = this;
        var layerVisible = {};
        for (var l = 0; l < visibleLayers.length; l++) {
            layerVisible[visibleLayers[l].sys_id] = true;
        }
        var nodeCondition = this._elementCondition(filter.node_types, filter.node_tags);

        this._eachInChunks(this.TABLE_NODE, 'sys_id', ids, function (gr) {
            if (layerVisible[self._str(gr.getValue('layer'))]) {
                visible[gr.getUniqueValue()] = true;
            }
        }, nodeCondition);

        var ownerOf = {};
        var owners = {};
        this._eachInChunks(this.TABLE_ENTRY, 'sys_id', ids, function (gr) {
            var owner = self._str(gr.getValue('node'));
            ownerOf[gr.getUniqueValue()] = owner;
            owners[owner] = true;
        }, this._elementCondition(filter.entry_types, filter.entry_tags));

        var ownerVisible = {};
        this._eachInChunks(this.TABLE_NODE, 'sys_id', this._keys(owners), function (gr) {
            if (layerVisible[self._str(gr.getValue('layer'))]) {
                ownerVisible[gr.getUniqueValue()] = true;
            }
        }, nodeCondition);

        for (var entryId in ownerOf) {
            if (this._has(ownerOf, entryId) && ownerVisible[ownerOf[entryId]]) {
                visible[entryId] = true;
            }
        }
        return visible;
    },

    /* ================================================================== */
    /* 1. GET /layers                                                      */
    /* ================================================================== */

    getLayers: function () {
        return { layers: this._loadLayers() };
    },

    /* ================================================================== */
    /* 2. GET /global?layer={sys_id}&span={1..3}                           */
    /* ================================================================== */

    /**
     * Global view: a window over at most MAX_SPAN adjacent layers. The given
     * layer is the first layer of the window, followed by the next layers by
     * order. Nodes are collapsed (no entries, no entry counter), links of node
     * entries are rolled up onto their parent nodes.
     *
     * The optional filter (see readFilter) hides layers and restricts nodes,
     * entries and links by type and tag; a link is only shown when both of its
     * endpoints are visible.
     */
    getGlobalView: function (layerSysId, span, filter) {
        var self = this;
        filter = filter || this.emptyFilter();
        var allLayers = this._loadLayers();
        var layerNames = this._layerNameMap(allLayers);
        var visibleLayers = this._visibleLayers(allLayers, filter);
        var windowSize = this._clampSpan(span);

        var startIndex = 0;
        var requestedLayer = this._str(layerSysId);
        if (requestedLayer) {
            startIndex = -1;
            var requestedOrder = null;
            for (var i = 0; i < allLayers.length; i++) {
                if (allLayers[i].sys_id === requestedLayer) {
                    requestedOrder = allLayers[i].order;
                    break;
                }
            }
            if (requestedOrder === null) {
                this._fail(404, 'Layer "' + requestedLayer + '" does not exist.');
            }
            /* a hidden start layer falls back to the next visible layer */
            for (var v = 0; v < visibleLayers.length; v++) {
                if (visibleLayers[v].sys_id === requestedLayer) {
                    startIndex = v;
                    break;
                }
                if (startIndex === -1 && visibleLayers[v].order >= requestedOrder) {
                    startIndex = v;
                }
            }
            if (startIndex === -1) {
                startIndex = Math.max(0, visibleLayers.length - windowSize);
            }
        }

        var windowLayers = visibleLayers.slice(startIndex, startIndex + windowSize);
        if (!windowLayers.length) {
            return { layers: [], nodes: [], edges: [], stubs: [] };
        }

        var windowLayerIds = [];
        for (var l = 0; l < windowLayers.length; l++) {
            windowLayerIds.push(windowLayers[l].sys_id);
        }

        /* --- nodes of the window (collapsed) --- */
        var nodes = [];
        var nodeIds = [];
        var isNode = {};
        var nodeCondition = this._elementCondition(filter.node_types, filter.node_tags);
        this._eachInChunks(this.TABLE_NODE, 'layer', windowLayerIds, function (gr) {
            var sysId = gr.getUniqueValue();
            isNode[sysId] = true;
            nodeIds.push(sysId);
            nodes.push({
                sys_id: sysId,
                name: self._str(gr.getValue('name')),
                layer: self._str(gr.getValue('layer')),
                pos_x: self._float(gr.getValue('pos_x')),
                pos_y: self._float(gr.getValue('pos_y')),
                type: self._str(gr.getValue('type')),
            });
        }, nodeCondition);

        if (!nodeIds.length) {
            return { layers: windowLayers, nodes: [], edges: [], stubs: [] };
        }

        /* --- links touching the window: one query, independent of the entry count --- */
        var windowLinks = [];
        var entryEndpoints = {};
        this._forEachLinkInLayers(windowLayerIds, function (link) {
            windowLinks.push(link);
            if (!isNode[link.a]) entryEndpoints[link.a] = true;
            if (!isNode[link.b]) entryEndpoints[link.b] = true;
        }, this._elementCondition(filter.link_types, filter.link_tags));

        /* --- owners of the entry endpoints only, to roll links up to their node --- */
        var entryOwner = {};
        this._eachInChunks(this.TABLE_ENTRY, 'sys_id', this._keys(entryEndpoints), function (gr) {
            var sysId = gr.getUniqueValue();
            var owner = self._str(gr.getValue('node'));
            if (isNode[owner]) {
                entryOwner[sysId] = owner;
            }
        }, this._elementCondition(filter.entry_types, filter.entry_tags));

        var edges = [];
        var edgeByPair = {};
        var pendingStubs = [];
        var outsideIds = {};

        /* roll a link up to an edge between two window nodes, or to a stub */
        var classify = function (link) {
            var ownerA = isNode[link.a] ? link.a : entryOwner[link.a] || '';
            var ownerB = isNode[link.b] ? link.b : entryOwner[link.b] || '';

            if (ownerA && ownerB) {
                /* links that roll up onto one and the same node are not drawable */
                if (ownerA === ownerB) {
                    return;
                }
                var first = ownerA < ownerB ? ownerA : ownerB;
                var second = ownerA < ownerB ? ownerB : ownerA;
                var key = first + '|' + second;
                if (!edgeByPair[key]) {
                    edgeByPair[key] = { a_node: first, b_node: second, count: 0, link_ids: [], type: link.type };
                    edges.push(edgeByPair[key]);
                } else if (edgeByPair[key].type !== link.type) {
                    /* links of different types rolled up: the edge is drawn neutral */
                    edgeByPair[key].type = '';
                }
                edgeByPair[key].count++;
                edgeByPair[key].link_ids.push(link.sys_id);
                return;
            }

            if (ownerA || ownerB) {
                var insideNode = ownerA || ownerB;
                var outsideId = ownerA ? link.b : link.a;
                pendingStubs.push({ node: insideNode, link_id: link.sys_id, target_element: outsideId });
                outsideIds[outsideId] = true;
            }
        };
        for (var w = 0; w < windowLinks.length; w++) {
            classify(windowLinks[w]);
        }

        var visibleTargets = this._visibleTargets(this._keys(outsideIds), filter, visibleLayers);
        var targets = this._resolveTargets(this._keys(outsideIds), layerNames);
        var stubs = [];
        for (var s = 0; s < pendingStubs.length; s++) {
            var pending = pendingStubs[s];
            if (visibleTargets && !visibleTargets[pending.target_element]) {
                continue;
            }
            var target = targets[pending.target_element] || {};
            stubs.push({
                node: pending.node,
                link_id: pending.link_id,
                target_element: pending.target_element,
                target_name: this._str(target.name),
                target_layer: this._str(target.layer),
                target_layer_name: this._str(target.layer_name),
            });
        }

        return { layers: windowLayers, nodes: nodes, edges: edges, stubs: stubs };
    },

    /* ================================================================== */
    /* 3. GET /layer/{layerSysId}                                          */
    /* ================================================================== */

    /** Layer view: exactly one layer with expanded nodes, restricted by the optional filter. */
    getLayerView: function (layerSysId, filter) {
        var self = this;
        filter = filter || this.emptyFilter();
        var layerId = this._str(layerSysId);
        if (!layerId) {
            this._fail(400, 'A layer sys_id is required.');
        }

        var layerGr = new GlideRecord(this.TABLE_LAYER);
        if (!layerGr.get(layerId)) {
            this._fail(404, 'Layer "' + layerId + '" does not exist.');
        }
        var layer = {
            sys_id: layerGr.getUniqueValue(),
            name: this._str(layerGr.getValue('name')),
            order: this._int(layerGr.getValue('order')),
        };

        /* --- nodes of the layer --- */
        var nodes = [];
        var nodeById = {};
        var nodeIds = [];
        var elementClass = {};
        var nodeGr = new GlideRecord(this.TABLE_NODE);
        nodeGr.addQuery('layer', layerId);
        var nodeCondition = this._elementCondition(filter.node_types, filter.node_tags);
        if (nodeCondition) {
            nodeGr.addEncodedQuery(nodeCondition);
        }
        nodeGr.query();
        while (nodeGr.next()) {
            var nodeId = nodeGr.getUniqueValue();
            var node = {
                sys_id: nodeId,
                name: this._str(nodeGr.getValue('name')),
                pos_x: this._float(nodeGr.getValue('pos_x')),
                pos_y: this._float(nodeGr.getValue('pos_y')),
                type: this._str(nodeGr.getValue('type')),
                entries: [],
            };
            nodes.push(node);
            nodeById[nodeId] = node;
            nodeIds.push(nodeId);
            elementClass[nodeId] = this.TABLE_NODE;
        }
        nodes.sort(this._byName);

        if (!nodeIds.length) {
            return { layer: layer, nodes: [], links: [], stubs: [] };
        }

        /* --- entries of those nodes --- */
        this._eachInChunks(this.TABLE_ENTRY, 'node', nodeIds, function (gr) {
            var entryId = gr.getUniqueValue();
            var parentId = self._str(gr.getValue('node'));
            var parent = nodeById[parentId];
            if (!parent) {
                return;
            }
            parent.entries.push({
                sys_id: entryId,
                name: self._str(gr.getValue('name')),
                order: self._int(gr.getValue('order')),
                type: self._str(gr.getValue('type')),
                parent: self._str(gr.getValue('parent')),
            });
            elementClass[entryId] = self.TABLE_ENTRY;
        }, this._elementCondition(filter.entry_types, filter.entry_tags));
        for (var n = 0; n < nodes.length; n++) {
            nodes[n].entries = this._treeOrder(nodes[n].entries);
        }

        /* --- links touching this layer: one query instead of IN chunks over all entries --- */
        var links = [];
        var pendingStubs = [];
        var outsideIds = {};

        this._forEachLinkInLayers([layerId], function (link) {
            var aInside = !!elementClass[link.a];
            var bInside = !!elementClass[link.b];

            if (aInside && bInside) {
                links.push({
                    sys_id: link.sys_id,
                    name: link.name,
                    a: link.a,
                    b: link.b,
                    a_class: elementClass[link.a],
                    b_class: elementClass[link.b],
                    type: link.type,
                });
                return;
            }

            if (aInside || bInside) {
                var insideId = aInside ? link.a : link.b;
                var outsideId = aInside ? link.b : link.a;
                pendingStubs.push({ element: insideId, link_id: link.sys_id, target_element: outsideId });
                outsideIds[outsideId] = true;
            }
        }, this._elementCondition(filter.link_types, filter.link_tags));

        var allLayers = this._loadLayers();
        var layerNames = this._layerNameMap(allLayers);
        var visibleTargets = this._visibleTargets(
            this._keys(outsideIds),
            filter,
            this._visibleLayers(allLayers, filter)
        );
        var targets = this._resolveTargets(this._keys(outsideIds), layerNames);
        var stubs = [];
        for (var s = 0; s < pendingStubs.length; s++) {
            var pending = pendingStubs[s];
            if (visibleTargets && !visibleTargets[pending.target_element]) {
                continue;
            }
            var target = targets[pending.target_element] || {};
            stubs.push({
                element: pending.element,
                link_id: pending.link_id,
                target_element: pending.target_element,
                target_name: this._str(target.name),
                target_class: this._str(target.sys_class_name),
                target_layer: this._str(target.layer),
                target_layer_name: this._str(target.layer_name),
            });
        }

        return { layer: layer, nodes: nodes, links: links, stubs: stubs };
    },

    /* ================================================================== */
    /* 4. GET /element/{sysId}                                             */
    /* ================================================================== */

    /** Detail information for the detail panel of a selected element. */
    getElement: function (sysId) {
        var elementId = this._str(sysId);
        if (!elementId) {
            this._fail(400, 'An element sys_id is required.');
        }

        var element = new GlideRecord(this.TABLE_ELEMENT);
        if (!element.get(elementId)) {
            this._fail(404, 'Element "' + elementId + '" does not exist.');
        }

        var className = this._str(this._classesOf([elementId])[elementId]) || this.TABLE_ELEMENT;
        var types = {};
        types[this.TABLE_NODE] = 'node';
        types[this.TABLE_ENTRY] = 'node_entry';
        types[this.TABLE_LINK] = 'link';
        var type = types[className];
        if (!type) {
            this._fail(400, 'Element "' + elementId + '" is neither a Node, a Node Entry nor a Link.');
        }

        var result = {
            sys_id: elementId,
            sys_class_name: className,
            type: type,
            name: this._str(element.getValue('name')),
            fields: {},
            tags: this._loadTagsOfElement(elementId),
            audit: {
                sys_created_on: this._str(element.getValue('sys_created_on')),
                sys_created_by: this._str(element.getValue('sys_created_by')),
                sys_updated_on: this._str(element.getValue('sys_updated_on')),
                sys_updated_by: this._str(element.getValue('sys_updated_by')),
            },
        };

        if (type === 'node') {
            result.fields = this._nodeFields(elementId);
        } else if (type === 'node_entry') {
            result.fields = this._entryFields(elementId);
        } else {
            result.fields = this._linkFields(elementId);
        }

        return result;
    },

    /* ================================================================== */
    /* 5. POST /nodes/positions                                            */
    /* ================================================================== */

    /** Bulk update of node positions. */
    updateNodePositions: function (positions) {
        var self = this;
        if (!positions || typeof positions.length !== 'number' || !positions.length) {
            this._fail(400, 'The body must contain a non-empty "positions" array.');
        }

        var errors = [];
        var wanted = {};
        var ids = [];

        for (var i = 0; i < positions.length; i++) {
            var entry = positions[i];
            var sysId = entry ? this._str(entry.sys_id) : '';
            if (!sysId) {
                errors.push('A position entry without sys_id was skipped.');
                continue;
            }
            var posX = this._optionalFloat(entry.pos_x);
            var posY = this._optionalFloat(entry.pos_y);
            if (posX === null || posY === null) {
                errors.push('Node "' + sysId + '": pos_x and pos_y must both be numbers.');
                continue;
            }
            if (!wanted[sysId]) {
                ids.push(sysId);
            }
            wanted[sysId] = { pos_x: posX, pos_y: posY };
        }

        var updated = 0;
        var found = {};
        if (ids.length) {
            this._eachInChunks(this.TABLE_NODE, 'sys_id', ids, function (gr) {
                var sysId = gr.getUniqueValue();
                found[sysId] = true;
                gr.setValue('pos_x', wanted[sysId].pos_x);
                gr.setValue('pos_y', wanted[sysId].pos_y);
                if (gr.update()) {
                    updated++;
                } else {
                    errors.push('Node "' + sysId + '" could not be updated. ' + self._abortMessage(''));
                }
            });
        }

        for (var m = 0; m < ids.length; m++) {
            if (!found[ids[m]]) {
                errors.push('Node "' + ids[m] + '" does not exist.');
            }
        }

        return { updated: updated, errors: errors };
    },

    /* ================================================================== */
    /* 6. POST /links                                                      */
    /* ================================================================== */

    /**
     * Creates a link. All validation is done by the business rule
     * "MyGraph Link Integrity"; its abort is caught here and reported as 400.
     * Without a type the business rule "MyGraph: default type" sets the default.
     */
    createLink: function (a, b, type) {
        var endpointA = this._str(a);
        var endpointB = this._str(b);
        var typeId = this._str(type);
        if (!endpointA || !endpointB) {
            this._fail(400, 'Both endpoints "a" and "b" are required.');
        }
        if (typeId && !new MyGraphTypes().exists(this.TABLE_LINK_TYPE, typeId)) {
            this._fail(400, 'Link Type "' + typeId + '" does not exist.');
        }

        this._flushSessionMessages();

        var link = new GlideRecord(this.TABLE_LINK);
        link.initialize();
        link.setValue('a', endpointA);
        link.setValue('b', endpointB);
        if (typeId) {
            link.setValue('type', typeId);
        }
        var sysId = link.insert();
        if (!sysId) {
            this._fail(400, this._abortMessage('The link could not be created.'));
        }

        return { sys_id: sysId, name: this._linkName(link, sysId) };
    },

    /* ================================================================== */
    /* 7. DELETE /links/{sysId}                                            */
    /* ================================================================== */

    deleteLink: function (sysId) {
        var linkId = this._str(sysId);
        if (!linkId) {
            this._fail(400, 'A link sys_id is required.');
        }

        var link = new GlideRecord(this.TABLE_LINK);
        if (!link.get(linkId)) {
            this._fail(404, 'Link "' + linkId + '" does not exist.');
        }

        this._flushSessionMessages();
        if (!link.deleteRecord()) {
            this._fail(400, this._abortMessage('The link could not be deleted.'));
        }

        return { deleted: true };
    },

    /* ================================================================== */
    /* 8. PATCH /links/{sysId}                                             */
    /* ================================================================== */

    /** Reassigns one or both endpoints of an existing link. */
    updateLink: function (sysId, patch) {
        var linkId = this._str(sysId);
        if (!linkId) {
            this._fail(400, 'A link sys_id is required.');
        }
        var body = patch || {};

        var link = new GlideRecord(this.TABLE_LINK);
        if (!link.get(linkId)) {
            this._fail(404, 'Link "' + linkId + '" does not exist.');
        }

        var changed = false;
        if (this._has(body, 'a')) {
            var endpointA = this._str(body.a);
            if (!endpointA) {
                this._fail(400, 'Endpoint "a" must not be empty.');
            }
            link.setValue('a', endpointA);
            changed = true;
        }
        if (this._has(body, 'b')) {
            var endpointB = this._str(body.b);
            if (!endpointB) {
                this._fail(400, 'Endpoint "b" must not be empty.');
            }
            link.setValue('b', endpointB);
            changed = true;
        }
        if (!changed) {
            this._fail(400, 'Provide at least one of the endpoints "a" or "b".');
        }

        this._flushSessionMessages();
        if (!link.update()) {
            this._fail(400, this._abortMessage('The link could not be updated.'));
        }

        return { sys_id: linkId, name: this._linkName(link, linkId) };
    },

    /* ================================================================== */
    /* 9. POST /bulk/tags                                                  */
    /* ================================================================== */

    /** Adds or removes tag assignments for a set of elements. */
    bulkTags: function (elements, tags, mode) {
        var self = this;
        var operation = (this._str(mode) || 'add').toLowerCase();
        if (operation !== 'add' && operation !== 'remove') {
            this._fail(400, 'The field "mode" must be either "add" or "remove".');
        }

        var elementIds = this._uniqueIds(elements);
        var tagIds = this._uniqueIds(tags);
        if (!elementIds.length) {
            this._fail(400, 'The body must contain a non-empty "elements" array of sys_ids.');
        }
        if (!tagIds.length) {
            this._fail(400, 'The body must contain a non-empty "tags" array of sys_ids.');
        }

        var errors = [];

        if (operation === 'remove') {
            var removed = 0;
            this._eachAssignment(elementIds, tagIds, function (gr) {
                var assignmentId = gr.getUniqueValue();
                if (gr.deleteRecord()) {
                    removed++;
                } else {
                    errors.push('Tag assignment "' + assignmentId + '" could not be deleted.');
                }
            });
            return { removed: removed, errors: errors };
        }

        /* add: skip existing combinations and unknown references */
        var existing = {};
        this._eachAssignment(elementIds, tagIds, function (gr) {
            existing[self._str(gr.getValue('element')) + '|' + self._str(gr.getValue('tag'))] = true;
        });

        var knownElements = {};
        this._eachInChunks(this.TABLE_ELEMENT, 'sys_id', elementIds, function (gr) {
            knownElements[gr.getUniqueValue()] = true;
        });
        var knownTags = {};
        this._eachInChunks(this.TABLE_TAG, 'sys_id', tagIds, function (gr) {
            knownTags[gr.getUniqueValue()] = true;
        });

        var usableTags = [];
        for (var t = 0; t < tagIds.length; t++) {
            if (knownTags[tagIds[t]]) {
                usableTags.push(tagIds[t]);
            } else {
                errors.push('Tag "' + tagIds[t] + '" does not exist.');
            }
        }

        var added = 0;
        for (var e = 0; e < elementIds.length; e++) {
            var elementId = elementIds[e];
            if (!knownElements[elementId]) {
                errors.push('Element "' + elementId + '" does not exist.');
                continue;
            }
            for (var u = 0; u < usableTags.length; u++) {
                var tagId = usableTags[u];
                var key = elementId + '|' + tagId;
                if (existing[key]) {
                    continue;
                }
                var assignment = new GlideRecord(this.TABLE_ELEMENT_TAG);
                assignment.initialize();
                assignment.setValue('element', elementId);
                assignment.setValue('tag', tagId);
                if (assignment.insert()) {
                    existing[key] = true;
                    added++;
                } else {
                    errors.push('Tag "' + tagId + '" could not be assigned to element "' + elementId + '".');
                }
            }
        }

        return { added: added, errors: errors };
    },

    /* ================================================================== */
    /* 10. POST /bulk/layer                                                */
    /* ================================================================== */

    /** Moves the given nodes to another layer. */
    bulkLayer: function (nodes, layer) {
        var self = this;
        var nodeIds = this._uniqueIds(nodes);
        var layerId = this._str(layer);
        if (!nodeIds.length) {
            this._fail(400, 'The body must contain a non-empty "nodes" array of sys_ids.');
        }
        if (!layerId) {
            this._fail(400, 'The field "layer" is required.');
        }

        var layerGr = new GlideRecord(this.TABLE_LAYER);
        if (!layerGr.get(layerId)) {
            this._fail(404, 'Layer "' + layerId + '" does not exist.');
        }

        var errors = [];
        var updated = 0;
        var found = {};

        this._eachInChunks(this.TABLE_NODE, 'sys_id', nodeIds, function (gr) {
            var sysId = gr.getUniqueValue();
            found[sysId] = true;
            gr.setValue('layer', layerId);
            if (gr.update()) {
                updated++;
            } else {
                errors.push('Node "' + sysId + '" could not be moved. ' + self._abortMessage(''));
            }
        });

        for (var i = 0; i < nodeIds.length; i++) {
            if (!found[nodeIds[i]]) {
                errors.push('Node "' + nodeIds[i] + '" does not exist.');
            }
        }

        return { updated: updated, errors: errors };
    },

    /* ================================================================== */
    /* 11. GET /tags                                                       */
    /* ================================================================== */

    getTags: function () {
        var tags = [];
        var gr = new GlideRecord(this.TABLE_TAG);
        gr.orderBy('name');
        gr.query();
        while (gr.next()) {
            tags.push({
                sys_id: gr.getUniqueValue(),
                name: this._str(gr.getValue('name')),
                color: this._str(gr.getValue('color')),
            });
        }
        return { tags: tags };
    },

    /* ================================================================== */
    /* 12. POST /tags                                                      */
    /* ================================================================== */

    /** Creates a tag unless a tag with the same name already exists. */
    createTag: function (name, color) {
        var tagName = this._trim(this._str(name));
        var tagColor = this._trim(this._str(color));
        if (!tagName) {
            this._fail(400, 'The field "name" is required.');
        }

        var existing = new GlideRecord(this.TABLE_TAG);
        existing.addQuery('name', tagName);
        existing.setLimit(1);
        existing.query();
        if (existing.next()) {
            return {
                sys_id: existing.getUniqueValue(),
                name: this._str(existing.getValue('name')),
                color: this._str(existing.getValue('color')),
            };
        }

        this._flushSessionMessages();
        var tag = new GlideRecord(this.TABLE_TAG);
        tag.initialize();
        tag.setValue('name', tagName);
        if (tagColor) {
            tag.setValue('color', tagColor);
        }
        var sysId = tag.insert();
        if (!sysId) {
            this._fail(400, this._abortMessage('The tag could not be created.'));
        }

        return { sys_id: sysId, name: tagName, color: tagColor };
    },

    /* ================================================================== */
    /* Internal helpers                                                    */
    /* ================================================================== */

    /** Loads all layers sorted by order, then name. Layers are few by design. */
    _loadLayers: function () {
        var layers = [];
        var gr = new GlideRecord(this.TABLE_LAYER);
        gr.orderBy('order');
        gr.orderBy('name');
        gr.query();
        while (gr.next()) {
            layers.push({
                sys_id: gr.getUniqueValue(),
                name: this._str(gr.getValue('name')),
                order: this._int(gr.getValue('order')),
            });
        }
        return layers;
    },

    _layerNameMap: function (layers) {
        var map = {};
        for (var i = 0; i < layers.length; i++) {
            map[layers[i].sys_id] = layers[i].name;
        }
        return map;
    },

    _clampSpan: function (span) {
        var value = parseInt(this._str(span), 10);
        if (isNaN(value) || value < 1) {
            return this.DEFAULT_SPAN;
        }
        return value > this.MAX_SPAN ? this.MAX_SPAN : value;
    },

    /**
     * Runs a query per IN chunk and calls back for every record. An optional
     * encoded query (e.g. a filter condition) is added to every chunk.
     */
    _eachInChunks: function (table, field, values, callback, extraQuery) {
        var chunks = this._chunk(values, this.CHUNK_SIZE);
        for (var c = 0; c < chunks.length; c++) {
            var gr = new GlideRecord(table);
            gr.addQuery(field, 'IN', chunks[c].join(','));
            if (extraQuery) {
                gr.addEncodedQuery(extraQuery);
            }
            gr.query();
            while (gr.next()) {
                callback(gr);
            }
        }
    },

    /**
     * Calls back once for every link with at least one endpoint in the given
     * layers: a node of the layer, or a node entry whose node is in the layer.
     * Resolved by the database through the endpoint references, so the cost
     * depends on the number of links, not on the number of node entries.
     */
    _forEachLinkInLayers: function (layerIds, callback, extraQuery) {
        if (!layerIds || !layerIds.length) {
            return;
        }
        var list = layerIds.join(',');
        var asNode = '.ref_' + this.TABLE_NODE + '.layerIN' + list;
        var asEntry = '.ref_' + this.TABLE_ENTRY + '.node.layerIN' + list;
        var gr = new GlideRecord(this.TABLE_LINK);
        gr.addEncodedQuery('a' + asNode + '^ORb' + asNode + '^ORa' + asEntry + '^ORb' + asEntry);
        if (extraQuery) {
            gr.addEncodedQuery(extraQuery);
        }
        gr.query();
        while (gr.next()) {
            callback({
                sys_id: gr.getUniqueValue(),
                name: this._str(gr.getValue('name')),
                a: this._str(gr.getValue('a')),
                b: this._str(gr.getValue('b')),
                type: this._str(gr.getValue('type')),
            });
        }
    },

    /**
     * Resolves endpoints that lie outside the current window to
     * { name, sys_class_name, layer, layer_name } using batched queries only.
     */
    _resolveTargets: function (ids, layerNames) {
        var self = this;
        var result = {};
        if (!ids || !ids.length) {
            return result;
        }

        /* nodes among the targets */
        this._eachInChunks(this.TABLE_NODE, 'sys_id', ids, function (gr) {
            var layerId = self._str(gr.getValue('layer'));
            result[gr.getUniqueValue()] = {
                name: self._str(gr.getValue('name')),
                sys_class_name: self.TABLE_NODE,
                layer: layerId,
                layer_name: self._str(layerNames[layerId]),
            };
        });

        /* node entries among the targets, their layer comes from the parent node */
        var parentIds = [];
        var entriesByParent = {};
        this._eachInChunks(this.TABLE_ENTRY, 'sys_id', ids, function (gr) {
            var entryId = gr.getUniqueValue();
            var parentId = self._str(gr.getValue('node'));
            result[entryId] = {
                name: self._str(gr.getValue('name')),
                sys_class_name: self.TABLE_ENTRY,
                layer: '',
                layer_name: '',
                node: parentId,
            };
            if (parentId) {
                if (!entriesByParent[parentId]) {
                    entriesByParent[parentId] = [];
                    parentIds.push(parentId);
                }
                entriesByParent[parentId].push(entryId);
            }
        });

        if (parentIds.length) {
            this._eachInChunks(this.TABLE_NODE, 'sys_id', parentIds, function (gr) {
                var parentId = gr.getUniqueValue();
                var layerId = self._str(gr.getValue('layer'));
                var layerName = self._str(layerNames[layerId]);
                var entryIds = entriesByParent[parentId] || [];
                for (var i = 0; i < entryIds.length; i++) {
                    result[entryIds[i]].layer = layerId;
                    result[entryIds[i]].layer_name = layerName;
                }
            });
        }

        /* anything else (defensive): read name and class from the base table */
        var unresolved = [];
        for (var i = 0; i < ids.length; i++) {
            if (!result[ids[i]]) {
                unresolved.push(ids[i]);
            }
        }
        if (unresolved.length) {
            var unresolvedClasses = this._classesOf(unresolved);
            this._eachInChunks(this.TABLE_ELEMENT, 'sys_id', unresolved, function (gr) {
                var unresolvedId = gr.getUniqueValue();
                result[unresolvedId] = {
                    name: self._str(gr.getValue('name')),
                    sys_class_name: self._str(unresolvedClasses[unresolvedId]) || self.TABLE_ELEMENT,
                    layer: '',
                    layer_name: '',
                };
            });
        }

        return result;
    },

    _eachAssignment: function (elementIds, tagIds, callback) {
        var chunks = this._chunk(elementIds, this.CHUNK_SIZE);
        var tagList = tagIds.join(',');
        for (var c = 0; c < chunks.length; c++) {
            var gr = new GlideRecord(this.TABLE_ELEMENT_TAG);
            gr.addQuery('element', 'IN', chunks[c].join(','));
            gr.addQuery('tag', 'IN', tagList);
            gr.query();
            while (gr.next()) {
                callback(gr);
            }
        }
    },

    _loadTagsOfElement: function (elementId) {
        var self = this;
        var tagIds = [];
        var assignments = new GlideRecord(this.TABLE_ELEMENT_TAG);
        assignments.addQuery('element', elementId);
        assignments.query();
        while (assignments.next()) {
            var tagId = this._str(assignments.getValue('tag'));
            if (tagId) {
                tagIds.push(tagId);
            }
        }
        var tags = [];
        if (tagIds.length) {
            this._eachInChunks(this.TABLE_TAG, 'sys_id', tagIds, function (gr) {
                tags.push({
                    sys_id: gr.getUniqueValue(),
                    name: self._str(gr.getValue('name')),
                    color: self._str(gr.getValue('color')),
                });
            });
        }
        tags.sort(this._byName);
        return tags;
    },

    _nodeFields: function (sysId) {
        var layerNames = this._layerNameMap(this._loadLayers());
        var node = new GlideRecord(this.TABLE_NODE);
        if (!node.get(sysId)) {
            return {};
        }
        var layerId = this._str(node.getValue('layer'));
        return {
            type: new MyGraphTypes().typeName(this.TABLE_NODE_TYPE, node.getValue('type')),
            layer: layerId,
            layer_name: this._str(layerNames[layerId]),
            pos_x: this._float(node.getValue('pos_x')),
            pos_y: this._float(node.getValue('pos_y')),
            entry_count: this._countEntriesOfNode(sysId),
            link_count: this._countLinksOfElement(sysId),
        };
    },

    /**
     * Sorts the entries of one node into tree order (depth first, siblings by
     * order then name) and sets depth and has_children. An entry whose parent is
     * not among the given entries (e.g. filtered out) is shown on the top level.
     */
    _treeOrder: function (entries) {
        var byId = {};
        var i;
        for (i = 0; i < entries.length; i++) {
            byId[entries[i].sys_id] = entries[i];
        }
        var children = {};
        var roots = [];
        for (i = 0; i < entries.length; i++) {
            var entry = entries[i];
            if (entry.parent && byId[entry.parent] && entry.parent !== entry.sys_id) {
                (children[entry.parent] = children[entry.parent] || []).push(entry);
            } else {
                roots.push(entry);
            }
        }
        var result = [];
        var placed = {};
        var self = this;
        var visit = function (list, depth) {
            list.sort(self._byOrderThenName);
            for (var v = 0; v < list.length; v++) {
                var item = list[v];
                if (placed[item.sys_id]) {
                    continue;
                }
                placed[item.sys_id] = true;
                item.depth = depth;
                item.has_children = !!children[item.sys_id];
                result.push(item);
                if (children[item.sys_id]) {
                    visit(children[item.sys_id], depth + 1);
                }
            }
        };
        visit(roots, 0);
        /* entries caught in a cycle (bad data) are appended on the top level */
        var rest = [];
        for (i = 0; i < entries.length; i++) {
            if (!placed[entries[i].sys_id]) {
                entries[i].parent = '';
                rest.push(entries[i]);
            }
        }
        visit(rest, 0);
        return result;
    },

    _entryFields: function (sysId) {
        var entry = new GlideRecord(this.TABLE_ENTRY);
        if (!entry.get(sysId)) {
            return {};
        }
        var nodeId = this._str(entry.getValue('node'));
        var nodeName = '';
        var layerId = '';
        if (nodeId) {
            var node = new GlideRecord(this.TABLE_NODE);
            if (node.get(nodeId)) {
                nodeName = this._str(node.getValue('name'));
                layerId = this._str(node.getValue('layer'));
            }
        }
        var layerNames = this._layerNameMap(this._loadLayers());
        return {
            type: new MyGraphTypes().typeName(this.TABLE_ENTRY_TYPE, entry.getValue('type')),
            node: nodeId,
            node_name: nodeName,
            layer: layerId,
            layer_name: this._str(layerNames[layerId]),
            order: this._int(entry.getValue('order')),
            parent: this._str(entry.getValue('parent')),
            parent_name: entry.getValue('parent') ? this._str(entry.parent.name) : '',
            link_count: this._countLinksOfElement(sysId),
        };
    },

    _linkFields: function (sysId) {
        var link = new GlideRecord(this.TABLE_LINK);
        if (!link.get(sysId)) {
            return {};
        }
        var endpointA = this._str(link.getValue('a'));
        var endpointB = this._str(link.getValue('b'));
        var basics = this._loadElementBasics([endpointA, endpointB]);
        var infoA = basics[endpointA] || {};
        var infoB = basics[endpointB] || {};
        return {
            type: new MyGraphTypes().typeName(this.TABLE_LINK_TYPE, link.getValue('type')),
            a: endpointA,
            a_name: this._str(infoA.name),
            a_class: this._str(infoA.sys_class_name),
            b: endpointB,
            b_name: this._str(infoB.name),
            b_class: this._str(infoB.sys_class_name),
        };
    },

    /**
     * The graph element hierarchy has no sys_class_name column, so the concrete
     * class of an element cannot be read off the base table. It is resolved by
     * probing the child tables in batches (sys_id is indexed).
     *
     * @param {string[]} ids element sys_ids
     * @returns {Object} map sys_id -> child table name
     */
    _classesOf: function (ids) {
        var self = this;
        var result = {};
        if (!ids || !ids.length) {
            return result;
        }
        var probes = [this.TABLE_NODE, this.TABLE_ENTRY, this.TABLE_LINK];
        for (var p = 0; p < probes.length; p++) {
            (function (tableName) {
                self._eachInChunks(tableName, 'sys_id', ids, function (gr) {
                    result[gr.getUniqueValue()] = tableName;
                });
            })(probes[p]);
        }
        return result;
    },

    _loadElementBasics: function (ids) {
        var self = this;
        var result = {};
        var wanted = [];
        for (var i = 0; i < ids.length; i++) {
            if (ids[i]) {
                wanted.push(ids[i]);
            }
        }
        if (!wanted.length) {
            return result;
        }
        var classes = this._classesOf(wanted);
        this._eachInChunks(this.TABLE_ELEMENT, 'sys_id', wanted, function (gr) {
            var sysId = gr.getUniqueValue();
            result[sysId] = {
                name: self._str(gr.getValue('name')),
                sys_class_name: self._str(classes[sysId]) || self.TABLE_ELEMENT,
            };
        });
        return result;
    },

    _countEntriesOfNode: function (nodeId) {
        var aggregate = new GlideAggregate(this.TABLE_ENTRY);
        aggregate.addQuery('node', nodeId);
        aggregate.addAggregate('COUNT');
        aggregate.query();
        if (aggregate.next()) {
            return this._int(aggregate.getAggregate('COUNT'));
        }
        return 0;
    },

    _countLinksOfElement: function (elementId) {
        var aggregate = new GlideAggregate(this.TABLE_LINK);
        var condition = aggregate.addQuery('a', elementId);
        condition.addOrCondition('b', elementId);
        aggregate.addAggregate('COUNT');
        aggregate.query();
        if (aggregate.next()) {
            return this._int(aggregate.getAggregate('COUNT'));
        }
        return 0;
    },

    _linkName: function (link, sysId) {
        var name = this._str(link.getValue('name'));
        if (name) {
            return name;
        }
        var reread = new GlideRecord(this.TABLE_LINK);
        if (reread.get(sysId)) {
            return this._str(reread.getValue('name'));
        }
        return '';
    },

    /**
     * Builds a readable message for an aborted insert/update/delete. The
     * business rule reports through gs.addErrorMessage, so the session
     * messages are used when available.
     */
    _abortMessage: function (prefix) {
        var messages = this._takeSessionMessages();
        var head = prefix ? prefix + ' ' : '';
        if (messages.length) {
            return head + messages.join(' ');
        }
        return (
            head +
            'The record was rejected by the "MyGraph Link Integrity" rule: check that both endpoints exist, ' +
            'are a Node or a Node Entry, are two different elements and are not already linked.'
        );
    },

    _takeSessionMessages: function () {
        var messages = [];
        try {
            var list = gs.getErrorMessages();
            if (list) {
                var size = typeof list.size === 'function' ? list.size() : list.length;
                for (var i = 0; i < size; i++) {
                    var item = typeof list.get === 'function' ? list.get(i) : list[i];
                    var text = this._trim(this._str(item));
                    if (text) {
                        messages.push(text);
                    }
                }
            }
        } catch (e) {
            /* session messages are not available in every execution context */
        }
        this._flushSessionMessages();
        return messages;
    },

    _flushSessionMessages: function () {
        try {
            gs.flushMessages();
        } catch (e) {
            /* nothing to flush */
        }
    },

    _fail: function (status, message) {
        var error = new Error(message);
        error.myGraphStatus = status;
        throw error;
    },

    _chunk: function (values, size) {
        var chunks = [];
        for (var i = 0; i < values.length; i += size) {
            chunks.push(values.slice(i, i + size));
        }
        return chunks;
    },

    _keys: function (map) {
        var keys = [];
        for (var key in map) {
            if (map.hasOwnProperty(key)) {
                keys.push(key);
            }
        }
        return keys;
    },

    _uniqueIds: function (values) {
        var ids = [];
        var seen = {};
        if (!values || typeof values.length !== 'number') {
            return ids;
        }
        for (var i = 0; i < values.length; i++) {
            var id = this._trim(this._str(values[i]));
            if (id && !seen[id]) {
                seen[id] = true;
                ids.push(id);
            }
        }
        return ids;
    },

    _has: function (object, key) {
        return object !== null && object !== undefined && object[key] !== undefined && object[key] !== null;
    },

    _str: function (value) {
        if (value === null || value === undefined) {
            return '';
        }
        return '' + value;
    },

    _trim: function (value) {
        return this._str(value).replace(/^\s+|\s+$/g, '');
    },

    _int: function (value) {
        var parsed = parseInt(this._str(value), 10);
        return isNaN(parsed) ? 0 : parsed;
    },

    _float: function (value) {
        var parsed = parseFloat(this._str(value));
        return isNaN(parsed) ? 0 : parsed;
    },

    _optionalFloat: function (value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }
        var parsed = parseFloat(this._str(value));
        return isNaN(parsed) ? null : parsed;
    },

    _byName: function (left, right) {
        var a = left && left.name ? ('' + left.name).toLowerCase() : '';
        var b = right && right.name ? ('' + right.name).toLowerCase() : '';
        if (a < b) {
            return -1;
        }
        return a > b ? 1 : 0;
    },

    _byOrderThenName: function (left, right) {
        var leftOrder = left ? left.order : 0;
        var rightOrder = right ? right.order : 0;
        if (leftOrder !== rightOrder) {
            return leftOrder < rightOrder ? -1 : 1;
        }
        var a = left && left.name ? ('' + left.name).toLowerCase() : '';
        var b = right && right.name ? ('' + right.name).toLowerCase() : '';
        if (a < b) {
            return -1;
        }
        return a > b ? 1 : 0;
    },

    type: 'MyGraphService',
};
