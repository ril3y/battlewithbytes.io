import React, { useState } from 'react';
import type { ComponentDefinition } from '../../lib/component-library';
import { useComponentSearch } from './picker/useComponentSearch';
import { CategorySidebar } from './picker/CategorySidebar';
import { ComponentGrid } from './picker/ComponentGrid';
import { ComponentPreviewModal } from './picker/ComponentPreviewModal';
import { Modal, TextInput } from './primitives';
import { theme } from './theme';

interface ComponentPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (component: ComponentDefinition) => void;
  onConfigurable?: (component: ComponentDefinition) => void;
}

/**
 * ComponentPicker Modal
 *
 * Allows users to browse and select custom SVG components from the catalog.
 * Refactored to use modular sub-components.
 */
export const ComponentPicker: React.FC<ComponentPickerProps> = ({
  isOpen,
  onClose,
  onSelect,
  onConfigurable,
}) => {
  const {
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    filteredComponents
  } = useComponentSearch();

  const [previewComponent, setPreviewComponent] = useState<ComponentDefinition | null>(null);

  // Add with defaults — no config modal.
  const handleAdd = (component: ComponentDefinition) => {
    onSelect(component);
    onClose();
  };

  // Open the config modal before adding.
  const handleConfigure = (component: ComponentDefinition) => {
    if (onConfigurable) {
      onConfigurable(component);
    } else {
      onSelect(component);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Modal open onClose={onClose} size="xl" flush height="80vh" title="Component library">
      {/* Search Bar */}
      <div style={{ padding: '12px 20px', borderBottom: `1px solid ${theme.line}`, flexShrink: 0 }}>
        <TextInput
          type="text"
          aria-label="Search components"
          placeholder="Search components..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Main Content */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {/* Category Sidebar */}
        <CategorySidebar
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          isVisible={!searchQuery}
        />

        {/* Component Grid */}
        <div style={{ flex: 1, padding: 20, overflowY: 'auto', background: theme.ground }}>
          <ComponentGrid
            components={filteredComponents}
            searchQuery={searchQuery}
            onSelect={handleAdd}
            onConfigure={handleConfigure}
            onPreview={setPreviewComponent}
            previewComponentId={previewComponent?.metadata.id || null}
          />
        </div>
      </div>

      {/* Preview Modal */}
      {previewComponent && (
        <ComponentPreviewModal
          component={previewComponent}
          onClose={() => setPreviewComponent(null)}
        />
      )}
    </Modal>
  );
};
