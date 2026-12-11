/**
 * Detail Field form: the element table is chosen in "Element table" (limited to
 * Node, Node Entry, Link and their extensions); "Table" only mirrors its name
 * for the Field choices. It stays on the form (the Field choices read it) but
 * is hidden.
 */
function onLoad() {
    g_form.setMandatory('table_ref', true);
    g_form.setMandatory('table', false);
    g_form.setReadOnly('table', true);
    g_form.setDisplay('table', false);
}
