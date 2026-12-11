import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@servicenow/react-components/Button'
import { Heading } from '@servicenow/react-components/Heading'
import { Loader } from '@servicenow/react-components/Loader'
import { Select, SelectSelectedItemSet } from '@servicenow/react-components/Select'
import Panel from './components/Panel'
import ConfirmDialog, { ConfirmRequest } from './components/ConfirmDialog'
import DetailPanel from './components/DetailPanel'
import ErrorStack from './components/ErrorStack'
import FilterBar from './components/FilterBar'
import GlobalToolbar from './components/GlobalToolbar'
import GlobalView from './components/GlobalView'
import LayerLinksToolbar from './components/LayerToolbar'
import LayerView from './components/LayerView'
import { useErrors } from './hooks/useErrors'
import { useGlobalViewport } from './hooks/useGlobalViewport'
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
    TypesData,
    kindOfClass,
} from './services/types'
import { applyClick, idsOfKind } from './utils/selection'
import { activeFilterCount, filterQuery } from './utils/filter'
import { buildTypeIndex } from './utils/typeStyles'

const PANE_ITEMS = [
    { id: 'both', label: 'Both views' },
    { id: 'global', label: 'Global View only' },
    { id: 'layer', label: 'Layer View only' },
]

export default function App() {
    const { notices, notify, notifyError, dismiss } = useErrors()
    const { route, navigate } = useRoute()
    const [selection, setSelection] = useState<Selected[]>([])
    const [tags, setTags] = useState<Tag[]>([])
    const [typesData, setTypesData] = useState<TypesData | null>(null)
    const [newLinkType, setNewLinkType] = useState('')
    const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null)
    // Incremented by the Reload button: reloads types, tags, layers, both views and the details.
    const [reloadKey, setReloadKey] = useState(0)
    // Collapsed parent entries (entry sys_id -> true); kept while the page is open.
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
    const toggleCollapse = useCallback((entrySysId: string) => {
        setCollapsed(current => {
            const next = { ...current }
            if (next[entrySysId]) delete next[entrySysId]
            else next[entrySysId] = true
            return next
        })
    }, [])
    const canvas = useViewport()
    const globalViewport = useGlobalViewport()

    const {
        layers,
        layersLoading,
        globalData,
        globalLoading,
        layerData,
        layerLoading,
        reloadGlobal,
        reloadBoth,
        reloadLayers,
    } = useGraphData(route.start, route.span, route.layer, filterQuery(route.filter), notifyError)

    const filterCount = activeFilterCount(route.filter)
    const [showFilters, setShowFilters] = useState(filterCount > 0)

    // Layers left after the layer filter; pickers and the defaults below use these.
    const visibleLayers = useMemo(() => {
        if (route.filter.layers.length === 0) return layers
        return layers.filter(layer => route.filter.layers.indexOf(layer.sys_id) !== -1)
    }, [layers, route.filter.layers])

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
    }, [loadTags, reloadKey])

    // Types and their styling change rarely: loaded per page load and on Reload.
    useEffect(() => {
        api.getTypes().then(setTypesData).catch(notifyError)
    }, [notifyError, reloadKey])

    const reloadAll = useCallback(() => {
        setReloadKey(current => current + 1)
        reloadLayers()
        reloadBoth()
    }, [reloadLayers, reloadBoth])

    const types = useMemo(() => buildTypeIndex(typesData), [typesData])

    // Preselect the default link type once the types are known.
    useEffect(() => {
        if (!newLinkType && types.defaultLink) setNewLinkType(types.defaultLink)
    }, [types.defaultLink, newLinkType])

    // Pick sensible defaults as soon as the layer list is known, and move off
    // layers that the layer filter hides (to the next visible layer by order).
    useEffect(() => {
        if (visibleLayers.length === 0) return
        const pick = (sysId: string) => {
            if (visibleLayers.some(layer => layer.sys_id === sysId)) return sysId
            const current = layers.filter(layer => layer.sys_id === sysId)[0]
            const next = current
                ? visibleLayers.filter(layer => layer.order >= current.order)[0]
                : undefined
            return (next || visibleLayers[0]).sys_id
        }
        const start = pick(route.start)
        const layer = route.layer ? pick(route.layer) : start
        if (start !== route.start || layer !== route.layer) {
            navigate({ start, layer }, true)
        }
    }, [layers, visibleLayers, route.start, route.layer, navigate])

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
            api.createLink(a, b, newLinkType || undefined)
                .then(link => {
                    notify(`Link "${link.name}" created.`, 'positive')
                    reloadBoth()
                })
                .catch(notifyError)
        },
        [newLinkType, notify, notifyError, reloadBoth],
    )

    const handleReassignLink = useCallback(
        (linkSysId: string, end: 'a' | 'b', target: string) => {
            api.updateLink(linkSysId, end === 'a' ? { a: target } : { b: target })
                .then(link => {
                    notify(`Link "${link.name}" reassigned.`, 'positive')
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
            title: ids.length === 1 ? 'Delete link' : 'Delete links',
            message: `Permanently delete ${ids.length} link(s)? This cannot be undone.`,
            confirmLabel: 'Delete',
            destructive: true,
            run: () => {
                Promise.all(ids.map(id => api.deleteLink(id)))
                    .then(() => {
                        notify(`${ids.length} link(s) deleted.`, 'positive')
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
                        notify(mode === 'add' ? 'Tags added.' : 'Tags removed.', 'positive')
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
                        notify('Layer assigned.', 'positive')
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
                    notify(`Tag "${tag.name}" is now available.`, 'positive')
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
    const allFiltered = !layersLoading && !empty && visibleLayers.length === 0

    return (
        <div className={`mg-app mg-app--${route.pane}`}>
            <header className="mg-app__head">
                <Heading label="MyGraph" level={1} variant="header-primary" hasNoMargin />
                <div className="mg-app__filter-toggle">
                    <Button
                        label="Reload"
                        size="sm"
                        variant="secondary"
                        icon="arrow-clockwise-outline"
                        tooltipContent="Reload all data from the instance"
                        disabled={layersLoading || globalLoading || layerLoading}
                        onClicked={reloadAll}
                    />

                    <Button
                        label={filterCount > 0 ? `Filters (${filterCount})` : 'Filters'}
                        size="sm"
                        variant={filterCount > 0 ? 'primary' : 'secondary'}
                        icon={showFilters ? 'filter-hide-outline' : 'filter-outline'}
                        configAria={{ 'aria-expanded': showFilters }}
                        onClicked={() => setShowFilters(current => !current)}
                    />
                </div>
                <div className="mg-app__pane-select">
                    <Select
                        label="View"
                        size="sm"
                        items={PANE_ITEMS}
                        selectedItem={route.pane}
                        onSelectedItemSet={handlePaneSet}
                        configAria={{ trigger: { 'aria-label': 'Visible views' } }}
                    />
                </div>
            </header>

            {showFilters ? (
                <FilterBar
                    filter={route.filter}
                    layers={layers}
                    tags={tags}
                    types={types}
                    onChange={filter => navigate({ filter })}
                />
            ) : null}

            <ErrorStack notices={notices} onDismiss={dismiss} />

            {layersLoading ? (
                <div className="mg-app__loading">
                    <Loader label="Loading layers…" announceLabel />
                </div>
            ) : null}

            {empty ? (
                <div className="mg-empty" role="status">
                    <Heading
                        label="No layers yet"
                        level={2}
                        variant="title-primary"
                    />
                    <p className="mg-muted">
                        As soon as layers and nodes exist, the Global View and the Layer View
                        appear here.
                    </p>
                </div>
            ) : null}

            {allFiltered ? (
                <div className="mg-empty" role="status">
                    <Heading label="All layers are filtered out" level={2} variant="title-primary" />
                    <p className="mg-muted">Select at least one layer in the layer filter.</p>
                </div>
            ) : null}

            {!empty && !allFiltered && !layersLoading ? (
                <main className="mg-app__main">
                    {showGlobal ? (
                        <Panel
                            title="Global View"
                            hint="Overview of up to three layers, nodes collapsed, positions read-only. Mouse wheel zooms all layers; drag inside a layer to move its section."
                            loading={globalLoading}
                            toolbar={
                                <GlobalToolbar
                                    layers={visibleLayers}
                                    startLayer={route.start}
                                    span={route.span}
                                    onStartLayerChange={start => navigate({ start })}
                                    onSpanChange={span => navigate({ span })}
                                    onZoomIn={() => globalViewport.zoom(1.2)}
                                    onZoomOut={() => globalViewport.zoom(1 / 1.2)}
                                    onZoomReset={globalViewport.reset}
                                />
                            }
                        >
                            {globalData && globalData.nodes.length > 0 ? (
                                <GlobalView
                                    data={globalData}
                                    selection={selection}
                                    types={types}
                                    viewport={globalViewport}
                                    onSelectNode={handleGlobalNodeClick}
                                    onJumpToStub={handleGlobalStub}
                                />
                            ) : globalData ? (
                                <p className="mg-muted" role="status">
                                    There are no nodes in this layer window yet.
                                </p>
                            ) : null}
                        </Panel>
                    ) : null}

                    {showLayer ? (
                        <Panel
                            title="Layer View"
                            hint="Workspace for one layer: nodes expanded, drag, links, zoom and pan."
                            loading={layerLoading}
                            toolbar={
                                <LayerLinksToolbar
                                    layers={visibleLayers}
                                    layerId={route.layer}
                                    linkTypes={types.linkList}
                                    newLinkType={newLinkType}
                                    onNewLinkTypeChange={setNewLinkType}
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
                                    types={types}
                                    canvas={canvas}
                                    onSelectionChange={setSelection}
                                    onPersistPositions={handlePositions}
                                    onCreateLink={handleCreateLink}
                                    onReassignLink={handleReassignLink}
                                    onJumpToStub={handleLayerStub}
                                    onDeleteRequest={handleDeleteLinks}
                                    collapsed={collapsed}
                                    onToggleCollapse={toggleCollapse}
                                />
                            ) : layerData ? (
                                <p className="mg-muted" role="status">
                                    No nodes in this layer yet.
                                </p>
                            ) : null}
                        </Panel>
                    ) : null}

                    <Panel
                        title="Details and actions"
                        scroll
                        hint={
                            selection.length > 1
                                ? `${selection.length} elements selected`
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
                            reloadKey={reloadKey}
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
