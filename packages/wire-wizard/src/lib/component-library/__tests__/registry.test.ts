/**
 * Guards the component registry's public shape: ids, metadata and config
 * schema. A refactor of where metadata lives must leave this snapshot intact.
 */
import { COMPONENT_REGISTRY, getAllComponents } from '../index';

describe('component registry', () => {
  it('metadata is unchanged', () => {
    const metadata = Object.fromEntries(
      Object.entries(COMPONENT_REGISTRY).map(([id, def]) => [id, def.metadata]),
    );
    expect(metadata).toMatchSnapshot();
  });

  it('every entry is keyed by its own metadata id and has a generator', () => {
    for (const [id, def] of Object.entries(COMPONENT_REGISTRY)) {
      expect(def.metadata.id).toBe(id);
      expect(typeof def.generate).toBe('function');
    }
    expect(getAllComponents().length).toBe(Object.keys(COMPONENT_REGISTRY).length);
  });
});
