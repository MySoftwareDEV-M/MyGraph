/**
 * MyGraphTypes — element types (Node Type, Node Entry Type, Link Type).
 *
 * Every element table has a "type" reference to its own type table. The styling
 * lives directly on the type record as choice values; the client maps each value
 * to a static CSS class, so this class only reads and returns the raw values.
 */
var MyGraphTypes = Class.create();

MyGraphTypes.prototype = {
    TABLE_NODE_TYPE: 'x_2212197_mygraph_node_type',
    TABLE_ENTRY_TYPE: 'x_2212197_mygraph_entry_type',
    TABLE_LINK_TYPE: 'x_2212197_mygraph_link_type',

    /** Element table -> its type table. */
    TYPE_TABLE_OF: {
        x_2212197_mygraph_node: 'x_2212197_mygraph_node_type',
        x_2212197_mygraph_node_entry: 'x_2212197_mygraph_entry_type',
        x_2212197_mygraph_link: 'x_2212197_mygraph_link_type',
    },

    /** Base element table -> its type table, for tables that can be extended. */
    BASE_OF_TYPE_TABLE: {
        x_2212197_mygraph_node_type: 'x_2212197_mygraph_node',
        x_2212197_mygraph_entry_type: 'x_2212197_mygraph_node_entry',
    },

    COMMON_FIELDS: ['stroke_color', 'stroke_style', 'stroke_width', 'font_color', 'font_size', 'font_style'],
    NODE_FIELDS: ['fill_color', 'shape'],
    ENTRY_FIELDS: ['fill_color', 'shape'],
    LINK_FIELDS: ['arrow_start', 'arrow_end'],

    initialize: function () {},

    /**
     * sys_id of the default type for records of a table, or '' when none is
     * marked. Node and Node Entry Types can be bound to a table: a default bound
     * to the record's own table (or the nearest parent table) wins over a
     * default without table. Without recordTable only defaults without table count.
     */
    defaultTypeId: function (typeTable, recordTable) {
        if (!typeTable) {
            return '';
        }
        var bindable = !!this.BASE_OF_TYPE_TABLE[typeTable];
        var ancestors = bindable && recordTable ? this._ancestors(recordTable) : [];
        var best = '';
        var bestRank = -1;
        var gr = new GlideRecord(typeTable);
        gr.addQuery('is_default', true);
        gr.orderBy('name');
        gr.query();
        while (gr.next()) {
            var bound = bindable ? this._boundTable(gr) : '';
            var rank = bound ? ancestors.length - ancestors.indexOf(bound) : 0;
            if (bound && ancestors.indexOf(bound) === -1) {
                continue;
            }
            if (rank > bestRank) {
                best = gr.getUniqueValue();
                bestRank = rank;
            }
        }
        return best;
    },

    /** Before insert on Link: fills the default type when empty. */
    applyDefaultType: function (current) {
        if (current.getValue('type')) {
            return;
        }
        var typeTable = this._typeTableOf(current.getTableName());
        var typeId = this.defaultTypeId(typeTable, current.getTableName());
        if (typeId) {
            current.setValue('type', typeId);
        }
    },

    /**
     * Before insert/update on Node and Node Entry (and every table extending
     * them): the type must be usable for the record's table. On insert an empty
     * or unusable type is replaced by the default of the table; on update an
     * unusable type is rejected.
     */
    validateType: function (current) {
        var recordTable = current.getTableName();
        var typeTable = this._typeTableOf(recordTable);
        if (!typeTable) {
            return;
        }
        var typeId = current.getValue('type');
        if (typeId && this.isApplicable(typeTable, typeId, recordTable)) {
            return;
        }
        var inserting = current.operation() === 'insert';
        if (inserting) {
            var fallback = this.defaultTypeId(typeTable, recordTable);
            if (fallback) {
                current.setValue('type', fallback);
                return;
            }
        } else if (!current.type.changes()) {
            /* unrelated update of a record whose type predates a table binding: leave it */
            return;
        }
        gs.addErrorMessage(
            'The type is not available for table "' + recordTable + '". Choose a type without table or one bound to this table.'
        );
        current.setAbortAction(true);
    },

    /** True when a type can be used for records of recordTable (no table, or the table or one of its parents). */
    isApplicable: function (typeTable, typeId, recordTable) {
        var gr = new GlideRecord(typeTable);
        if (!gr.get(typeId)) {
            return false;
        }
        if (!this.BASE_OF_TYPE_TABLE[typeTable]) {
            return true;
        }
        var bound = this._boundTable(gr);
        return !bound || this._ancestors(recordTable).indexOf(bound) !== -1;
    },

    /** Reference qualifier of the type field: types without table or bound to the record's table or a parent. */
    typeQualifier: function (current) {
        var recordTable = current ? current.getTableName() : '';
        if (!recordTable) {
            return '';
        }
        return 'tableISEMPTY^ORtable.nameIN' + this._ancestors(recordTable).join(',');
    },

    /** Reference qualifier of the Table field on a type: the base table and all tables extending it. */
    tableQualifier: function (baseTable) {
        var names = [baseTable];
        try {
            var extensions = new GlideTableHierarchy(baseTable).getTableExtensions();
            for (var i = 0; i < extensions.length; i++) {
                names.push(String(extensions[i]));
            }
        } catch (e) {
            /* hierarchy not available: offer the base table only */
        }
        return 'nameIN' + names.join(',');
    },

    /** After insert/update on a type table: at most one default per type table and bound table. */
    enforceSingleDefault: function (current) {
        if (!this._isTrue(current.getValue('is_default'))) {
            return;
        }
        var others = new GlideRecord(current.getTableName());
        others.addQuery('is_default', true);
        others.addQuery('sys_id', '!=', current.getUniqueValue());
        if (this.BASE_OF_TYPE_TABLE[current.getTableName()]) {
            var bound = current.getValue('table');
            if (bound) {
                others.addQuery('table', bound);
            } else {
                others.addNullQuery('table');
            }
        }
        others.query();
        while (others.next()) {
            others.setValue('is_default', false);
            others.setWorkflow(false);
            others.update();
        }
    },

    /** All types with their styling values, for GET /types. Small tables, read once per session. */
    listAll: function () {
        return {
            node_types: this._list(this.TABLE_NODE_TYPE, this.NODE_FIELDS),
            entry_types: this._list(this.TABLE_ENTRY_TYPE, this.ENTRY_FIELDS),
            link_types: this._list(this.TABLE_LINK_TYPE, this.LINK_FIELDS),
        };
    },

    /** Display name of a type, '' when unknown. */
    typeName: function (typeTable, typeId) {
        if (!typeTable || !typeId) {
            return '';
        }
        var gr = new GlideRecord(typeTable);
        return gr.get(typeId) ? String(gr.getValue('name') || '') : '';
    },

    /** True when the id names a record of the type table. */
    exists: function (typeTable, typeId) {
        if (!typeTable || !typeId) {
            return false;
        }
        var gr = new GlideRecord(typeTable);
        return gr.get(typeId);
    },

    _list: function (typeTable, extraFields) {
        var fields = this.COMMON_FIELDS.concat(extraFields);
        var result = [];
        var gr = new GlideRecord(typeTable);
        gr.orderBy('name');
        gr.query();
        while (gr.next()) {
            var item = {
                sys_id: gr.getUniqueValue(),
                name: String(gr.getValue('name') || ''),
                is_default: this._isTrue(gr.getValue('is_default')),
            };
            for (var i = 0; i < fields.length; i++) {
                item[fields[i]] = String(gr.getValue(fields[i]) || '');
            }
            result.push(item);
        }
        return result;
    },

    /** Type table for an element table or any table extending it. */
    _typeTableOf: function (recordTable) {
        var ancestors = this._ancestors(recordTable);
        for (var i = 0; i < ancestors.length; i++) {
            if (this.TYPE_TABLE_OF[ancestors[i]]) {
                return this.TYPE_TABLE_OF[ancestors[i]];
            }
        }
        return '';
    },

    /** The table and its parent tables, most specific first. */
    _ancestors: function (tableName) {
        var result = [];
        try {
            var tables = new GlideTableHierarchy(tableName).getTables();
            for (var i = 0; i < tables.length; i++) {
                result.push(String(tables[i]));
            }
        } catch (e) {
            result = [];
        }
        if (result.indexOf(tableName) === -1) {
            result.unshift(tableName);
        }
        return result;
    },

    /** Name of the table a type is bound to, '' when none. */
    _boundTable: function (typeGr) {
        if (!typeGr.getValue('table')) {
            return '';
        }
        return String(typeGr.table.name || '');
    },

    _isTrue: function (value) {
        return value === true || value === 1 || value === '1' || value === 'true';
    },

    type: 'MyGraphTypes',
};
