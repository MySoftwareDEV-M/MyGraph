/** PATCH /api/x_2212197_mygraph/graph/links/{sysId} — body { a?, b? } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        var body = service.readBody(request);
        response.setBody(service.updateLink(service.pathParam(request, 'sysId'), body));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
