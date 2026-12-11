import React from 'react'
import { ElementKind, EntryType, NodeType, Selected } from '../services/types'
import { Point } from '../utils/anchors'
import { DisplayNode } from '../utils/collapse'
import { HEAD_H, NODE_W, ROW_H, bodyHeight, maxScroll, visibleRows } from '../utils/layout'
import { isSelected } from '../utils/selection'
import { fillClass, join, strokeClasses, textClasses, textInset } from '../utils/typeStyles'
import { ShapeOutline } from './TypeShapes'

interface Props {
    /** React list key; declared because the client build checks props structurally. */
    key?: string
    /** Node with the entry rows left after collapsing. */
    node: DisplayNode
    position: Point
    scroll: number
    selection: Selected[]
    /** Type of the node; undefined keeps the standard look. */
    nodeType: NodeType | undefined
    /** All entry types by sys_id (stable object, shared by all nodes). */
    entryTypes: Record<string, EntryType>
    onElementMouseDown: (event: React.MouseEvent, id: string, kind: ElementKind) => void
    onConnectorMouseDown: (event: React.MouseEvent, id: string, kind: ElementKind) => void
    onSelect: (id: string, kind: ElementKind, additive: boolean) => void
    onScroll: (nodeSysId: string, delta: number) => void
    /** Collapses or expands a parent entry. */
    onToggle: (entrySysId: string) => void
}

/** Indentation per nesting level of an entry row; deeper levels are capped. */
const INDENT = 12
const MAX_INDENT_LEVELS = 6

/**
 * One expanded node: head with the node name plus its entries as rows. Only the
 * rows inside the node's scroll window are rendered, so the cost per node stays
 * bounded no matter how many entries it has.
 */
