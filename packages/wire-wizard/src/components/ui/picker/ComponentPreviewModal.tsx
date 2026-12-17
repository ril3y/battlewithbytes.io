import React, { useState, useEffect } from 'react';
import type { ComponentDefinition } from '../../../lib/component-library';
import { generateComponent } from '../../../lib/component-library';
import { Button, Modal } from '../primitives';
import { theme } from '../theme';

interface ComponentPreviewModalProps {
    component: ComponentDefinition;
    onClose: () => void;
}

function defaultConfigFor(component: ComponentDefinition): Record<string, unknown> {
    const config: Record<string, unknown> = {};
    Object.entries(component.metadata.config).forEach(([key, field]) => {
        config[key] = field.default;
    });
    return config;
}

export const ComponentPreviewModal: React.FC<ComponentPreviewModalProps> = ({
    component,
    onClose,
}) => {
    const [svgContent, setSvgContent] = useState<string | null>(null);

    useEffect(() => {
        try {
            const result = generateComponent(component.metadata.id, defaultConfigFor(component));
            const scaled = result.svg
                .replace(/width="[^"]*"/, 'width="100%"')
                .replace(/height="[^"]*"/, 'height="100%"');
            setSvgContent(scaled);
        } catch (err) {
            console.error('Error generating preview:', err);
            setSvgContent('<svg viewBox="0 0 400 300"><rect width="400" height="300" fill="#2c3e50"/><text x="200" y="150" text-anchor="middle" fill="#e74c3c" font-size="12">Preview Error</text></svg>');
        }
    }, [component]);

    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title={component.metadata.name}
            description="Preview"
            footer={
                <Button variant="secondary" onClick={onClose}>
                    Close
                </Button>
            }
        >
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 320px' }}>
                    <div
                        style={{
                            background: theme.surface2,
                            borderRadius: theme.radiusPanel,
                            padding: 20,
                            minHeight: 280,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: `1px solid ${theme.line}`,
                        }}
                    >
                        {svgContent ? (
                            <div
                                style={{ maxWidth: '100%', maxHeight: 400 }}
                                dangerouslySetInnerHTML={{ __html: svgContent }}
                            />
                        ) : (
                            <div style={{ color: theme.inkFaint, fontFamily: theme.fontMono, fontSize: 12 }}>Loading preview...</div>
                        )}
                    </div>
                </div>

                <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ background: theme.surface2, padding: 14, borderRadius: theme.radiusPanel, border: `1px solid ${theme.line}` }}>
                        <h3 style={{ margin: '0 0 6px', fontFamily: theme.fontMono, fontSize: 12, fontWeight: 600, color: theme.inkMuted }}>
                            Description
                        </h3>
                        <p style={{ margin: 0, color: theme.ink, fontSize: 13, lineHeight: 1.5 }}>
                            {component.metadata.description}
                        </p>
                    </div>

                    {component.metadata.tags && component.metadata.tags.length > 0 && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {component.metadata.tags.map(tag => (
                                <span
                                    key={tag}
                                    style={{
                                        background: theme.surface3,
                                        color: theme.inkMuted,
                                        padding: '3px 8px',
                                        borderRadius: theme.radiusControl,
                                        fontFamily: theme.fontMono,
                                        fontSize: 11,
                                    }}
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
};
