/**
 * Predefined filters: layers to show, and per element kind the allowed types and
 * tags. Every value is a list of sys_ids; an empty list means "no restriction".
 * Within one list the values are OR-ed, the lists are AND-ed. The same keys are
 * used in the page URL and as query parameters of /global and /layer.
 */

export const FILTER_KEYS = [
    'layers',
    'node_types',
    'node_tags',
    'entry_types',
    'entry_tags',
    'link_types',
    'link_tags',
] as const

export type FilterKey = (typeof FILTER_KEYS)[number]

export type GraphFilter = Record<FilterKey, string[]>

export const EMPTY_FILTER: GraphFilter = {
    layers: [],
    node_types: [],
    node_tags: [],
    entry_types: [],
    entry_tags: [],
    link_types: [],
    link_tags: [],
}

const SYS_ID = /^[0-9a-f]{32}$/

/** Reads the filter from URL search parameters, ignoring anything that is not a sys_id. */
export function readFilter(params: URLSearchParams): GraphFilter {
    const result = { ...EMPTY_FILTER }
    FILTER_KEYS.forEach(key => {
        result[key] = (params.get(key) || '')
            .split(',')
            .map(value => value.trim())
            .filter(value => SYS_ID.test(value))
    })
    return result
}

/** Writes the filter into URL search parameters; empty lists are removed. */
export function writeFilter(params: URLSearchParams, filter: GraphFilter): void {
    FILTER_KEYS.forEach(key => {
        if (filter[key].length > 0) params.set(key, filter[key].join(','))
        else params.delete(key)
    })
}

/** Query string fragment ("&key=a,b...") for the REST calls; stable, usable as effect dependency. */
export function filterQuery(filter: GraphFilter): string {
    return FILTER_KEYS.filter(key => filter[key].length > 0)
        .map(key => `&${key}=${encodeURIComponent(filter[key].join(','))}`)
        .join('')
}

/** Number of filter fields with at least one value. */
export const activeFilterCount = (filter: GraphFilter): number =>
    FILTER_KEYS.filter(key => filter[key].length > 0).length
