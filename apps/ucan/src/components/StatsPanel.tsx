"use client";

/**
 * Statistics Panel Component
 *
 * Display bus statistics and per-ID message counts
 */

import React from "react";
import {
  Download,
  Upload,
  CircleAlert,
  Package,
  ChartColumn,
} from "lucide-react";
import { Button } from "@battlewithbytes/ui";
import { BusStatistics } from "../types";
import {
  formatNumber,
  formatDuration,
  formatPercentage,
  formatRate,
} from "../utils/formatters";

interface StatsPanelProps {
  stats: BusStatistics;
  onExport?: () => void;
}

export default function StatsPanel({ stats, onExport }: StatsPanelProps) {
  const totalMessages = stats.rxCount + stats.txCount;
  const topIds = Array.from(stats.perIdStats.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return (
    <div className="p-4 bg-surface border border-line rounded-panel space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="flex items-center gap-2 font-mono text-sm font-semibold text-ink">
          <ChartColumn aria-hidden="true" className="size-4 text-ink-muted" />
          Statistics
        </h2>
        {onExport && (
          <Button size="xs" onClick={onExport}>
            Export
          </Button>
        )}
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-2 gap-2">
        <StatCard
          label="RX Messages"
          value={formatNumber(stats.rxCount)}
          color="text-accent"
          icon={<Download aria-hidden="true" className="size-4" />}
        />
        <StatCard
          label="TX Messages"
          value={formatNumber(stats.txCount)}
          color="text-info"
          icon={<Upload aria-hidden="true" className="size-4" />}
        />
        <StatCard
          label="Errors"
          value={formatNumber(stats.errorCount)}
          color="text-danger"
          icon={<CircleAlert aria-hidden="true" className="size-4" />}
        />
        <StatCard
          label="Total"
          value={formatNumber(totalMessages)}
          color="text-ink"
          icon={<Package aria-hidden="true" className="size-4" />}
        />
      </div>

      {/* Performance Metrics */}
      <div className="border-t border-line pt-3 space-y-2">
        <MetricRow
          label="Message Rate"
          value={formatRate(stats.messagesPerSecond)}
          color="text-warn"
        />
        <MetricRow
          label="Bus Load"
          value={formatPercentage(stats.busLoad)}
          color={
            stats.busLoad > 80
              ? "text-danger"
              : stats.busLoad > 50
                ? "text-warn"
                : "text-accent"
          }
        />
        <MetricRow
          label="Uptime"
          value={formatDuration(stats.uptime)}
          color="text-ink-muted"
        />
        <MetricRow
          label="Unique IDs"
          value={stats.perIdStats.size.toString()}
          color="text-info"
        />
      </div>

      {/* Top CAN IDs */}
      {topIds.length > 0 && (
        <div className="border-t border-line pt-3">
          <h3 className="text-sm font-semibold text-ink mb-2">Top CAN IDs</h3>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {topIds.map((idStat) => {
              const percentage = (idStat.count / totalMessages) * 100;
              return (
                <div
                  key={idStat.canId}
                  className="flex items-center justify-between p-2 bg-surface-2 rounded-control border border-line text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-accent font-semibold">
                      0x
                      {idStat.canId.toString(16).toUpperCase().padStart(3, "0")}
                    </span>
                    <span className="text-ink-faint">({idStat.canId})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-ink">
                      {formatNumber(idStat.count)}
                    </span>
                    <span className="text-ink-faint w-12 text-right">
                      {percentage.toFixed(1)}%
                    </span>
                    <span className="text-warn w-16 text-right">
                      {idStat.frequency.toFixed(1)} msg/s
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {stats.perIdStats.size > 10 && (
            <p className="text-xs text-ink-faint mt-2 text-center">
              +{stats.perIdStats.size - 10} more IDs
            </p>
          )}
        </div>
      )}

      {/* Empty State */}
      {totalMessages === 0 && (
        <div className="text-center py-8 text-ink-faint">
          <p>No messages captured yet</p>
          <p className="text-sm mt-1">
            Statistics will appear once messages are received
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Stat Card Component
 */
interface StatCardProps {
  label: string;
  value: string;
  color: string;
  icon: React.ReactNode;
}

function StatCard({ label, value, color, icon }: StatCardProps) {
  return (
    <div className="bg-surface-2 border border-line rounded-control p-3">
      <div className="flex items-center gap-2 mb-1">
        <span className={color}>{icon}</span>
        <span className="text-xs text-ink-muted">{label}</span>
      </div>
      <div className={`text-xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

/**
 * Metric Row Component
 */
interface MetricRowProps {
  label: string;
  value: string;
  color: string;
}

function MetricRow({ label, value, color }: MetricRowProps) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-muted">{label}</span>
      <span className={`font-semibold ${color}`}>{value}</span>
    </div>
  );
}
