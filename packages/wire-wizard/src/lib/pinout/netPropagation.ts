import type { Conductor, ConnectionPoint, Wire } from '../core/types';

/**
 * Net propagation helpers.
 *
 * The diagram has two layers of "electrical connection":
 *   1. Top-level wires share a `netName` → all wires + their endpoint pins
 *      are in the same electrical net.
 *   2. Inside a bus-port wire, individual `Conductor`s with a `netName` also
 *      define electrical nets, but scoped to the conductor's two pins.
 *
 * When the user changes a netName or color on one wire / conductor, this
 * helper finds every wire / conductor that shares the net and returns a set
 * of writes the caller applies via setWires.
 */

export interface NetPropagationUpdates {
  /** New net name for the whole net. `null` takes only the seed off its net. */
  netName?: string | null;
  color?: string;
}

/** Find all wires that share a netName (case-sensitive). Empty / undefined names do not propagate. */
export function findWiresInNet(wires: Wire[], netName: string | undefined): Wire[] {
  if (!netName) return [];
  return wires.filter((w) => w.netName === netName);
}

/** Find all conductors across all wires that share a netName. */
export function findConductorsInNet(
  wires: Wire[],
  netName: string | undefined
): { wire: Wire; conductor: Conductor }[] {
  if (!netName) return [];
  const out: { wire: Wire; conductor: Conductor }[] = [];
  for (const w of wires) {
    for (const c of w.conductors ?? []) {
      if (c.netName === netName) out.push({ wire: w, conductor: c });
    }
  }
  return out;
}

/**
 * Apply a net-level update starting from one wire or conductor (the seed).
 * Returns a new `wires` array, or the same array if the seed does not exist.
 *
 *   - A new `netName` renames the seed's whole net: every wire and every
 *     conductor that shared the seed's previous name. A seed that had no net
 *     simply joins the named one.
 *   - `netName: null` takes only the seed off its net; its peers keep theirs.
 *   - `color` applies to the seed and to everything on the net it ends up on.
 */
export function propagateAcrossNet(
  wires: Wire[],
  seed: { wireId: string; conductorId?: string },
  updates: NetPropagationUpdates
): Wire[] {
  const seedWire = wires.find((w) => w.id === seed.wireId);
  if (!seedWire) return wires;
  const seedConductor = seed.conductorId
    ? (seedWire.conductors ?? []).find((c) => c.id === seed.conductorId)
    : undefined;
  // A conductor id that matches nothing is a stale reference, not "the wire".
  if (seed.conductorId && !seedConductor) return wires;

  const sourceNet = (seedConductor ? seedConductor.netName : seedWire.netName) || undefined;
  const clearing = updates.netName === null;
  const renaming = typeof updates.netName === 'string' && updates.netName !== '';
  const targetNet = renaming ? (updates.netName as string) : clearing ? undefined : sourceNet;
  // Peers are whoever shared the seed's net; a cleared seed leaves them alone.
  const peerNet = clearing ? undefined : sourceNet;

  const change = <T extends { netName?: string; color?: string }>(item: T, isSeed: boolean): T => {
    const next = { ...item };
    if (renaming || (clearing && isSeed)) next.netName = targetNet;
    if (updates.color !== undefined && !(clearing && !isSeed)) next.color = updates.color;
    return next;
  };

  return wires.map((w) => {
    let conductors = w.conductors;
    if (conductors) {
      let touched = false;
      const mapped = conductors.map((c) => {
        const isSeed = w.id === seed.wireId && c.id === seed.conductorId;
        const isPeer = !!peerNet && c.netName === peerNet;
        if (!isSeed && !isPeer) return c;
        touched = true;
        return change(c, isSeed);
      });
      if (touched) conductors = mapped;
    }
    const isSeedWire = w.id === seed.wireId && !seed.conductorId;
    const isPeerWire = !!peerNet && w.netName === peerNet;
    if (isSeedWire || isPeerWire) return { ...change(w, isSeedWire), conductors };
    return conductors === w.conductors ? w : { ...w, conductors };
  });
}

export type { Conductor, ConnectionPoint, Wire };
