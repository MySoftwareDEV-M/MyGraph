/** GET /api/x_2212197_mygraph/graph/global?layer={layerSysId}&span={1..3}&<filters> */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        response.setBody(service.getGlobalView(
            service.queryParam(request, 'layer'),
            service.queryParam(request, 'span'),
            service.readFilter(request),
            service.queryParam(request, 'project')
        ));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
