/** GET /api/x_2212197_mygraph/graph/types */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(new MyGraphTypes().listAll());
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
