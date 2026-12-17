import React, { useState, useEffect } from 'react';
import type { ComponentDefinition } from '../../../lib/component-library';
import { generateComponent } from '../../../lib/component-library';
import { Button } from '../primitives';
import { theme } from '../theme';

interface ComponentCardProps {
    component: ComponentDefinition;
    onSelect: (component: ComponentDefinition) => void;
    onConfigure: (component: ComponentDefinition) => void;
    onPreview: (component: ComponentDefinition) => void;
    isPreviewOpen: boolean;
}

function defaultConfigFor(component: ComponentDefinition): Record<string, unknown> {
    const config: Record<string, unknown> = {};
    Object.entries(component.metadata.config).forEach(([key, field]) => {
        config[key] = field.default;
    });
    return config;
}

export const ComponentCard: React.FC<ComponentCardProps> = ({
    component,
    onSelect,
    onConfigure,
    onPreview,
    isPreviewOpen,
}) => {
    const [svgContent, setSvgContent] = useState<string | null>(null);
    const isConfigurable = Object.keys(component.metadata.config).length > 0;

    useEffect(() => {
        try {
            const result = generateComponent(component.metadata.id, defaultConfigFor(component));
            const scaled = result.svg
                .replace(/width="[^"]*"/, 'width="100%"')
                .replace(/height="[^"]*"/, 'height="100%"');
            setSvgContent(scaled);
        } catch (err) {
            console.error(`Error generating preview for ${component.metadata.id}:`, err);
            setSvgContent('<svg viewBox="0 0 200 100"><rect width="200" height="100" fill="#1a1a1a"/><text x="100" y="50" text-anchor="middle" fill="#ff4444" font-size="12" font-family="Roboto Mono, monospace">Generator Error</text></svg>');
        }
    }, [component]);

    const [hovered, setHovered] = useState(false);

    return (
        <div
            style={{
                background: theme.surface,
                borderRadius: theme.radiusPanel,
                overflow: 'hidden',
                transition: 'border-color 0.15s',
                border: `1px solid ${isPreviewOpen || hovered ? theme.accent : theme.line}`,
                display: 'flex',
                flexDirection: 'column',
                height: '100%'
            }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            {/* Preview: a native button, since the art is the control */}
            <button
                type="button"
                data-ui="button"
                data-ww=""
                onClick={() => onPreview(component)}
                aria-label={`Preview ${component.metadata.name}`}
                title="Preview"
                style={{
                    background: theme.ground,
                    height: 150,
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 10,
                    border: 'none',
                    borderBottom: `1px solid ${theme.line}`,
                    borderRadius: 0,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    flexShrink: 0,
                }}
            >
                {svgContent ? (
                    <div
                        style={{ width: '100%', height: '100%' }}
                        dangerouslySetInnerHTML={{ __html: svgContent }}
                    />
                ) : (
                    <div style={{ color: theme.inkFaint, fontSize: 12, fontFamily: theme.fontMono }}>Loading...</div>
                )}
            </button>

            {/* Info */}
            <div style={{ padding: 12, flex: 1 }}>
                <h4 style={{ margin: '0 0 6px 0', color: theme.ink, fontSize: 13, fontFamily: theme.fontMono }}>
                    {component.metadata.name}
                </h4>
                <p
                    style={{
                        margin: 0,
                        color: theme.inkMuted,
                        fontSize: 11,
                        lineHeight: 1.4,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                    }}
                >
                    {component.metadata.description}
                </p>
            </div>

            {/* Action Buttons */}
            <div style={{ padding: '0 12px 12px 12px', display: 'flex', gap: 6 }}>
                <Button
                    variant="outline"
                    style={{ flex: 1 }}
                    onClick={() => onSelect(component)}
                    title="Add with default settings"
                >
                    Add
                </Button>
                {isConfigurable && (
                    <Button
                        variant="secondary"
                        style={{ flex: 1 }}
                        onClick={() => onConfigure(component)}
                        title="Customize before adding"
                    >
                        Configure...
                    </Button>
                )}
            </div>
        </div>
    );
};
