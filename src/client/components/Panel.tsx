import React from 'react'
import { Heading } from '@servicenow/react-components/Heading'
import { Loader } from '@servicenow/react-components/Loader'

interface Props {
    title: string
    hint?: string
    toolbar?: React.ReactNode
    loading?: boolean
    scroll?: boolean
    children?: React.ReactNode
}

/** Panel frame shared by Global View, Layer View and the detail panel. */
export default function Panel({ title, hint, toolbar, loading, scroll, children }: Props) {
    return (
        <section className="mg-panel" aria-label={title}>
            <header className="mg-panel__head">
                <Heading label={title} level={2} variant="title-primary" hasNoMargin />
                {hint ? <p className="mg-panel__hint">{hint}</p> : null}
                {toolbar}
            </header>
            <div className={scroll ? 'mg-panel__body mg-panel__body--scroll' : 'mg-panel__body'}>
                {loading ? (
                    <div className="mg-panel__loading">
                        <Loader label="Daten werden geladen…" size="md" announceLabel />
                    </div>
                ) : null}
                {children}
            </div>
        </section>
    )
}
