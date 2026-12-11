import { ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['975e9edea606466fb20beef4cc635ba2'],
    name: 'MyGraphService',
    script: Now.include('./sys_script_include_975e9edea606466fb20beef4cc635ba2.server.js'),
    description:
        'Server side data and mutation service of MyGraph: layer list, global view window and layer view (positions from the project), element details, link create/update/delete, bulk tagging, bulk layer assignment and tag CRUD.',
    apiName: 'x_2212197_mygraph.MyGraphService',
    clientCallable: false,
    mobileCallable: false,
    sandboxCallable: false,
    active: true,
})
