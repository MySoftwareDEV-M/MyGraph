/** POST /api/x_2212197_mygraph/graph/links — body { a, b, type } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        var body = service.readBody(request);
        response.setBody(service.createLink(body.a, body.b, body.type));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
