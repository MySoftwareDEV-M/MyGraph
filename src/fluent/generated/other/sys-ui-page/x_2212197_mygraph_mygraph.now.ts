import '@servicenow/sdk/global'
import { UiPage } from '@servicenow/sdk/core'
import htmlFile from '../../../../client/index.html'

UiPage({
    $id: Now.ID['e2ec3a9cb731449a9e71eab824bd2d7b'],
    endpoint: 'x_2212197_mygraph_mygraph.do',
    description:
        'MyGraph: Global View (bis zu drei Ebenen, Nodes eingeklappt) und Layer View (eine Ebene, Nodes aufgeklappt, editierbar) mit Detail- und Aktions-Panel.',
    category: 'general',
    direct: false,
    html: htmlFile,
    clientScript: '',
    processingScript: '',
})
