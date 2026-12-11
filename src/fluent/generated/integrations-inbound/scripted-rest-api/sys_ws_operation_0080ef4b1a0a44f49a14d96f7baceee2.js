/** GET /api/x_2212197_mygraph/graph/layers */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(service.getLayers());
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
