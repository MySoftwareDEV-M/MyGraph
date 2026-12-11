import React, { useCallback, useState } from 'react'
import { Button } from '@servicenow/react-components/Button'
import { Input, InputInput } from '@servicenow/react-components/Input'
import { Modal, ModalFooterActionClicked, ModalOpenedSet } from '@servicenow/react-components/Modal'
import { Select, SelectSelectedItemSet } from '@servicenow/react-components/Select'
import { ProjectSummary } from '../services/types'

interface Props {
    projects: ProjectSummary[]
    projectId: string
    canWrite: boolean
    dirty: boolean
    saving: boolean
    onSwitch: (projectSysId: string) => void
    onSave: () => void
    onSaveAs: (name: string) => void
}

const SAVE_AS = 'Save as new project'

/**
 * Project selection plus "Save project" / "Save as new project…". Saving needs
 * the mygraph_editor role; others can still change the view but not store it.
 */
export default function ProjectBar({
    projects,
    projectId,
    canWrite,
    dirty,
    saving,
    onSwitch,
    onSave,
    onSaveAs,
}: Props) {
    const [askName, setAskName] = useState(false)
    const [name, setName] = useState('')

    const handleSelect = useCallback<SelectSelectedItemSet>(
        event => onSwitch(String(event.detail.payload.value)),
        [onSwitch],
    )
    const handleName = useCallback<InputInput>(
        event => setName(String(event.detail.payload.fieldValue || '')),
        [],
    )
    const handleFooter = useCallback<ModalFooterActionClicked>(
        event => {
            const action = event.detail.payload.action
            if (action && action.label === SAVE_AS && name.trim()) onSaveAs(name.trim())
            setAskName(false)
        },
        [name, onSaveAs],
    )
    const handleOpened = useCallback<ModalOpenedSet>(event => {
        if (!event.detail.payload.value) setAskName(false)
    }, [])

    const readOnlyHint = 'Saving projects requires the mygraph_editor role'

    return (
        <div className="mg-project" role="group" aria-label="Project">
            <div className="mg-project__select">
                <Select
                    label="Project"
                    size="sm"
                    items={projects.map(project => ({ id: project.sys_id, label: project.name }))}
                    selectedItem={projectId}
                    disabled={projects.length === 0}
                    onSelectedItemSet={handleSelect}
                    configAria={{ trigger: { 'aria-label': 'Project' } }}
                />
            </div>
            <Button
                label="Save project"
                size="sm"
                variant={dirty ? 'primary' : 'secondary'}
                icon="save-outline"
                tooltipContent={canWrite ? 'Save view, positions and collapsed entries' : readOnlyHint}
                disabled={!canWrite || !projectId || !dirty || saving}
                onClicked={onSave}
            />
            <Button
                label="Save as new…"
                size="sm"
                variant="secondary"
                icon="plus-outline"
                tooltipContent={canWrite ? 'Save the current state as a new project' : readOnlyHint}
                disabled={!canWrite || saving}
                onClicked={() => {
                    setName('')
                    setAskName(true)
                }}
            />
            {dirty ? (
                <span className="mg-project__dirty" role="status">
                    Unsaved changes
                </span>
            ) : null}

            {askName ? (
                <Modal
                    opened
                    size="sm"
                    headerLabel="Save as new project"
                    footerActions={[
                        { label: 'Cancel', variant: 'secondary' },
                        { label: SAVE_AS, variant: 'primary', disabled: !name.trim() },
                    ]}
                    onFooterActionClicked={handleFooter}
                    onOpenedSet={handleOpened}
                >
                    <Input
                        label="Project name"
                        size="md"
                        value={name}
                        required
                        placeholder="e.g. Review Q1"
                        onInput={handleName}
                    />
                </Modal>
            ) : null}
        </div>
    )
}
