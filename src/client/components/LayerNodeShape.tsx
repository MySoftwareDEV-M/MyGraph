import React from 'react'
import { ElementKind, LayerNode, Selected } from '../services/types'
import { Point } from '../utils/anchors'
import { HEAD_H, NODE_W, ROW_H, bodyHeight, maxScroll, visibleRows } from '../utils/layout'
import { isSelected } from '../utils/selection'

interface Props {
    /** React list key; declared because the client build checks props structurally. */
    key?: string
    node: LayerNode
    position: Point
    scroll: number
    selection: Selected[]
    onElementMouseDown: (event: React.MouseEvent, id: string, kind: ElementKind) => void
    onConnectorMouseDown: (event: React.MouseEvent, id: string, kind: ElementKind) => void
    onSelect: (id: string, kind: ElementKind, additive: boolean) => void
    onScroll: (nodeSysId: string, delta: number) => void
}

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
    onElementMouseDown,
    onConnectorMouseDown,
    onSelect,
    onScroll,
}: Props) {
    const count = node.entries.length
    const bodyH = bodyHeight(count)
    const overflow = maxScroll(count)
    const clipId = `mg-clip-${node.sys_id}`
    const nodeSelected = isSelected(selection, node.sys_id)
    const bodyTop = position.y + HEAD_H
    const rows = visibleRows(count, scroll)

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
                <rect
                    className={nodeSelected ? 'mg-node mg-node--selected' : 'mg-node'}
                    x={position.x}
                    y={position.y}
                    width={NODE_W}
                    height={HEAD_H}
                    rx={4}
                />
                <text
                    className="mg-node__title"
                    x={position.x + 10}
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
                                return (
                                    <g
                                        key={entry.sys_id}
                                        data-el-id={entry.sys_id}
                                        data-el-kind="node_entry"
                                        className="mg-focusable"
                                        role="button"
                                        tabIndex={0}
                                        aria-pressed={entrySelected}
                                        aria-label={`Node Entry ${entry.name} in ${node.name}`}
                                        onMouseDown={event =>
                                            onElementMouseDown(event, entry.sys_id, 'node_entry')
                                        }
                                        onKeyDown={event =>
                                            keySelect(event, entry.sys_id, 'node_entry')
                                        }
                                    >
                                        <title>{entry.name}</title>
                                        <rect
                                            className={
                                                entrySelected
                                                    ? 'mg-row mg-row--selected'
                                                    : 'mg-row'
                                            }
                                            x={position.x}
                                            y={rowY}
                                            width={NODE_W}
                                            height={ROW_H}
                                        />
                                        <text
                                            className="mg-row__label"
                                            x={position.x + 14}
                                            y={rowY + ROW_H / 2 + 4}
                                        >
                                            {entry.name}
                                        </text>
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
