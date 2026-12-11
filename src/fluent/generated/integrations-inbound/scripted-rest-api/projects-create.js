/** POST /api/x_2212197_mygraph/graph/projects — body { name, copy_from?, config?, positions?, collapsed? } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setStatus(201);
        response.setBody(new MyGraphProjects().create(service.readBody(request)));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
