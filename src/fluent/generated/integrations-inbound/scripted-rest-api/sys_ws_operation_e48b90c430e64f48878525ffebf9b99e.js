/** DELETE /api/x_2212197_mygraph/graph/links/{sysId} */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(service.deleteLink(service.pathParam(request, 'sysId')));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
