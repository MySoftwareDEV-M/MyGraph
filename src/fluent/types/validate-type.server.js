/** Before insert/update on Node and Node Entry: the type must fit the record's table (see MyGraphTypes.validateType). */
(function executeRule(current, previous) {
    new x_2212197_mygraph.MyGraphTypes().validateType(current);
})(current, previous);
