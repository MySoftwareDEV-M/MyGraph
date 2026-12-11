/** After insert/update on a type table: keeps at most one default type per table. */
(function executeRule(current, previous) {
    new x_2212197_mygraph.MyGraphTypes().enforceSingleDefault(current);
})(current, previous);
