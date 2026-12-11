import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../services/api'
import {
    PositionUpdate,
    ProjectConfig,
    ProjectData,
    ProjectSave,
    ProjectSummary,
} from '../services/types'
import { EMPTY_FILTER, GraphFilter, readFilter, writeFilter } from '../utils/filter'
import { Pane, Route } from './useRoute'
import { Viewport } from './useViewport'

interface GlobalState {
    scale: number
    pans: Record<string, { tx: number; ty: number }>
}

interface Options {
    route: Route
    navigate: (next: Partial<Route>, replace?: boolean) => void
    layerViewport: Viewport
    setLayerViewport: (next: Viewport | undefined) => void
    globalViewport: GlobalState
    setGlobalViewport: (next: GlobalState | undefined) => void
    /** True while the layer list is loading; the saved snapshot waits for it. */
    layersLoading: boolean
    reloadKey: number
    onError: (error: unknown) => void
}

const round = (value: number) => Math.round(value * 100) / 100

/** Normalised view configuration; equal states give equal JSON strings. */
function buildConfig(route: Route, layer: Viewport, global: GlobalState): ProjectConfig {
    const pans: Record<string, { tx: number; ty: number }> = {}
    Object.keys(global.pans)
        .sort()
        .forEach(key => {
            pans[key] = { tx: round(global.pans[key].tx), ty: round(global.pans[key].ty) }
        })
    const params = new URLSearchParams()
    writeFilter(params, route.filter)
    return {
        start: route.start,
        layer: route.layer,
        span: route.span,
        pane: route.pane,
        filter: readFilter(params),
        layerViewport: { scale: round(layer.scale), tx: round(layer.tx), ty: round(layer.ty) },
        globalViewport: { scale: round(global.scale), pans },
    }
}

const collapsedKey = (collapsed: Record<string, boolean>) => Object.keys(collapsed).sort().join(',')

/**
 * The active project: which one is shown, its saved state, and the unsaved
 * changes (view configuration, node positions, collapsed entries). Nothing is
 * written until save() or saveAs() is called.
 */
