import React from 'react'
import { Alert } from '@servicenow/react-components/Alert'
import { Notice } from '../hooks/useErrors'

interface Props {
    notices: Notice[]
    onDismiss: (id: number) => void
}

const ICONS: Record<string, string> = {
    critical: 'circle-exclamation-outline',
    warning: 'triangle-exclamation-outline',
    positive: 'circle-check-outline',
    info: 'circle-info-outline',
}

/** Visible but non blocking feedback for HTTP 400/403/404 and validation errors. */
export default function ErrorStack({ notices, onDismiss }: Props) {
    if (notices.length === 0) return null

    return (
        <div className="mg-alerts" role="region" aria-label="Meldungen" aria-live="polite">
            {notices.map(notice => (
                <Alert
                    key={notice.id}
                    status={notice.status}
                    icon={ICONS[notice.status] as any}
                    content={notice.message}
                    action={{ type: 'dismiss' }}
                    onActionClicked={() => onDismiss(notice.id)}
                />
            ))}
        </div>
    )
}
