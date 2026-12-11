import { useCallback, useState } from 'react'
import { errorMessage } from '../services/api'

export interface Notice {
    id: number
    message: string
    status: 'critical' | 'warning' | 'positive' | 'info'
}

let sequence = 0

/** Non blocking, dismissible message stack for API and validation feedback. */
export function useErrors() {
    const [notices, setNotices] = useState<Notice[]>([])

    const dismiss = useCallback((id: number) => {
        setNotices((current) => current.filter((notice) => notice.id !== id))
    }, [])

    const notify = useCallback((message: string, status: Notice['status'] = 'critical') => {
        sequence = sequence + 1
        const notice: Notice = { id: sequence, message, status }
        setNotices((current) => current.concat([notice]).slice(-4))
    }, [])

    const notifyError = useCallback(
        (error: unknown) => {
            notify(errorMessage(error), 'critical')
        },
        [notify]
    )

    return { notices, notify, notifyError, dismiss }
}
