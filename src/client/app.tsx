import React, { useCallback, useEffect, useState } from 'react'
import { Heading } from '@servicenow/react-components/Heading'
import { Loader } from '@servicenow/react-components/Loader'
import { Select, SelectSelectedItemSet } from '@servicenow/react-components/Select'
import Panel from './components/Panel'
import ConfirmDialog, { ConfirmRequest } from './components/ConfirmDialog'
import DetailPanel from './components/DetailPanel'
import ErrorStack from './components/ErrorStack'
import GlobalToolbar from './components/GlobalToolbar'
import GlobalView from './components/GlobalView'
import LayerLinksToolbar from './components/LayerToolbar'
import LayerView from './components/LayerView'
import { useErrors } from './hooks/useErrors'
import { useGraphData } from './hooks/useGraphData'
import { usePositionSaver } from './hooks/usePositionSaver'
import { Pane, useRoute } from './hooks/useRoute'
import { useViewport } from './hooks/useViewport'
import { api } from './services/api'
import {
    GlobalStub,
    LayerStub,
    PositionUpdate,
    Selected,
    Tag,
    kindOfClass,
} from './services/types'
import { applyClick, idsOfKind } from './utils/selection'

const PANE_ITEMS = [
    { id: 'both', label: 'Beide Ansichten' },
    { id: 'global', label: 'Nur Global View' },
    { id: 'layer', label: 'Nur Layer View' },
]

