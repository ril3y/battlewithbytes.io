/**
 * Version Check Component
 *
 * Displays Black Magic Probe version information and compatibility status
 */

import React, { useState } from "react";
import { BmpVersion } from "../lib/gdb/types";
import {
  versionManager,
  FeatureStatus,
  BmpFeature,
} from "../lib/version/VersionManager";
import {
  Bug,
  ChartColumn,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleX,
  Crosshair,
  HardDrive,
  Package,
  Settings,
  Zap,
} from "lucide-react";
import { Badge, Button, type BadgeTone } from "@battlewithbytes/ui";

interface VersionCheckProps {
  version: BmpVersion | null;
  onVersionCheck?: () => void;
}

export default function VersionCheck({
  version,
  onVersionCheck,
}: VersionCheckProps) {
  const [expanded, setExpanded] = useState(false);
  const [showFeatures, setShowFeatures] = useState(false);

  // Update version manager when version changes
  React.useEffect(() => {
    if (version) {
      versionManager.setVersion(version);
    }
  }, [version]);

  if (!version) {
    return (
      <div className="bg-surface border border-line rounded-panel p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CircleAlert aria-hidden="true" className="w-5 h-5 text-warn" />
            <span className="text-sm text-ink-muted">Version not detected</span>
          </div>
          {onVersionCheck && (
            <Button size="xs" variant="primary" onClick={onVersionCheck}>
              Check version
            </Button>
          )}
        </div>
      </div>
    );
  }

  const report = versionManager.getCompatibilityReport();
  const badgeColor = versionManager.getVersionBadgeColor();
  const displayVersion = versionManager.getDisplayVersion();

  const badgeTone: BadgeTone =
    badgeColor === "green"
      ? "accent"
      : badgeColor === "yellow"
        ? "warn"
        : badgeColor === "red"
          ? "danger"
          : "neutral";

  const getStatusIcon = (status: FeatureStatus) => {
    switch (status) {
      case FeatureStatus.SUPPORTED:
        return (
          <CircleCheck aria-hidden="true" className="w-4 h-4 text-accent" />
        );
      case FeatureStatus.EXPERIMENTAL:
        return <CircleAlert aria-hidden="true" className="w-4 h-4 text-warn" />;
      case FeatureStatus.NOT_SUPPORTED:
        return <CircleX aria-hidden="true" className="w-4 h-4 text-danger" />;
      case FeatureStatus.DEPRECATED:
        return (
          <CircleX aria-hidden="true" className="w-4 h-4 text-ink-faint" />
        );
    }
  };

  const getCategoryIcon = (category: BmpFeature["category"]) => {
    const icons: Record<BmpFeature["category"], React.ElementType> = {
      debug: Bug,
      power: Zap,
      trace: ChartColumn,
      memory: HardDrive,
      target: Crosshair,
      config: Settings,
    };
    const Icon = icons[category] || Package;
    return <Icon aria-hidden="true" className="size-4" />;
  };

  const featuresByCategory = {
    debug: versionManager.getFeaturesByCategory("debug"),
    target: versionManager.getFeaturesByCategory("target"),
    power: versionManager.getFeaturesByCategory("power"),
    memory: versionManager.getFeaturesByCategory("memory"),
    trace: versionManager.getFeaturesByCategory("trace"),
    config: versionManager.getFeaturesByCategory("config"),
  };

  return (
    <div className="bg-surface border border-line rounded-panel">
      {/* Header */}
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="xs"
              iconOnly
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
              aria-label="Toggle version details"
            >
              {expanded ? (
                <ChevronDown aria-hidden="true" />
              ) : (
                <ChevronRight aria-hidden="true" />
              )}
            </Button>
            <div className="flex items-center space-x-3">
              <span className="text-sm font-medium text-ink">BMP Firmware</span>
              <Badge tone={badgeTone}>{displayVersion}</Badge>
              <div className="flex items-center space-x-1">
                <span className="text-xs text-ink-muted">
                  {report.supportedFeatures}/{report.totalFeatures} features
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {report.isLatest ? (
              <span className="text-xs text-accent flex items-center">
                <CircleCheck aria-hidden="true" className="w-4 h-4 mr-1" />
                Latest
              </span>
            ) : (
              <span className="text-xs text-warn flex items-center">
                <CircleAlert aria-hidden="true" className="w-4 h-4 mr-1" />
                Update available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="border-t border-line">
          {/* Recommendation */}
          {report.recommendation && (
            <div className="p-4 bg-warn/10 border-b border-line">
              <div className="flex items-start space-x-2">
                <CircleAlert
                  aria-hidden="true"
                  className="w-5 h-5 text-warn flex-shrink-0 mt-0.5"
                />
                <p className="text-sm text-warn">{report.recommendation}</p>
              </div>
            </div>
          )}

          {/* Feature Toggle */}
          <div className="p-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFeatures(!showFeatures)}
              aria-expanded={showFeatures}
              icon={
                showFeatures ? (
                  <ChevronDown aria-hidden="true" />
                ) : (
                  <ChevronRight aria-hidden="true" />
                )
              }
            >
              Feature details
            </Button>
          </div>

          {/* Features List */}
          {showFeatures && (
            <div className="px-4 pb-4 space-y-4">
              {Object.entries(featuresByCategory).map(
                ([category, features]) => {
                  if (features.length === 0) return null;

                  return (
                    <div key={category} className="space-y-2">
                      <div className="flex items-center space-x-2 text-sm font-medium text-ink">
                        <span>
                          {getCategoryIcon(category as BmpFeature["category"])}
                        </span>
                        <span className="capitalize">{category}</span>
                        <span className="text-xs text-ink-faint">
                          ({features.length})
                        </span>
                      </div>
                      <div className="ml-6 grid grid-cols-2 gap-2">
                        {features.map((feature) => {
                          const status = versionManager.isFeatureAvailable(
                            feature.id,
                          );
                          return (
                            <div
                              key={feature.id}
                              className="flex items-start space-x-2 text-xs"
                              title={feature.description}
                            >
                              {getStatusIcon(status)}
                              <div className="flex-1">
                                <div className="text-ink">{feature.name}</div>
                                {feature.command && (
                                  <code className="text-ink-faint text-xs">
                                    monitor {feature.command}
                                  </code>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                },
              )}

              {/* Missing Features */}
              {report.missingFeatures.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center space-x-2 text-sm font-medium text-ink">
                    <CircleX
                      aria-hidden="true"
                      className="w-4 h-4 text-danger"
                    />
                    <span>Unavailable features</span>
                    <span className="text-xs text-ink-faint">
                      ({report.missingFeatures.length})
                    </span>
                  </div>
                  <div className="ml-6 space-y-1">
                    {report.missingFeatures.map((feature) => (
                      <div key={feature.id} className="text-xs text-ink-faint">
                        <span>{feature.name}</span>
                        {feature.minVersion && (
                          <span className="ml-2 text-ink-faint">
                            (requires v{feature.minVersion})
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
