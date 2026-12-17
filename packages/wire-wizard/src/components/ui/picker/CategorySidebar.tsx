import React from 'react';
import { COMPONENT_CATEGORIES } from '../../../lib/component-library';
import { theme } from '../theme';

interface CategorySidebarProps {
    selectedCategory: string;
    onSelectCategory: (categoryId: string) => void;
    isVisible: boolean; // Hidden during search
}

const CategoryRow: React.FC<{ label: string; selected: boolean; onSelect: () => void }> = ({
    label,
    selected,
    onSelect,
}) => {
    const [hovered, setHovered] = React.useState(false);
    return (
        // A list row, not a toolbar button: a native button styled with tokens.
        <button
            type="button"
            data-ui="button"
            data-ww=""
            aria-pressed={selected}
            onClick={onSelect}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: 'block',
                width: '100%',
                padding: '10px 16px',
                border: 'none',
                borderBottom: `1px solid ${theme.line}`,
                borderLeft: `3px solid ${selected ? theme.accent : 'transparent'}`,
                borderRadius: 0,
                background: selected ? theme.surface3 : hovered ? theme.surface2 : 'transparent',
                color: selected ? theme.accent : hovered ? theme.ink : theme.inkMuted,
                fontFamily: theme.fontMono,
                fontSize: 12,
                fontWeight: selected ? 600 : 400,
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'background-color 0.15s, color 0.15s',
            }}
        >
            {label}
        </button>
    );
};

export const CategorySidebar: React.FC<CategorySidebarProps> = ({
    selectedCategory,
    onSelectCategory,
    isVisible
}) => {
    if (!isVisible) return null;

    return (
        <nav
            aria-label="Categories"
            style={{
                width: 200,
                flexShrink: 0,
                background: theme.surface,
                borderRight: `1px solid ${theme.line}`,
                overflowY: 'auto',
            }}
        >
            {COMPONENT_CATEGORIES.map((category) => (
                <CategoryRow
                    key={category.id}
                    label={category.label}
                    selected={selectedCategory === category.id}
                    onSelect={() => onSelectCategory(category.id)}
                />
            ))}
        </nav>
    );
};
