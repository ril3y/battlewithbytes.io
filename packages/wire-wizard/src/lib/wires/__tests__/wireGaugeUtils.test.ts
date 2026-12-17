import { gaugeToStrokeWidth, isKnownGauge, AWG_DIAMETER_MAP } from '../wireGaugeUtils';
import type { WireGauge } from '../../core/types';

describe('wire gauges', () => {
  it('recognizes only own map keys', () => {
    expect(isKnownGauge('10 AWG')).toBe(true);
    for (const bad of ['99 AWG', '__proto__', 'constructor', 'toString', 10, undefined]) {
      expect(isKnownGauge(bad)).toBe(false);
    }
  });

  it('gives every known gauge a finite width', () => {
    for (const g of Object.keys(AWG_DIAMETER_MAP) as WireGauge[]) {
      expect(Number.isFinite(gaugeToStrokeWidth(g))).toBe(true);
    }
  });

  it('falls back to a finite width for an unknown gauge', () => {
    expect(gaugeToStrokeWidth('99 AWG' as WireGauge)).toBe(gaugeToStrokeWidth('14 AWG'));
  });
});