export default function App() {
    const { notices, notify, notifyError, dismiss } = useErrors()
    const { route, navigate } = useRoute()
    const [selection, setSelection] = useState<Selected[]>([])
    const [tags, setTags] = useState<Tag[]>([])
    const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null)
    const canvas = useViewport()

    const {
        layers,
        layersLoading,
        globalData,
        globalLoading,
        layerData,
        layerLoading,
        reloadGlobal,
        reloadBoth,
    } = useGraphData(route.start, route.span, route.layer, notifyError)

    const { queue } = usePositionSaver(notifyError, reloadGlobal)

    useEffect(() => {
        document.title = 'MyGraph'
    }, [])

    const loadTags = useCallback(() => {
        api.getTags()
            .then(result => setTags((result && result.tags) || []))
            .catch(notifyError)
    }, [notifyError])

    useEffect(() => {
        loadTags()
    }, [loadTags])

    // Pick sensible defaults as soon as the layer list is known.
    useEffect(() => {
        if (layers.length === 0) return
        const known = (sysId: string) => layers.some(layer => layer.sys_id === sysId)
        const start = known(route.start) ? route.start : layers[0].sys_id
        const layer = known(route.layer) ? route.layer : start
        if (start !== route.start || layer !== route.layer) {
            navigate({ start, layer }, true)
        }
    }, [layers, route.start, route.layer, navigate])

    const jumpToElement = useCallback(
        (targetLayer: string, targetElement: string, targetClass?: string) => {
            const insideWindow = globalData
                ? globalData.layers.some(layer => layer.sys_id === targetLayer)
                : false
            navigate(insideWindow ? { layer: targetLayer } : { layer: targetLayer, start: targetLayer })
            if (!targetElement) return
            if (targetClass) {
                setSelection([{ sysId: targetElement, kind: kindOfClass(targetClass) }])
                return
            }
            api.getElement(targetElement)
                .then(detail => setSelection([{ sysId: targetElement, kind: detail.type }]))
                .catch(notifyError)
        },
        [globalData, navigate, notifyError],
    )

    const handleGlobalNodeClick = useCallback(
        (nodeSysId: string, additive: boolean) => {
            setSelection(current =>
                applyClick(current, { sysId: nodeSysId, kind: 'node' }, additive),
            )
            if (additive || !globalData) return
            const node = globalData.nodes.filter(item => item.sys_id === nodeSysId)[0]
            if (node && node.layer !== route.layer) navigate({ layer: node.layer })
        },
        [globalData, navigate, route.layer],
    )

    const handleGlobalStub = useCallback(
        (stub: GlobalStub) => jumpToElement(stub.target_layer, stub.target_element),
        [jumpToElement],
    )

    const handleLayerStub = useCallback(
        (stub: LayerStub) =>
            jumpToElement(stub.target_layer, stub.target_element, stub.target_class),
        [jumpToElement],
    )

    const handlePositions = useCallback(
        (updates: PositionUpdate[]) => queue(updates),
        [queue],
    )

    const handleCreateLink = useCallback(
        (a: string, b: string) => {
            api.createLink(a, b)
                .then(link => {
                    notify(`Link "${link.name}" angelegt.`, 'positive')
                    reloadBoth()
                })
                .catch(notifyError)
        },
        [notify, notifyError, reloadBoth],
    )

    const handleReassignLink = useCallback(
        (linkSysId: string, end: 'a' | 'b', target: string) => {
            api.updateLink(linkSysId, end === 'a' ? { a: target } : { b: target })
                .then(link => {
                    notify(`Link "${link.name}" neu zugeordnet.`, 'positive')
                    reloadBoth()
                })
                .catch(notifyError)
        },
        [notify, notifyError, reloadBoth],
    )

    const handleDeleteLinks = useCallback(() => {
        const ids = idsOfKind(selection, 'link')
        if (ids.length === 0) return
        setConfirmRequest({
            title: ids.length === 1 ? 'Link löschen' : 'Links löschen',
            message: `${ids.length} Verbindung(en) endgültig löschen? Es gibt kein Undo.`,
            confirmLabel: 'Löschen',
            destructive: true,
            run: () => {
                Promise.all(ids.map(id => api.deleteLink(id)))
                    .then(() => {
                        notify(`${ids.length} Verbindung(en) gelöscht.`, 'positive')
                        setSelection(current =>
                            current.filter(item => ids.indexOf(item.sysId) === -1),
                        )
                        reloadBoth()
                    })
                    .catch(notifyError)
            },
        })
    }, [selection, notify, notifyError, reloadBoth])

    const handleBulkTags = useCallback(
        (elements: string[], tagIds: string[], mode: 'add' | 'remove') => {
            api.bulkTags(elements, tagIds, mode)
                .then(result => {
                    if (result && result.errors && result.errors.length > 0) {
                        notify(result.errors.join(' '), 'warning')
                    } else {
                        notify(mode === 'add' ? 'Tags gesetzt.' : 'Tags entfernt.', 'positive')
                    }
                })
                .catch(notifyError)
        },
        [notify, notifyError],
    )

    const handleBulkLayer = useCallback(
        (nodes: string[], layer: string) => {
            api.bulkLayer(nodes, layer)
                .then(result => {
                    if (result && result.errors && result.errors.length > 0) {
                        notify(result.errors.join(' '), 'warning')
                    } else {
                        notify('Ebene zugewiesen.', 'positive')
                    }
                    reloadBoth()
                })
                .catch(notifyError)
        },
        [notify, notifyError, reloadBoth],
    )

    const handleCreateTag = useCallback(
        (name: string) => {
            api.createTag(name)
                .then(tag => {
                    notify(`Tag "${tag.name}" steht zur Verfügung.`, 'positive')
                    loadTags()
                })
                .catch(notifyError)
        },
        [loadTags, notify, notifyError],
    )

    const handlePaneSet = useCallback<SelectSelectedItemSet>(
        event => navigate({ pane: String(event.detail.payload.value) as Pane }),
        [navigate],
    )

    const zoomCentre = () => ({ x: 320, y: 220 })
    const showGlobal = route.pane !== 'layer'
    const showLayer = route.pane !== 'global'
    const empty = !layersLoading && layers.length === 0

    return (
        <div className={`mg-app mg-app--${route.pane}`}>
            <header className="mg-app__head">
                <Heading label="MyGraph" level={1} variant="header-primary" hasNoMargin />
                <div className="mg-app__pane-select">
                    <Select
                        label="Ansicht"
                        size="sm"
                        items={PANE_ITEMS}
                        selectedItem={route.pane}
                        onSelectedItemSet={handlePaneSet}
                        configAria={{ trigger: { 'aria-label': 'Sichtbare Ansichten' } }}
                    />
                </div>
            </header>

            <ErrorStack notices={notices} onDismiss={dismiss} />

            {layersLoading ? (
                <div className="mg-app__loading">
                    <Loader label="Ebenen werden geladen…" announceLabel />
                </div>
            ) : null}

            {empty ? (
                <div className="mg-empty" role="status">
                    <Heading
                        label="Noch keine Ebenen vorhanden"
                        level={2}
                        variant="title-primary"
                    />
                    <p className="mg-muted">
                        Sobald Ebenen und Nodes angelegt sind, erscheinen hier die Global View und
                        die Layer View.
                    </p>
                </div>
            ) : null}

            {!empty && !layersLoading ? (
                <main className="mg-app__main">
                    {showGlobal ? (
                        <Panel
                            title="Global View"
                            hint="Überblick über bis zu drei Ebenen, Nodes eingeklappt, keine Positionsänderung."
                            loading={globalLoading}
                            scroll
                            toolbar={
                                <GlobalToolbar
                                    layers={layers}
                                    startLayer={route.start}
                                    span={route.span}
                                    onStartLayerChange={start => navigate({ start })}
                                    onSpanChange={span => navigate({ span })}
                                />
                            }
                        >
                            {globalData && globalData.nodes.length > 0 ? (
                                <GlobalView
                                    data={globalData}
                                    selection={selection}
                                    onSelectNode={handleGlobalNodeClick}
                                    onJumpToStub={handleGlobalStub}
                                />
                            ) : globalData ? (
                                <p className="mg-muted" role="status">
                                    In diesem Ebenen-Fenster gibt es noch keine Nodes.
                                </p>
                            ) : null}
                        </Panel>
                    ) : null}

                    {showLayer ? (
                        <Panel
                            title="Layer View"
                            hint="Arbeitsbereich einer Ebene: Nodes aufgeklappt, Drag, Links, Zoom und Pan."
                            loading={layerLoading}
                            toolbar={
                                <LayerLinksToolbar
                                    layers={layers}
                                    layerId={route.layer}
                                    selectedLinkCount={idsOfKind(selection, 'link').length}
                                    onLayerChange={layer => navigate({ layer })}
                                    onZoomIn={() => {
                                        const centre = zoomCentre()
                                        canvas.zoomAt(1.2, centre.x, centre.y)
                                    }}
                                    onZoomOut={() => {
                                        const centre = zoomCentre()
                                        canvas.zoomAt(1 / 1.2, centre.x, centre.y)
                                    }}
                                    onZoomReset={canvas.reset}
                                    onDeleteLinks={handleDeleteLinks}
                                />
                            }
                        >
                            {layerData && layerData.nodes.length > 0 ? (
                                <LayerView
                                    data={layerData}
                                    selection={selection}
                                    canvas={canvas}
                                    onSelectionChange={setSelection}
                                    onPersistPositions={handlePositions}
                                    onCreateLink={handleCreateLink}
                                    onReassignLink={handleReassignLink}
                                    onJumpToStub={handleLayerStub}
                                    onDeleteRequest={handleDeleteLinks}
                                />
                            ) : layerData ? (
                                <p className="mg-muted" role="status">
                                    Noch keine Nodes in dieser Ebene.
                                </p>
                            ) : null}
                        </Panel>
                    ) : null}

                    <Panel
                        title="Details und Aktionen"
                        scroll
                        hint={
                            selection.length > 1
                                ? `${selection.length} Elemente ausgewählt`
                                : undefined
                        }
                    >
                        <DetailPanel
                            selection={selection}
                            layers={layers}
                            tags={tags}
                            onError={notifyError}
                            onRequestConfirm={setConfirmRequest}
                            onBulkTags={handleBulkTags}
                            onBulkLayer={handleBulkLayer}
                            onCreateTag={handleCreateTag}
                        />
                    </Panel>
                </main>
            ) : null}

            <ConfirmDialog
                request={confirmRequest}
                onClose={() => setConfirmRequest(null)}
            />
        </div>
    )
}
