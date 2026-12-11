import React from 'react'
import { LinkType } from '../services/types'
import { shapeGeometry, usedMarkers } from '../utils/typeStyles'

interface OutlineProps {
    shape: string | undefined
    x: number
    y: number
    width: number
    height: number
    className: string
}

/** Outline of a node head or entry row in the shape of its type. */
export function ShapeOutline({ shape, x, y, width, height, className }: OutlineProps) {
    const geometry = shapeGeometry(shape, x, y, width, height)
    if (geometry.kind === 'polygon') {
        return <polygon className={className} points={geometry.points} />
    }
    return <rect className={className} x={x} y={y} width={width} height={height} rx={geometry.rx} />
}

/**
 * One SVG marker per arrow shape and line color used by the link types. Markers
 * use user space units so arrows keep their size on thick lines.
 */
export function LinkMarkers({ types }: { types: LinkType[] }) {
    return (
        <>
            {usedMarkers(types).map(marker => {
                const colorClass = `mg-mkc--${marker.color}`
                return (
                    <marker
                        key={marker.id}
                        id={marker.id}
                        viewBox="0 0 10 10"
                        markerWidth={10}
                        markerHeight={10}
                        markerUnits="userSpaceOnUse"
                        refX={marker.arrow === 'bar' ? 5 : marker.arrow === 'circle' ? 9 : 10}
                        refY={5}
                        orient="auto-start-reverse"
                    >
                        {marker.arrow === 'arrow' ? (
                            <path className={colorClass} d="M 0 0 L 10 5 L 0 10 z" />
                        ) : marker.arrow === 'open_arrow' ? (
                            <path
                                className={`${colorClass} mg-mk--open`}
                                d="M 1 1 L 9 5 L 1 9"
                            />
                        ) : marker.arrow === 'diamond' ? (
                            <path className={colorClass} d="M 0 5 L 5 0 L 10 5 L 5 10 z" />
                        ) : marker.arrow === 'circle' ? (
                            <circle className={colorClass} cx={5} cy={5} r={4} />
                        ) : (
                            <path className={`${colorClass} mg-mk--open`} d="M 5 0 L 5 10" />
                        )}
                    </marker>
                )
            })}
        </>
    )
}
