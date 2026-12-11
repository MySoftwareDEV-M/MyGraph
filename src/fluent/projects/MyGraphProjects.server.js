/**
 * MyGraphProjects — shared, named states of the MyGraph views.
 *
 * A project stores
 *   - the view configuration (filters, zoom, sections, layers) as JSON,
 *   - the node positions (x_2212197_mygraph_project_position),
 *   - the collapsed parent entries (x_2212197_mygraph_project_collapsed),
 *   - the "Details and actions" fields (x_2212197_mygraph_detail_field).
 *
 * Every MyGraph user reads projects; creating and saving needs mygraph_editor
 * (checked here in addition to the REST write ACL and the table ACLs).
 */
var MyGraphProjects = Class.create();

MyGraphProjects.prototype = {
    TABLE_PROJECT: 'x_2212197_mygraph_project',
    TABLE_POSITION: 'x_2212197_mygraph_project_position',
    TABLE_COLLAPSED: 'x_2212197_mygraph_project_collapsed',
    TABLE_DETAIL: 'x_2212197_mygraph_detail_field',
    TABLE_NODE: 'x_2212197_mygraph_node',
    TABLE_ENTRY: 'x_2212197_mygraph_node_entry',
    TABLE_LINK: 'x_2212197_mygraph_link',
    EDITOR_ROLE: 'x_2212197_mygraph.mygraph_editor',
    CHUNK_SIZE: 200,
    MAX_CONFIG: 16000,

    /** Grid for nodes without a position in the project (canvas units). */
    GRID_COLUMNS: 4,
    GRID_CELL_W: 260,
    GRID_CELL_H: 200,
    GRID_GAP_Y: 60,

    initialize: function () {},

    canWrite: function () {
        return gs.hasRole(this.EDITOR_ROLE);
    },

    /* ------------------------------------------------------------------ */
    /* Projects                                                            */
    /* ------------------------------------------------------------------ */

    list: function () {
        var projects = [];
        var gr = new GlideRecord(this.TABLE_PROJECT);
        gr.orderBy('name');
        gr.query();
        while (gr.next()) {
            projects.push({
                sys_id: gr.getUniqueValue(),
                name: this._str(gr.getValue('name')),
                description: this._str(gr.getValue('description')),
            });
        }
        return { projects: projects, can_write: this.canWrite() };
    },

    /** Project with its configuration and collapsed entries (positions come with the views). */
    get: function (projectId) {
        var gr = this._project(projectId);
        var collapsed = [];
        var c = new GlideRecord(this.TABLE_COLLAPSED);
        c.addQuery('project', gr.getUniqueValue());
        c.query();
        while (c.next()) {
            collapsed.push(this._str(c.getValue('entry')));
        }
        return {
            sys_id: gr.getUniqueValue(),
            name: this._str(gr.getValue('name')),
            description: this._str(gr.getValue('description')),
            config: this._parse(gr.getValue('config')),
            collapsed: collapsed,
            can_write: this.canWrite(),
        };
    },

    /**
     * Creates a project ("Save as new project"). With copy_from, positions,
     * collapsed entries and detail fields of that project are copied first;
     * then the unsaved state from the body is applied like a save.
     */
    create: function (body) {
        this._requireWriter();
        body = body || {};
        var name = this._str(body.name).replace(/^\s+|\s+$/g, '');
        if (!name) {
            this._fail(400, 'A project name is required.');
        }
        var existing = new GlideRecord(this.TABLE_PROJECT);
        existing.addQuery('name', name);
        existing.setLimit(1);
        existing.query();
        if (existing.hasNext()) {
            this._fail(409, 'A project named "' + name + '" already exists.');
        }

        var gr = new GlideRecord(this.TABLE_PROJECT);
        gr.initialize();
        gr.setValue('name', name);
        gr.setValue('description', this._str(body.description));
        var projectId = gr.insert();
        if (!projectId) {
            this._fail(500, 'The project could not be created.');
        }

        var source = this._str(body.copy_from);
        if (source && this._exists(this.TABLE_PROJECT, source)) {
            this._copy(this.TABLE_POSITION, source, projectId, ['node', 'pos_x', 'pos_y']);
            this._copy(this.TABLE_COLLAPSED, source, projectId, ['entry']);
            this._copy(this.TABLE_DETAIL, source, projectId, [
                'table',
                'field',
                'label',
                'node_type',
                'entry_type',
                'link_type',
                'order',
            ]);
        }
        this._apply(projectId, body);
        return this.get(projectId);
    },

    /**
     * "Save project": body { config, positions: [{ sys_id, pos_x, pos_y }],
     * collapsed: [entry sys_ids] }. Positions are upserted; collapsed replaces
     * the stored set when given.
     */
    save: function (projectId, body) {
        this._requireWriter();
        var gr = this._project(projectId);
        this._apply(gr.getUniqueValue(), body || {});
        return this.get(gr.getUniqueValue());
    },

    _apply: function (projectId, body) {
        if (body.config !== undefined && body.config !== null) {
            var json = typeof body.config === 'string' ? body.config : JSON.stringify(body.config);
            if (json.length > this.MAX_CONFIG) {
                this._fail(400, 'The view configuration is too large.');
            }
            var gr = new GlideRecord(this.TABLE_PROJECT);
            if (gr.get(projectId)) {
                gr.setValue('config', json);
                gr.update();
            }
        }
        if (body.positions && typeof body.positions.length === 'number') {
            this._savePositions(projectId, body.positions);
        }
        if (body.collapsed && typeof body.collapsed.length === 'number') {
            this._saveCollapsed(projectId, body.collapsed);
        }
    },

    _savePositions: function (projectId, positions) {
        var wanted = {};
        var ids = [];
        for (var i = 0; i < positions.length; i++) {
            var item = positions[i] || {};
            var nodeId = this._str(item.sys_id);
            var x = parseFloat(item.pos_x);
            var y = parseFloat(item.pos_y);
            if (!this._isSysId(nodeId) || isNaN(x) || isNaN(y)) {
                continue;
            }
            if (!wanted[nodeId]) {
                ids.push(nodeId);
            }
            wanted[nodeId] = { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
        }
        var known = {};
        var self = this;
        this._eachInChunks(this.TABLE_POSITION, 'node', ids, function (gr) {
            var nodeId = self._str(gr.getValue('node'));
            known[nodeId] = true;
            gr.setValue('pos_x', wanted[nodeId].x);
            gr.setValue('pos_y', wanted[nodeId].y);
            gr.update();
        }, 'project=' + projectId);
        var nodes = {};
        this._eachInChunks(this.TABLE_NODE, 'sys_id', ids, function (gr) {
            nodes[gr.getUniqueValue()] = true;
        });
        for (var n = 0; n < ids.length; n++) {
            if (known[ids[n]] || !nodes[ids[n]]) {
                continue;
            }
            var insert = new GlideRecord(this.TABLE_POSITION);
            insert.initialize();
            insert.setValue('project', projectId);
            insert.setValue('node', ids[n]);
            insert.setValue('pos_x', wanted[ids[n]].x);
            insert.setValue('pos_y', wanted[ids[n]].y);
            insert.insert();
        }
    },

    _saveCollapsed: function (projectId, entryIds) {
        var wanted = {};
        for (var i = 0; i < entryIds.length; i++) {
            var id = this._str(entryIds[i]);
            if (this._isSysId(id)) {
                wanted[id] = true;
            }
        }
        var gr = new GlideRecord(this.TABLE_COLLAPSED);
        gr.addQuery('project', projectId);
        gr.query();
        while (gr.next()) {
            var entryId = this._str(gr.getValue('entry'));
            if (wanted[entryId]) {
                delete wanted[entryId];
            } else {
                gr.deleteRecord();
            }
        }
        var self = this;
        this._eachInChunks(this.TABLE_ENTRY, 'sys_id', this._keys(wanted), function (entry) {
            var insert = new GlideRecord(self.TABLE_COLLAPSED);
            insert.initialize();
            insert.setValue('project', projectId);
            insert.setValue('entry', entry.getUniqueValue());
            insert.insert();
        });
    },

    /* ------------------------------------------------------------------ */
    /* Positions for the views                                             */
    /* ------------------------------------------------------------------ */

    /**
     * Sets pos_x / pos_y on the given view nodes ({ sys_id, layer }) from the
     * project. Nodes without a stored position are placed in a grid below the
     * placed nodes of their layer (auto: true); the grid uses all nodes of the
     * layer sorted by name, so both views and every filter place them alike.
     */
    applyPositions: function (projectId, nodes) {
        var ids = [];
        for (var i = 0; i < nodes.length; i++) {
            ids.push(nodes[i].sys_id);
        }
        var stored = this._positionsOf(projectId, ids);
        var missingLayers = {};
        for (var m = 0; m < nodes.length; m++) {
            if (!stored[nodes[m].sys_id]) {
                missingLayers[nodes[m].layer] = true;
            }
        }
        var auto = {};
        var layers = this._keys(missingLayers);
        for (var l = 0; l < layers.length; l++) {
            var placed = this._autoPlace(projectId, layers[l]);
            for (var key in placed) {
                if (Object.prototype.hasOwnProperty.call(placed, key)) {
                    auto[key] = placed[key];
                }
            }
        }
        for (var n = 0; n < nodes.length; n++) {
            var node = nodes[n];
            var position = stored[node.sys_id] || auto[node.sys_id] || { x: 0, y: 0 };
            node.pos_x = position.x;
            node.pos_y = position.y;
            node.auto = !stored[node.sys_id];
        }
    },

    _positionsOf: function (projectId, nodeIds) {
        var result = {};
        if (!projectId) {
            return result;
        }
        var self = this;
        this._eachInChunks(this.TABLE_POSITION, 'node', nodeIds, function (gr) {
            result[self._str(gr.getValue('node'))] = {
                x: parseFloat(gr.getValue('pos_x')) || 0,
                y: parseFloat(gr.getValue('pos_y')) || 0,
            };
        }, 'project=' + projectId);
        return result;
    },

    _autoPlace: function (projectId, layerId) {
        var all = [];
        var gr = new GlideRecord(this.TABLE_NODE);
        gr.addQuery('layer', layerId);
        gr.orderBy('name');
        gr.query();
        while (gr.next()) {
            all.push(gr.getUniqueValue());
        }
        var stored = this._positionsOf(projectId, all);
        var maxY = -1;
        for (var id in stored) {
            if (Object.prototype.hasOwnProperty.call(stored, id)) {
                maxY = Math.max(maxY, stored[id].y);
            }
        }
        var top = maxY < 0 ? 0 : maxY + this.GRID_CELL_H + this.GRID_GAP_Y;
        var result = {};
        var index = 0;
        for (var a = 0; a < all.length; a++) {
            if (stored[all[a]]) {
                continue;
            }
            result[all[a]] = {
                x: (index % this.GRID_COLUMNS) * this.GRID_CELL_W,
                y: top + Math.floor(index / this.GRID_COLUMNS) * this.GRID_CELL_H,
            };
            index++;
        }
        return result;
    },

    /* ------------------------------------------------------------------ */
    /* Details and actions                                                 */
    /* ------------------------------------------------------------------ */

    /**
     * Configured detail fields for one element, or null when the project has no
     * configuration for its table and type (the panel then shows the defaults).
     * record: GlideRecord of the element's own (most specific) table.
     */
    detailFields: function (projectId, record, typeId) {
        if (!projectId || !record) {
            return null;
        }
        var ancestors = this.ancestors(record.getTableName());
        var typeField = this._typeFieldOf(ancestors);
        var gr = new GlideRecord(this.TABLE_DETAIL);
        gr.addQuery('project', projectId);
        gr.addQuery('table', 'IN', ancestors.join(','));
        gr.orderBy('order');
        gr.query();
        var result = [];
        var seen = {};
        while (gr.next()) {
            var wantedType = typeField ? this._str(gr.getValue(typeField)) : '';
            if (wantedType && wantedType !== typeId) {
                continue;
            }
            var field = this._str(gr.getValue('field'));
            if (!field || seen[field] || !record.isValidField(field)) {
                continue;
            }
            seen[field] = true;
            var element = record.getElement(field);
            var descriptor = element.getED();
            var internalType = this._str(descriptor.getInternalType());
            var label = this._str(gr.getValue('label')) || this._str(descriptor.getLabel()) || field;
            var value = this._str(record.getValue(field));
            result.push({
                field: field,
                label: label,
                kind: internalType === 'url' ? 'url' : 'text',
                value: internalType === 'url' ? value : this._str(record.getDisplayValue(field)),
            });
        }
        return result.length ? result : null;
    },

    /** Reference qualifier of Detail Field > Table: Node, Node Entry, Link and every table extending them. */
    detailTableQualifier: function () {
        var names = [];
        var bases = [this.TABLE_NODE, this.TABLE_ENTRY, this.TABLE_LINK];
        for (var b = 0; b < bases.length; b++) {
            names.push(bases[b]);
            try {
                var extensions = new GlideTableHierarchy(bases[b]).getTableExtensions();
                for (var i = 0; i < extensions.length; i++) {
                    names.push(String(extensions[i]));
                }
            } catch (e) {
                /* hierarchy not available: base table only */
            }
        }
        return 'nameIN' + names.join(',');
    },

    /**
     * Before insert/update on Detail Field: copies the table name from Table,
     * the table must be a MyGraph element table, and types must fit it.
     */
    validateDetailField: function (current) {
        if (current.getValue('table_ref')) {
            current.setValue('table', this._str(current.table_ref.name));
        } else if (current.getValue('table')) {
            /* created by script / import with the table name only */
            var tableRecord = new GlideRecord('sys_db_object');
            if (tableRecord.get('name', current.getValue('table'))) {
                current.setValue('table_ref', tableRecord.getUniqueValue());
            }
        }
        var table = this._str(current.getValue('table'));
        var ancestors = this.ancestors(table);
        var typeField = this._typeFieldOf(ancestors);
        if (!typeField) {
            gs.addErrorMessage('The table must be Node, Node Entry or Link, or a table extending one of them.');
            current.setAbortAction(true);
            return;
        }
        var typeFields = ['node_type', 'entry_type', 'link_type'];
        for (var i = 0; i < typeFields.length; i++) {
            if (typeFields[i] !== typeField && current.getValue(typeFields[i])) {
                current.setValue(typeFields[i], '');
            }
        }
    },

    /** The table and its parent tables, most specific first. */
    ancestors: function (tableName) {
        var result = [];
        try {
            var tables = new GlideTableHierarchy(tableName).getTables();
            for (var i = 0; i < tables.length; i++) {
                result.push(String(tables[i]));
            }
        } catch (e) {
            result = [];
        }
        if (tableName && result.indexOf(tableName) === -1) {
            result.unshift(tableName);
        }
        return result;
    },

    /**
     * Most specific table of an element: the base tables are queried through
     * their extensions, so the record is looked up in every extending table.
     */
    actualTable: function (baseTable, sysId) {
        var best = baseTable;
        var bestDepth = 1;
        var extensions = [];
        try {
            var list = new GlideTableHierarchy(baseTable).getTableExtensions();
            for (var i = 0; i < list.length; i++) {
                extensions.push(String(list[i]));
            }
        } catch (e) {
            extensions = [];
        }
        for (var t = 0; t < extensions.length; t++) {
            var depth = this.ancestors(extensions[t]).length;
            if (depth <= bestDepth) {
                continue;
            }
            var gr = new GlideRecord(extensions[t]);
            if (gr.isValid() && gr.get(sysId)) {
                best = extensions[t];
                bestDepth = depth;
            }
        }
        return best;
    },

    _typeFieldOf: function (ancestors) {
        if (ancestors.indexOf(this.TABLE_NODE) !== -1) return 'node_type';
        if (ancestors.indexOf(this.TABLE_ENTRY) !== -1) return 'entry_type';
        if (ancestors.indexOf(this.TABLE_LINK) !== -1) return 'link_type';
        return '';
    },

    /* ------------------------------------------------------------------ */
    /* Helpers                                                             */
    /* ------------------------------------------------------------------ */

    _project: function (projectId) {
        var id = this._str(projectId);
        var gr = new GlideRecord(this.TABLE_PROJECT);
        if (!id || !gr.get(id)) {
            this._fail(404, 'Project "' + id + '" does not exist.');
        }
        return gr;
    },

    _requireWriter: function () {
        if (!this.canWrite()) {
            this._fail(403, 'Saving projects requires the mygraph_editor role.');
        }
    },

    _copy: function (table, fromProject, toProject, fields) {
        var gr = new GlideRecord(table);
        gr.addQuery('project', fromProject);
        gr.query();
        while (gr.next()) {
            var copy = new GlideRecord(table);
            copy.initialize();
            copy.setValue('project', toProject);
            for (var i = 0; i < fields.length; i++) {
                copy.setValue(fields[i], gr.getValue(fields[i]));
            }
            copy.insert();
        }
    },

    _eachInChunks: function (table, field, values, callback, extraQuery) {
        for (var i = 0; i < values.length; i += this.CHUNK_SIZE) {
            var gr = new GlideRecord(table);
            gr.addQuery(field, 'IN', values.slice(i, i + this.CHUNK_SIZE).join(','));
            if (extraQuery) {
                gr.addEncodedQuery(extraQuery);
            }
            gr.query();
            while (gr.next()) {
                callback(gr);
            }
        }
    },

    _exists: function (table, sysId) {
        var gr = new GlideRecord(table);
        return gr.get(sysId);
    },

    _parse: function (json) {
        if (!json) {
            return {};
        }
        try {
            var value = JSON.parse(String(json));
            return value && typeof value === 'object' ? value : {};
        } catch (e) {
            return {};
        }
    },

    _keys: function (object) {
        var keys = [];
        for (var key in object) {
            if (Object.prototype.hasOwnProperty.call(object, key)) {
                keys.push(key);
            }
        }
        return keys;
    },

    _isSysId: function (value) {
        return /^[0-9a-f]{32}$/.test(value);
    },

    _str: function (value) {
        return value === null || value === undefined ? '' : String(value);
    },

    _fail: function (status, message) {
        var error = new Error(message);
        error.myGraphStatus = status;
        throw error;
    },

    type: 'MyGraphProjects',
};
