import {
    BooleanColumn,
    ChoiceColumn,
    MultiLineTextColumn,
    ReferenceColumn,
    StringColumn,
    Table,
} from '@servicenow/sdk/core'

/*
 * Element types. Every styling attribute is a choice list (enum); each value maps
 * to one static CSS class in the client, so users can combine values freely and
 * the client never generates CSS at runtime.
 */

const COLORS = {
    standard: { label: 'Standard', sequence: 10 },
    gray: { label: 'Gray', sequence: 20 },
    blue: { label: 'Blue', sequence: 30 },
    green: { label: 'Green', sequence: 40 },
    red: { label: 'Red', sequence: 50 },
    orange: { label: 'Orange', sequence: 60 },
    purple: { label: 'Purple', sequence: 70 },
    teal: { label: 'Teal', sequence: 80 },
    pink: { label: 'Pink', sequence: 90 },
    brown: { label: 'Brown', sequence: 100 },
    contrast: { label: 'Contrast (black / white)', sequence: 110 },
}

const FILL_COLORS = {
    none: { label: 'None', sequence: 5 },
    standard: { label: 'Standard', sequence: 10 },
    gray: { label: 'Gray', sequence: 20 },
    blue: { label: 'Blue', sequence: 30 },
    green: { label: 'Green', sequence: 40 },
    red: { label: 'Red', sequence: 50 },
    orange: { label: 'Orange', sequence: 60 },
    purple: { label: 'Purple', sequence: 70 },
    teal: { label: 'Teal', sequence: 80 },
    pink: { label: 'Pink', sequence: 90 },
    brown: { label: 'Brown', sequence: 100 },
    contrast: { label: 'Contrast (black / white)', sequence: 110 },
}

const STROKE_STYLES = {
    solid: { label: 'Solid', sequence: 10 },
    dashed: { label: 'Dashed', sequence: 20 },
    dotted: { label: 'Dotted', sequence: 30 },
}

const STROKE_WIDTHS = {
    thin: { label: 'Thin', sequence: 10 },
    medium: { label: 'Medium', sequence: 20 },
    thick: { label: 'Thick', sequence: 30 },
}

const FONT_SIZES = {
    small: { label: 'Small', sequence: 10 },
    normal: { label: 'Normal', sequence: 20 },
    large: { label: 'Large', sequence: 30 },
}

const FONT_STYLES = {
    normal: { label: 'Normal', sequence: 10 },
    bold: { label: 'Bold', sequence: 20 },
    italic: { label: 'Italic', sequence: 30 },
    bold_italic: { label: 'Bold italic', sequence: 40 },
}

const NODE_SHAPES = {
    rectangle: { label: 'Rectangle', sequence: 10 },
    rounded: { label: 'Rounded rectangle', sequence: 20 },
    pill: { label: 'Pill', sequence: 30 },
    cut_corners: { label: 'Cut corners', sequence: 40 },
    hexagon: { label: 'Hexagon', sequence: 50 },
}

const ENTRY_SHAPES = {
    rectangle: { label: 'Rectangle', sequence: 10 },
    rounded: { label: 'Rounded rectangle', sequence: 20 },
    pill: { label: 'Pill', sequence: 30 },
}

const ARROWS = {
    none: { label: 'None', sequence: 10 },
    arrow: { label: 'Arrow (filled)', sequence: 20 },
    open_arrow: { label: 'Arrow (open)', sequence: 30 },
    diamond: { label: 'Diamond', sequence: 40 },
    circle: { label: 'Circle', sequence: 50 },
    bar: { label: 'Bar', sequence: 60 },
}

const ACTIONS = { read: true, update: false, delete: false, create: false } as const

