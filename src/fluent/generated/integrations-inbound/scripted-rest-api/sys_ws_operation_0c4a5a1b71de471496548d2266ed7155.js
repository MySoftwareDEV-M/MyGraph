/** POST /api/x_2212197_mygraph/graph/bulk/tags — body { elements: [sysId], tags: [sysId], mode: 'add' | 'remove' } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        var body = service.readBody(request);
        response.setBody(service.bulkTags(body.elements, body.tags, body.mode));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
