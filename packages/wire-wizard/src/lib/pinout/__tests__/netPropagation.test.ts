import type { Wire } from '../../core/types';
import { propagateAcrossNet } from '../netPropagation';

const cable = (id: string, conductors: Array<{ id: string; netName?: string; color?: string }>): Wire => ({
  id, color: '#000', bendPoints: [],
  conductors: conductors.map((c) => ({ fromInternalPinId: 'a', toInternalPinId: 'b', ...c })),
});
const plain = (id: string, netName?: string): Wire => ({ id, color: '#000', bendPoints: [], netName });
const nets = (wires: Wire[]) =>
  Object.fromEntries(wires.flatMap((w) => [[w.id, w.netName], ...(w.conductors ?? []).map((c) => [`${w.id}/${c.id}`, c.netName])]));

describe('propagateAcrossNet', () => {
  it('naming a blank conductor does not rename an unrelated net', () => {
    const wires = [cable('w', [{ id: 'blank' }, { id: 'other', netName: 'A' }])];
    const next = propagateAcrossNet(wires, { wireId: 'w', conductorId: 'blank' }, { netName: 'AB' });
    expect(nets(next)).toMatchObject({ 'w/blank': 'AB', 'w/other': 'A' });
  });

  it('renaming a conductor renames its whole net, including plain wires', () => {
    const wires = [cable('w', [{ id: 'c1', netName: 'CAN_H' }]), cable('x', [{ id: 'c2', netName: 'CAN_H' }, { id: 'c3', netName: 'GND' }]), plain('p', 'CAN_H'), plain('q', 'GND')];
    const next = propagateAcrossNet(wires, { wireId: 'w', conductorId: 'c1' }, { netName: 'CANH' });
    expect(nets(next)).toMatchObject({ 'w/c1': 'CANH', 'x/c2': 'CANH', 'x/c3': 'GND', p: 'CANH', q: 'GND' });
  });

  it('clearing takes only the seed off the net', () => {
    const wires = [cable('w', [{ id: 'c1', netName: 'N' }, { id: 'c2', netName: 'N' }]), plain('p', 'N')];
    const next = propagateAcrossNet(wires, { wireId: 'w', conductorId: 'c1' }, { netName: null });
    expect(nets(next)).toMatchObject({ 'w/c1': undefined, 'w/c2': 'N', p: 'N' });
  });

  it('color follows the net', () => {
    const wires = [cable('w', [{ id: 'c1', netName: 'N' }, { id: 'c2', netName: 'M' }]), plain('p', 'N')];
    const next = propagateAcrossNet(wires, { wireId: 'w', conductorId: 'c1' }, { color: '#ff0000' });
    expect(next[0].conductors!.map((c) => c.color)).toEqual(['#ff0000', undefined]);
    expect(next[1].color).toBe('#ff0000');
  });

  it('ignores a conductor id that does not exist', () => {
    const wires = [{ ...cable('w', [{ id: 'c1', netName: 'N' }]), netName: 'WIRE_NET' }, plain('p', 'WIRE_NET')];
    expect(propagateAcrossNet(wires, { wireId: 'w', conductorId: 'missing' }, { netName: 'X' })).toBe(wires);
    expect(propagateAcrossNet(wires, { wireId: 'nope' }, { netName: 'X' })).toBe(wires);
  });

  it('a plain wire seed renames wires and conductors on its net', () => {
    const wires = [plain('p', 'N'), plain('q', 'N'), cable('w', [{ id: 'c1', netName: 'N' }])];
    expect(nets(propagateAcrossNet(wires, { wireId: 'p' }, { netName: 'Z' }))).toMatchObject({ p: 'Z', q: 'Z', 'w/c1': 'Z' });
  });
});