function LayerNodeShape({
    node,
    position,
    scroll,
    selection,
    nodeType,
    entryTypes,
    onElementMouseDown,
    onConnectorMouseDown,
    onSelect,
    onScroll,
    onToggle,
}: Props) {
    const count = node.entries.length
    const bodyH = bodyHeight(count)
    const overflow = maxScroll(count)
    const clipId = `mg-clip-${node.sys_id}`
    const nodeSelected = isSelected(selection, node.sys_id)
    const bodyTop = position.y + HEAD_H
    const rows = visibleRows(count, scroll)
    // Rows get a toggle column only when the node has nested entries.
    const tree = node.entries.some(entry => entry.has_children || entry.depth > 0)

    const keySelect = (event: React.KeyboardEvent, id: string, kind: ElementKind) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect(id, kind, event.ctrlKey || event.metaKey)
        }
    }

    return (
        <g data-scroll-node={node.sys_id} data-scroll-max={overflow}>
            <defs>
                <clipPath id={clipId}>
                    <rect x={position.x} y={bodyTop} width={NODE_W} height={bodyH} />
                </clipPath>
            </defs>

            {count > 0 ? (
                <rect
                    className="mg-node__body"
                    x={position.x}
                    y={bodyTop}
                    width={NODE_W}
                    height={bodyH}
                />
            ) : null}

            <g
                data-el-id={node.sys_id}
                data-el-kind="node"
                className="mg-focusable mg-draggable"
                role="button"
                tabIndex={0}
                aria-pressed={nodeSelected}
                aria-label={`Node ${node.name}, ${count} Node Entries`}
                onMouseDown={event => onElementMouseDown(event, node.sys_id, 'node')}
                onKeyDown={event => keySelect(event, node.sys_id, 'node')}
            >
                <title>{node.name}</title>
                <ShapeOutline
                    shape={nodeType && nodeType.shape}
                    className={join(
                        'mg-node',
                        strokeClasses(nodeType),
                        fillClass(nodeType),
                        nodeSelected ? 'mg-node--selected' : '',
                    )}
                    x={position.x}
                    y={position.y}
                    width={NODE_W}
                    height={HEAD_H}
                />
                <text
                    className={join('mg-node__title', textClasses(nodeType))}
                    x={position.x + textInset(nodeType && nodeType.shape, HEAD_H)}
                    y={position.y + HEAD_H / 2 + 4}
                >
                    {node.name}
                </text>
            </g>

            <circle
                className="mg-connector"
                cx={position.x + NODE_W - 9}
                cy={position.y + HEAD_H / 2}
                r={5}
                role="button"
                tabIndex={-1}
                aria-label={`Drag a link from node ${node.name}`}
                onMouseDown={event => onConnectorMouseDown(event, node.sys_id, 'node')}
            />

            {count > 0 ? (
                <g
                    className="mg-focusable"
                    role="group"
                    tabIndex={overflow > 0 ? 0 : -1}
                    aria-label={`Node entries of ${node.name}${
                        overflow > 0 ? ', scroll with arrow keys' : ''
                    }`}
                    onKeyDown={event => {
                        if (overflow <= 0) return
                        if (event.key === 'ArrowDown') {
                            event.preventDefault()
                            onScroll(node.sys_id, ROW_H)
                        } else if (event.key === 'ArrowUp') {
                            event.preventDefault()
                            onScroll(node.sys_id, -ROW_H)
                        }
                    }}
                >
                    <g clipPath={`url(#${clipId})`}>
                        <g transform={`translate(0, ${-scroll})`}>
                            {node.entries.slice(rows.first, rows.last).map((entry, offset) => {
                                const index = rows.first + offset
                                const rowY = bodyTop + index * ROW_H
                                const entrySelected = isSelected(selection, entry.sys_id)
                                const entryType = entryTypes[entry.type]
                                const rowShape = entryType && entryType.shape
                                const inset = rowShape && rowShape !== 'rectangle' ? 2 : 0
                                const indent = Math.min(entry.depth, MAX_INDENT_LEVELS) * INDENT
                                const toggleX = position.x + 8 + indent
                                const labelX = tree
                                    ? toggleX + 10
                                    : position.x + (rowShape === 'pill' ? ROW_H / 2 + 6 : 14)
                                return (
                                    <g
                                        key={entry.sys_id}
                                        data-el-id={entry.sys_id}
                                        data-el-kind="node_entry"
                                        className="mg-focusable"
                                        role="button"
                                        tabIndex={0}
                                        aria-pressed={entrySelected}
                                        aria-label={`Node Entry ${entry.name} in ${node.name}${
                                            entry.has_children
                                                ? entry.collapsed
                                                    ? `, collapsed, ${entry.hidden} hidden`
                                                    : ', expanded'
                                                : ''
                                        }`}
                                        aria-expanded={entry.has_children ? !entry.collapsed : undefined}
                                        onMouseDown={event =>
                                            onElementMouseDown(event, entry.sys_id, 'node_entry')
                                        }
                                        onKeyDown={event => {
                                            if (
                                                entry.has_children &&
                                                ((event.key === 'ArrowLeft' && !entry.collapsed) ||
                                                    (event.key === 'ArrowRight' && entry.collapsed))
                                            ) {
                                                event.preventDefault()
                                                event.stopPropagation()
                                                onToggle(entry.sys_id)
                                                return
                                            }
                                            keySelect(event, entry.sys_id, 'node_entry')
                                        }}
                                    >
                                        <title>{entry.name}</title>
                                        <ShapeOutline
                                            shape={rowShape || 'rectangle'}
                                            className={join(
                                                'mg-row',
                                                strokeClasses(entryType),
                                                fillClass(entryType),
                                                entrySelected ? 'mg-row--selected' : '',
                                            )}
                                            x={position.x + inset}
                                            y={rowY + inset / 2}
                                            width={NODE_W - inset * 2}
                                            height={ROW_H - inset}
                                        />
                                        {entry.has_children ? (
                                            <g
                                                className="mg-row__toggle"
                                                role="button"
                                                aria-label={`${entry.collapsed ? 'Expand' : 'Collapse'} ${entry.name}`}
                                                onMouseDown={event => {
                                                    event.stopPropagation()
                                                    if (event.button === 0) onToggle(entry.sys_id)
                                                }}
                                            >
                                                <rect
                                                    className="mg-row__toggle-hit"
                                                    x={toggleX - 5}
                                                    y={rowY + 3}
                                                    width={12}
                                                    height={ROW_H - 6}
                                                />
                                                <path
                                                    className="mg-row__toggle-icon"
                                                    d={
                                                        entry.collapsed
                                                            ? `M ${toggleX - 2} ${rowY + ROW_H / 2 - 4} l 5 4 l -5 4 z`
                                                            : `M ${toggleX - 3} ${rowY + ROW_H / 2 - 2} l 8 0 l -4 5 z`
                                                    }
                                                />
                                            </g>
                                        ) : null}
                                        <text
                                            className={join('mg-row__label', textClasses(entryType))}
                                            x={labelX}
                                            y={rowY + ROW_H / 2 + 4}
                                        >
                                            {entry.name}
                                        </text>
                                        {entry.collapsed && entry.hidden > 0 ? (
                                            <text
                                                className="mg-row__hidden"
                                                x={position.x + NODE_W - 18}
                                                y={rowY + ROW_H / 2 + 4}
                                                textAnchor="end"
                                            >
                                                {`+${entry.hidden}`}
                                            </text>
                                        ) : null}
                                        <circle
                                            className="mg-connector mg-connector--row"
                                            cx={position.x + NODE_W - 9}
                                            cy={rowY + ROW_H / 2}
                                            r={4}
                                            role="button"
                                            tabIndex={-1}
                                            aria-label={`Drag a link from entry ${entry.name}`}
                                            onMouseDown={event =>
                                                onConnectorMouseDown(
                                                    event,
                                                    entry.sys_id,
                                                    'node_entry',
                                                )
                                            }
                                        />
                                    </g>
                                )
                            })}
                        </g>
                    </g>
                    {overflow > 0 ? (
                        <g role="presentation">
                            <rect
                                className="mg-scroll__track"
                                x={position.x + NODE_W - 3}
                                y={bodyTop + 2}
                                width={3}
                                height={bodyH - 4}
                                rx={1.5}
                            />
                            <rect
                                className="mg-scroll__thumb"
                                x={position.x + NODE_W - 3}
                                y={
                                    bodyTop +
                                    2 +
                                    ((bodyH - 4) * scroll) / (overflow + bodyH)
                                }
                                width={3}
                                height={Math.max(
                                    12,
                                    ((bodyH - 4) * bodyH) / (overflow + bodyH),
                                )}
                                rx={1.5}
                            />
                        </g>
                    ) : null}
                </g>
            ) : null}
        </g>
    )
}

export default React.memo(LayerNodeShape)