/** Base table with the name and the styling shared by all element types. */
export const x_2212197_mygraph_element_type = Table({
    name: 'x_2212197_mygraph_element_type',
    label: 'Element Type',
    extensible: true,
    display: 'name',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    schema: {
        name: StringColumn({ label: 'Name', mandatory: true, maxLength: 80 }),
        description: MultiLineTextColumn({ label: 'Description', maxLength: 1000 }),
        is_default: BooleanColumn({
            label: 'Default',
            default: false,
            hint: 'Preselected for new records; used when a record is created without a type.',
        }),
        stroke_color: ChoiceColumn({
            label: 'Line color',
            choices: COLORS,
            dropdown: 'dropdown_without_none',
            default: 'standard',
            mandatory: true,
        }),
        stroke_style: ChoiceColumn({
            label: 'Line style',
            choices: STROKE_STYLES,
            dropdown: 'dropdown_without_none',
            default: 'solid',
            mandatory: true,
        }),
        stroke_width: ChoiceColumn({
            label: 'Line width',
            choices: STROKE_WIDTHS,
            dropdown: 'dropdown_without_none',
            default: 'thin',
            mandatory: true,
        }),
        font_color: ChoiceColumn({
            label: 'Font color',
            choices: COLORS,
            dropdown: 'dropdown_without_none',
            default: 'standard',
            mandatory: true,
        }),
        font_size: ChoiceColumn({
            label: 'Font size',
            choices: FONT_SIZES,
            dropdown: 'dropdown_without_none',
            default: 'normal',
            mandatory: true,
        }),
        font_style: ChoiceColumn({
            label: 'Font style',
            choices: FONT_STYLES,
            dropdown: 'dropdown_without_none',
            default: 'normal',
            mandatory: true,
        }),
    },
})

export const x_2212197_mygraph_node_type = Table({
    name: 'x_2212197_mygraph_node_type',
    label: 'Node Type',
    extends: 'x_2212197_mygraph_element_type',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    schema: {
        table: ReferenceColumn({
            label: 'Table',
            referenceTable: 'sys_db_object',
            useReferenceQualifier: 'advanced',
            referenceQual: "javascript:new x_2212197_mygraph.MyGraphTypes().tableQualifier('x_2212197_mygraph_node')",
            hint: 'Table the type is used for (Node or a table extending it). Empty: all Node tables.',
        }),
        fill_color: ChoiceColumn({
            label: 'Fill color',
            choices: FILL_COLORS,
            dropdown: 'dropdown_without_none',
            default: 'standard',
            mandatory: true,
        }),
        shape: ChoiceColumn({
            label: 'Shape',
            choices: NODE_SHAPES,
            dropdown: 'dropdown_without_none',
            default: 'rounded',
            mandatory: true,
        }),
    },
})

export const x_2212197_mygraph_entry_type = Table({
    name: 'x_2212197_mygraph_entry_type',
    label: 'Node Entry Type',
    extends: 'x_2212197_mygraph_element_type',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    schema: {
        table: ReferenceColumn({
            label: 'Table',
            referenceTable: 'sys_db_object',
            useReferenceQualifier: 'advanced',
            referenceQual: "javascript:new x_2212197_mygraph.MyGraphTypes().tableQualifier('x_2212197_mygraph_node_entry')",
            hint: 'Table the type is used for (Node Entry or a table extending it). Empty: all Node Entry tables.',
        }),
        fill_color: ChoiceColumn({
            label: 'Fill color',
            choices: FILL_COLORS,
            dropdown: 'dropdown_without_none',
            default: 'standard',
            mandatory: true,
        }),
        shape: ChoiceColumn({
            label: 'Shape',
            choices: ENTRY_SHAPES,
            dropdown: 'dropdown_without_none',
            default: 'rectangle',
            mandatory: true,
        }),
    },
})

export const x_2212197_mygraph_link_type = Table({
    name: 'x_2212197_mygraph_link_type',
    label: 'Link Type',
    extends: 'x_2212197_mygraph_element_type',
    actions: ACTIONS,
    allowWebServiceAccess: true,
    schema: {
        arrow_start: ChoiceColumn({
            label: 'Arrow at start (A)',
            choices: ARROWS,
            dropdown: 'dropdown_without_none',
            default: 'none',
            mandatory: true,
        }),
        arrow_end: ChoiceColumn({
            label: 'Arrow at end (B)',
            choices: ARROWS,
            dropdown: 'dropdown_without_none',
            default: 'none',
            mandatory: true,
        }),
    },
})
