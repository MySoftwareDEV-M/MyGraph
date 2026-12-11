/** GET /api/x_2212197_mygraph/graph/layer/{layerSysId} */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(service.getLayerView(service.pathParam(request, 'layerSysId')));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
