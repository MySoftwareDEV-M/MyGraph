/** GET /api/x_2212197_mygraph/graph/projects */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(new MyGraphProjects().list());
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
