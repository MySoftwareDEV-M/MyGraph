/** GET /api/x_2212197_mygraph/graph/layer/{layerSysId}?<filters> */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(service.getLayerView(
            service.pathParam(request, 'layerSysId'),
            service.readFilter(request),
            service.queryParam(request, 'project')
        ));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
