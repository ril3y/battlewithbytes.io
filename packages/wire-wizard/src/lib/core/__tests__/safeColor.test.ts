import { isSafeColor } from '../safeColor';

describe('isSafeColor', () => {
  it.each(['#fff', '#FFFF', '#f1c40f', '#f1c40f88', 'rgb(1, 2, 3)', 'hsla(10, 20%, 30%, 0.5)', 'blue', 'RebeccaPurple', 'transparent'])(
    'accepts %s', (c) => expect(isSafeColor(c)).toBe(true),
  );
  it.each(['blu', 'bluee', 'notacolor', '#12', '#12345', 'url(#x)', 'var(--x)', '"><x', '', null])(
    'rejects %p', (c) => expect(isSafeColor(c)).toBe(false),
  );
});
