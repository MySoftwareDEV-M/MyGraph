/** Detail Field: Table (reference) changed -> copy its name into Table name, which drives the Field choices. */
function onChange(control, oldValue, newValue, isLoading, isTemplate) {
    if (isLoading) {
        return;
    }
    if (!newValue) {
        g_form.setValue('table', '');
        g_form.setValue('field', '');
        return;
    }
    g_form.getReference('table_ref', function (table) {
        if (table && table.name !== g_form.getValue('table')) {
            g_form.setValue('table', table.name);
            g_form.setValue('field', '');
        }
    });
}
