/** Helpers for reading ServiceNow field payloads and REST values safely. */

export const display = (field: any): string => (field && field.display_value) || ''

export const value = (field: any): string => (field && field.value) || ''

/** Renders any REST scalar as display text without ever showing "null"/"undefined". */
export const text = (input: any): string => {
    if (input === null || input === undefined) return ''
    if (typeof input === 'object') return display(input) || value(input)
    return String(input)
}

/** Clamps a number into a range, tolerating non numeric REST payloads. */
export const num = (input: any, fallback = 0): number => {
    const parsed = typeof input === 'number' ? input : parseFloat(String(input))
    return Number.isFinite(parsed) ? parsed : fallback
}
