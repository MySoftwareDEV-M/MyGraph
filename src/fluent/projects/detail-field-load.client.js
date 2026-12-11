/**
 * Detail Field form: the element table is chosen in "Element table" (limited to
 * Node, Node Entry, Link and their extensions); "Table" only mirrors its name
 * for the Field choices and is not edited directly.
 */
function onLoad() {
    g_form.setMandatory('table_ref', true);
    g_form.setMandatory('table', false);
    g_form.setReadOnly('table', true);
}
