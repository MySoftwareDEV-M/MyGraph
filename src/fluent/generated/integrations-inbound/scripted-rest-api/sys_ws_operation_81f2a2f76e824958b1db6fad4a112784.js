/** GET /api/x_2212197_mygraph/graph/tags */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(service.getTags());
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
