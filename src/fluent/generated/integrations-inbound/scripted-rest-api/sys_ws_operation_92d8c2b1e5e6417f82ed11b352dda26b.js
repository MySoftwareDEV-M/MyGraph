/** POST /api/x_2212197_mygraph/graph/nodes/positions — body { positions: [ { sys_id, pos_x, pos_y } ] } */
(function process(request, response) {
    var service = new MyGraphService();
    try {
        var body = service.readBody(request);
        response.setBody(service.updateNodePositions(body.positions));
    } catch (e) {
        service.writeError(response, e);
    }
})(request, response);
