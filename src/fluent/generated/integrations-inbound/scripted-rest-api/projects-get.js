/** GET /api/x_2212197_mygraph/graph/projects/{sysId} */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(new MyGraphProjects().get(service.pathParam(request, 'sysId')));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
