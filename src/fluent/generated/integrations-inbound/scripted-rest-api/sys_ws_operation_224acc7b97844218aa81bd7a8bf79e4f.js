/** POST /api/x_2212197_mygraph/graph/bulk/layer — body { nodes: [sysId], layer: layerSysId } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        var body = service.readBody(request);
        response.setBody(service.bulkLayer(body.nodes, body.layer));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
