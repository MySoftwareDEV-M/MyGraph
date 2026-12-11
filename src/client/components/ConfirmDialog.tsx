import React, { useCallback } from 'react'
import {
    Modal,
    ModalFooterActionClicked,
    ModalOpenedSet,
} from '@servicenow/react-components/Modal'

export interface ConfirmRequest {
    title: string
    message: string
    confirmLabel: string
    destructive?: boolean
    run: () => void
}

interface Props {
    request: ConfirmRequest | null
    onClose: () => void
}

/** Confirmation gate in front of every bulk action and every delete. No undo exists. */
export default function ConfirmDialog({ request, onClose }: Props) {
    const handleFooterAction = useCallback<ModalFooterActionClicked>(
        event => {
            const action = event.detail.payload.action
            if (request && action && action.label === request.confirmLabel) request.run()
            onClose()
        },
        [request, onClose],
    )

    const handleOpenedSet = useCallback<ModalOpenedSet>(
        event => {
            if (!event.detail.payload.value) onClose()
        },
        [onClose],
    )

    if (!request) return null

    return (
        <Modal
            opened
            size="sm"
            headerLabel={request.title}
            content={request.message}
            footerActions={[
                { label: 'Abbrechen', variant: 'secondary' },
                {
                    label: request.confirmLabel,
                    variant: request.destructive ? 'primary-negative' : 'primary',
                },
            ]}
            onFooterActionClicked={handleFooterAction}
            onOpenedSet={handleOpenedSet}
        />
    )
}
