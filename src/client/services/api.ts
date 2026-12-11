import {
    ElementDetail,
    GlobalData,
    Layer,
    LayerData,
    ProjectData,
    ProjectSave,
    ProjectSummary,
    Tag,
    TypesData,
} from './types'

const BASE = '/api/x_2212197_mygraph/graph'

export class ApiError extends Error {
    status: number

    constructor(message: string, status: number) {
        super(message)
        this.name = 'ApiError'
        this.status = status
    }
}

const sessionToken = (): string => {
    const token = (window as any).g_ck
    return typeof token === 'string' ? token : ''
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'

    // Writing calls (POST/PATCH/DELETE) fail with 401 without the session token.
    const token = sessionToken()
    if (token) headers['X-UserToken'] = token

    let response: Response
    try {
        response = await fetch(BASE + path, {
            method,
            headers,
            credentials: 'same-origin',
            body: body === undefined ? undefined : JSON.stringify(body),
        })
    } catch (networkError) {
        throw new ApiError('Network error: the service is not reachable.', 0)
    }

    const raw = await response.text()
    let parsed: any = null
    if (raw) {
        try {
            parsed = JSON.parse(raw)
        } catch (parseError) {
            parsed = null
        }
    }
    const payload = parsed && typeof parsed === 'object' && 'result' in parsed ? parsed.result : parsed

    if (!response.ok) {
        const message =
            (payload && payload.error) ||
            (parsed && parsed.error && (parsed.error.message || parsed.error.detail)) ||
            `Request failed (HTTP ${response.status}).`
        throw new ApiError(String(message), response.status)
    }

    return payload as T
}

const projectParam = (project: string) => (project ? `&project=${encodeURIComponent(project)}` : '')

export const api = {
    getLayers: () => request<{ layers: Layer[] }>('/layers'),

    /** filter: query fragment from filterQuery(), e.g. "&node_types=..." or "". */
    getGlobal: (layer: string, span: number, filter = '', project = '') =>
        request<GlobalData>(
            `/global?layer=${encodeURIComponent(layer)}&span=${encodeURIComponent(String(span))}${filter}${projectParam(project)}`,
        ),

    getLayer: (layer: string, filter = '', project = '') =>
        request<LayerData>(`/layer/${encodeURIComponent(layer)}?x=1${filter}${projectParam(project)}`),

    getElement: (sysId: string, project = '') =>
        request<ElementDetail>(`/element/${encodeURIComponent(sysId)}?x=1${projectParam(project)}`),

    getProjects: () => request<{ projects: ProjectSummary[]; can_write: boolean }>('/projects'),

    getProject: (sysId: string) => request<ProjectData>(`/projects/${encodeURIComponent(sysId)}`),

    /** Save as new project: copies positions, collapsed entries and detail fields of copy_from. */
    createProject: (body: ProjectSave & { name: string; copy_from?: string }) =>
        request<ProjectData>('/projects', 'POST', body),

    saveProject: (sysId: string, body: ProjectSave) =>
        request<ProjectData>(`/projects/${encodeURIComponent(sysId)}`, 'PUT', body),

    createLink: (a: string, b: string, type?: string) =>
        request<{ sys_id: string; name: string }>('/links', 'POST', type ? { a, b, type } : { a, b }),

    getTypes: () => request<TypesData>('/types'),

    deleteLink: (sysId: string) => request<{ deleted: boolean }>(`/links/${encodeURIComponent(sysId)}`, 'DELETE'),

    updateLink: (sysId: string, patch: { a?: string; b?: string }) =>
        request<{ sys_id: string; name: string }>(`/links/${encodeURIComponent(sysId)}`, 'PATCH', patch),

    bulkTags: (elements: string[], tags: string[], mode: 'add' | 'remove') =>
        request<{ added?: number; removed?: number; errors: string[] }>('/bulk/tags', 'POST', {
            elements,
            tags,
            mode,
        }),

    bulkLayer: (nodes: string[], layer: string) =>
        request<{ updated: number; errors: string[] }>('/bulk/layer', 'POST', { nodes, layer }),

    getTags: () => request<{ tags: Tag[] }>('/tags'),

    createTag: (name: string, color?: string) => request<Tag>('/tags', 'POST', color ? { name, color } : { name }),
}

export const errorMessage = (error: unknown): string => {
    if (error instanceof ApiError) return error.message
    if (error instanceof Error && error.message) return error.message
    return 'Unknown error.'
}
