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

    COMMON_FIELDS: ['stroke_color', 'stroke_style', 'stroke_width', 'font_color', 'font_size', 'font_style'],
    NODE_FIELDS: ['fill_color', 'shape'],
    ENTRY_FIELDS: ['fill_color', 'shape'],
    LINK_FIELDS: ['arrow_start', 'arrow_end'],

    initialize: function () {},

    /** sys_id of the default type of a type table, or '' when none is marked. */
    defaultTypeId: function (typeTable) {
        if (!typeTable) {
            return '';
        }
        var gr = new GlideRecord(typeTable);
        gr.addQuery('is_default', true);
        gr.orderBy('name');
        gr.setLimit(1);
        gr.query();
        return gr.next() ? gr.getUniqueValue() : '';
    },

    /** Before insert on Node, Node Entry and Link: fills the default type when empty. */
    applyDefaultType: function (current) {
        if (current.getValue('type')) {
            return;
        }
        var typeId = this.defaultTypeId(this.TYPE_TABLE_OF[current.getTableName()]);
        if (typeId) {
            current.setValue('type', typeId);
        }
    },

    /** After insert/update on a type table: at most one default per type table. */
    enforceSingleDefault: function (current) {
        if (!this._isTrue(current.getValue('is_default'))) {
            return;
        }
        var others = new GlideRecord(current.getTableName());
        others.addQuery('is_default', true);
        others.addQuery('sys_id', '!=', current.getUniqueValue());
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

    _isTrue: function (value) {
        return value === true || value === 1 || value === '1' || value === 'true';
    },

    type: 'MyGraphTypes',
};
