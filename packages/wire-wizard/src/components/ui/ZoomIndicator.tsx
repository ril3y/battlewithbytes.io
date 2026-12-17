import React from 'react';
import { theme } from './theme';

interface ZoomIndicatorProps {
  zoom: number;
}

export const ZoomIndicator: React.FC<ZoomIndicatorProps> = ({ zoom }) => {
  return (
    <div style={{
      position: 'absolute',
      bottom: 24,
      left: 24,
      background: theme.surface,
      color: theme.inkMuted,
      padding: '4px 10px',
      borderRadius: theme.radiusControl,
      fontFamily: theme.fontMono,
      fontSize: 11,
      // One below the sidebar, so an open sidebar covers it.
      zIndex: 999,
      border: `1px solid ${theme.line}`
    }}>
      Zoom: {Math.round(zoom * 100)}%
    </div>
  );
};
