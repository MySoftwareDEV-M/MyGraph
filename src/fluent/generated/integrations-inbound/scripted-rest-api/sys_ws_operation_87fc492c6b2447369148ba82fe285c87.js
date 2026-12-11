/** POST /api/x_2212197_mygraph/graph/tags — body { name, color? } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        var body = service.readBody(request);
        response.setBody(service.createTag(body.name, body.color));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
