/** GET /api/x_2212197_mygraph/graph/element/{sysId} */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(service.getElement(service.pathParam(request, 'sysId'), service.queryParam(request, 'project')));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
