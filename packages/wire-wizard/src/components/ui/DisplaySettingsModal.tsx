import React from 'react';
import { Button, Checkbox, Modal } from './primitives';

interface DisplaySettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    showConnectionLabels: boolean;
    showNetNames: boolean;
    showBusNames: boolean;
    setShowConnectionLabels: (show: boolean) => void;
    setShowNetNames: (show: boolean) => void;
    setShowBusNames: (show: boolean) => void;
}

export const DisplaySettingsModal: React.FC<DisplaySettingsModalProps> = ({
    isOpen,
    onClose,
    showConnectionLabels,
    showNetNames,
    showBusNames,
    setShowConnectionLabels,
    setShowNetNames,
    setShowBusNames
}) => (
    <Modal
        open={isOpen}
        onClose={onClose}
        title="Display settings"
        size="sm"
        footer={
            <Button variant="primary" onClick={onClose}>
                Done
            </Button>
        }
    >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Checkbox
                label="Show connection labels"
                checked={showConnectionLabels}
                onChange={(e) => setShowConnectionLabels(e.target.checked)}
            />
            <Checkbox
                label="Show net names"
                checked={showNetNames}
                onChange={(e) => setShowNetNames(e.target.checked)}
            />
            <Checkbox
                label="Show bus names"
                checked={showBusNames}
                onChange={(e) => setShowBusNames(e.target.checked)}
            />
        </div>
    </Modal>
);
