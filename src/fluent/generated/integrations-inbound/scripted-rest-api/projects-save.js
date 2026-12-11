/** PUT /api/x_2212197_mygraph/graph/projects/{sysId} — body { config?, positions?, collapsed? } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(new MyGraphProjects().save(service.pathParam(request, 'sysId'), service.readBody(request)));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
