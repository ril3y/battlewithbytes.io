import { loadFromLocalStorage, saveToLocalStorage, readStoredDiagram, REJECTED_STORAGE_SUFFIX } from '../fileOperations';

const KEY = 'ww-test';

beforeEach(() => {
  localStorage.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('loadFromLocalStorage', () => {
  it('round-trips a saved diagram', () => {
    const diagram = { blocks: [], wires: [], busGroups: {}, version: '1.0' };
    saveToLocalStorage(diagram, KEY);
    expect(loadFromLocalStorage(KEY)).toEqual(diagram);
  });

  it('returns null when nothing is stored or persistence is disabled', () => {
    expect(loadFromLocalStorage(KEY)).toBeNull();
    expect(loadFromLocalStorage(null)).toBeNull();
  });

  it.each([
    ['malformed JSON', '{not json'],
    ['wrong shape', JSON.stringify({ blocks: 'x', wires: [] })],
  ])('keeps a copy of %s instead of returning it', (_name, raw) => {
    localStorage.setItem(KEY, raw);
    expect(loadFromLocalStorage(KEY)).toBeNull();
    expect(localStorage.getItem(KEY + REJECTED_STORAGE_SUFFIX)).toBe(raw);
  });
});

describe('readStoredDiagram when the backup cannot be written', () => {
  it('reports that the original was not preserved', () => {
    localStorage.setItem(KEY, '{not json');
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    expect(readStoredDiagram(KEY)).toMatchObject({ status: 'rejected', preserved: false });
  });
});

describe('rejected backups never overwrite an earlier recovery copy', () => {
  it('uses the next free slot for a different rejected diagram', () => {
    localStorage.setItem(KEY + REJECTED_STORAGE_SUFFIX, 'first bad copy');
    localStorage.setItem(KEY, '{second bad');
    expect(readStoredDiagram(KEY)).toMatchObject({ status: 'rejected', preserved: true, backupKey: KEY + ':rejected:2' });
    expect(localStorage.getItem(KEY + REJECTED_STORAGE_SUFFIX)).toBe('first bad copy');
    expect(localStorage.getItem(KEY + ':rejected:2')).toBe('{second bad');
  });

  it('reuses a slot that already holds the identical data', () => {
    localStorage.setItem(KEY + REJECTED_STORAGE_SUFFIX, '{same bad');
    localStorage.setItem(KEY, '{same bad');
    expect(readStoredDiagram(KEY)).toMatchObject({ preserved: true, backupKey: KEY + REJECTED_STORAGE_SUFFIX });
    expect(localStorage.getItem(KEY + ':rejected:2')).toBeNull();
  });

  it('reports not preserved when every slot holds other data', () => {
    for (let i = 1; i <= 20; i++) localStorage.setItem(KEY + REJECTED_STORAGE_SUFFIX + (i === 1 ? '' : `:${i}`), `other ${i}`);
    localStorage.setItem(KEY, '{new bad');
    expect(readStoredDiagram(KEY)).toMatchObject({ status: 'rejected', preserved: false });
  });
});
