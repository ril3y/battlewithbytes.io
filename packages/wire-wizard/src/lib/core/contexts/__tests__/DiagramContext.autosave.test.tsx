import React from 'react';
import { render } from '@testing-library/react';
import { DiagramProvider } from '../DiagramContext';
import { REJECTED_STORAGE_SUFFIX } from '../../../persistence/fileOperations';

const KEY = 'ww-autosave-test';
// Invalid (blocks is not an array) and larger than the default diagram the
// editor would autosave, so a write to KEY could succeed even near quota.
const ORIGINAL = JSON.stringify({ blocks: 'corrupt', wires: [], padding: 'x'.repeat(50_000) });

beforeEach(() => {
  localStorage.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('DiagramProvider autosave with an invalid stored diagram', () => {
  it('does not overwrite the original when its backup failed', () => {
    localStorage.setItem(KEY, ORIGINAL);
    const realSetItem = Storage.prototype.setItem;
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key.endsWith(REJECTED_STORAGE_SUFFIX)) throw new DOMException('quota', 'QuotaExceededError');
      return realSetItem.call(this, key, value);
    });

    render(<DiagramProvider storageKey={KEY}><div /></DiagramProvider>);

    expect(localStorage.getItem(KEY)).toBe(ORIGINAL);
  });

  it('starts fresh and autosaves once the original is backed up', () => {
    localStorage.setItem(KEY, ORIGINAL);

    render(<DiagramProvider storageKey={KEY}><div /></DiagramProvider>);

    expect(localStorage.getItem(KEY + REJECTED_STORAGE_SUFFIX)).toBe(ORIGINAL);
    expect(localStorage.getItem(KEY)).not.toBe(ORIGINAL);
    expect(JSON.parse(localStorage.getItem(KEY)!).blocks).toEqual(expect.any(Array));
  });
});
