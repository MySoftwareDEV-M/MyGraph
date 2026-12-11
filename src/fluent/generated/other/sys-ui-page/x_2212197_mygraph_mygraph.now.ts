import '@servicenow/sdk/global'
import { UiPage } from '@servicenow/sdk/core'
import htmlFile from '../../../../client/index.html'

UiPage({
    $id: Now.ID['e2ec3a9cb731449a9e71eab824bd2d7b'],
    endpoint: 'x_2212197_mygraph_mygraph.do',
    description:
        'MyGraph: Global View (up to three layers, nodes collapsed) and Layer View (one layer, nodes expanded, editable) with a details and actions panel.',
    category: 'general',
    direct: false,
    html: htmlFile,
    clientScript: '',
    processingScript: '',
})