export function useProject(options: Options) {
    const {
        route,
        navigate,
        layerViewport,
        setLayerViewport,
        globalViewport,
        setGlobalViewport,
        layersLoading,
        reloadKey,
        onError,
    } = options

    const [projects, setProjects] = useState<ProjectSummary[]>([])
    const [projectsLoaded, setProjectsLoaded] = useState(false)
    const [canWrite, setCanWrite] = useState(false)
    const [project, setProject] = useState<ProjectData | null>(null)
    const [pending, setPending] = useState<Record<string, PositionUpdate>>({})
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
    const [saved, setSaved] = useState<{ config: string; collapsed: string } | null>(null)
    const [needsSnapshot, setNeedsSnapshot] = useState(false)
    const [saving, setSaving] = useState(false)

    // A URL that already carries a view (e.g. after reload) wins over the saved
    // configuration on the first load; switching projects always applies it.
    const applyRouteRef = useRef(!new URLSearchParams(window.location.search).has('layer'))

    const config = useMemo(
        () => buildConfig(route, layerViewport, globalViewport),
        [route, layerViewport, globalViewport],
    )
    const configString = JSON.stringify(config)
    const configRef = useRef(configString)
    configRef.current = configString
    const collapsedRef = useRef(collapsed)
    collapsedRef.current = collapsed

    // Project list
    useEffect(() => {
        let cancelled = false
        api.getProjects()
            .then(result => {
                if (cancelled) return
                setProjects(result.projects || [])
                setCanWrite(!!result.can_write)
                setProjectsLoaded(true)
            })
            .catch(error => {
                if (!cancelled) {
                    setProjectsLoaded(true)
                    onError(error)
                }
            })
        return () => {
            cancelled = true
        }
    }, [reloadKey, onError])

    // Without a (known) project in the URL: open "Default" or the first project.
    useEffect(() => {
        if (!projectsLoaded || projects.length === 0) return
        if (projects.some(item => item.sys_id === route.project)) return
        const fallback = projects.filter(item => item.name === 'Default')[0] || projects[0]
        navigate({ project: fallback.sys_id }, true)
    }, [projectsLoaded, projects, route.project, navigate])

    // Load and apply the project (not on Reload: unsaved changes stay)
    useEffect(() => {
        if (!route.project) {
            setProject(null)
            return undefined
        }
        let cancelled = false
        api.getProject(route.project)
            .then(result => {
                if (cancelled) return
                const saved = result.config || {}
                setProject(result)
                setPending({})
                const nextCollapsed: Record<string, boolean> = {}
                ;(result.collapsed || []).forEach(id => {
                    nextCollapsed[id] = true
                })
                setCollapsed(nextCollapsed)
                setLayerViewport(saved.layerViewport)
                setGlobalViewport(saved.globalViewport)
                if (applyRouteRef.current) {
                    const next: Partial<Route> = {}
                    if (saved.start) next.start = saved.start
                    if (saved.layer) next.layer = saved.layer
                    if (saved.span) next.span = saved.span
                    if (saved.pane) next.pane = saved.pane as Pane
                    next.filter = { ...EMPTY_FILTER, ...((saved.filter || {}) as Partial<GraphFilter>) }
                    navigate(next, true)
                }
                applyRouteRef.current = true
                setNeedsSnapshot(true)
            })
            .catch(onError)
        return () => {
            cancelled = true
        }
    }, [route.project, navigate, setLayerViewport, setGlobalViewport, onError])

    // Take the "saved" snapshot once the applied state has settled (layer defaults
    // and the applied route are in place), so a freshly opened project is clean.
    useEffect(() => {
        if (!needsSnapshot || layersLoading) return undefined
        const timer = window.setTimeout(() => {
            setSaved({ config: configRef.current, collapsed: collapsedKey(collapsedRef.current) })
            setNeedsSnapshot(false)
        }, 150)
        return () => window.clearTimeout(timer)
    }, [needsSnapshot, layersLoading, configString])

    const dirty =
        !!project &&
        !!saved &&
        !needsSnapshot &&
        (Object.keys(pending).length > 0 ||
            saved.config !== configString ||
            saved.collapsed !== collapsedKey(collapsed))

    // Warn before leaving the page with unsaved changes.
    useEffect(() => {
        if (!dirty) return undefined
        const warn = (event: BeforeUnloadEvent) => {
            event.preventDefault()
            event.returnValue = ''
        }
        window.addEventListener('beforeunload', warn)
        return () => window.removeEventListener('beforeunload', warn)
    }, [dirty])

    const movePositions = useCallback((updates: PositionUpdate[]) => {
        setPending(current => {
            const next = { ...current }
            updates.forEach(update => {
                next[update.sys_id] = update
            })
            return next
        })
    }, [])

    const toggleCollapse = useCallback((entrySysId: string) => {
        setCollapsed(current => {
            const next = { ...current }
            if (next[entrySysId]) delete next[entrySysId]
            else next[entrySysId] = true
            return next
        })
    }, [])

    /** Body for save / save as: unsaved positions plus nodes the server placed automatically. */
    const buildSave = useCallback(
        (autoPlaced: PositionUpdate[]): ProjectSave => {
            const positions: Record<string, PositionUpdate> = {}
            autoPlaced.forEach(item => {
                positions[item.sys_id] = item
            })
            Object.keys(pending).forEach(key => {
                positions[key] = pending[key]
            })
            return {
                config,
                positions: Object.keys(positions).map(key => positions[key]),
                collapsed: Object.keys(collapsed),
            }
        },
        [config, pending, collapsed],
    )

    const afterSave = useCallback(
        (result: ProjectData) => {
            setProject(result)
            setPending({})
            setSaved({ config: configRef.current, collapsed: collapsedKey(collapsedRef.current) })
        },
        [],
    )

    const save = useCallback(
        (autoPlaced: PositionUpdate[]) => {
            if (!project) return Promise.resolve(false)
            setSaving(true)
            return api
                .saveProject(project.sys_id, buildSave(autoPlaced))
                .then(result => {
                    afterSave(result)
                    return true
                })
                .catch(error => {
                    onError(error)
                    return false
                })
                .then(ok => {
                    setSaving(false)
                    return ok
                })
        },
        [project, buildSave, afterSave, onError],
    )

    const saveAs = useCallback(
        (name: string, autoPlaced: PositionUpdate[]) => {
            setSaving(true)
            return api
                .createProject({
                    ...buildSave(autoPlaced),
                    name,
                    copy_from: project ? project.sys_id : undefined,
                })
                .then(result => {
                    setProjects(current =>
                        current
                            .concat([{ sys_id: result.sys_id, name: result.name, description: result.description }])
                            .sort((a, b) => a.name.localeCompare(b.name)),
                    )
                    // The new project already holds the current state: keep it on screen.
                    applyRouteRef.current = false
                    afterSave(result)
                    navigate({ project: result.sys_id }, false)
                    return true
                })
                .catch(error => {
                    onError(error)
                    return false
                })
                .then(ok => {
                    setSaving(false)
                    return ok
                })
        },
        [project, buildSave, afterSave, navigate, onError],
    )

    const switchProject = useCallback(
        (projectSysId: string) => {
            if (projectSysId === route.project) return
            applyRouteRef.current = true
            navigate({ project: projectSysId })
        },
        [route.project, navigate],
    )

    return {
        projects,
        projectsLoaded,
        canWrite,
        project,
        pending,
        collapsed,
        dirty,
        saving,
        movePositions,
        toggleCollapse,
        save,
        saveAs,
        switchProject,
    }
}
