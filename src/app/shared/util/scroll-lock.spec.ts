import { lockPageScroll } from './scroll-lock';

describe('lockPageScroll', () => {
  const root = document.documentElement;
  const setViewportWidth = (clientWidth: number) =>
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: clientWidth });

  afterEach(() => {
    Reflect.deleteProperty(root, 'clientWidth');
  });

  it('pads the body with the scrollbar width and restores it', () => {
    setViewportWidth(window.innerWidth - 15);

    const release = lockPageScroll(document);
    expect(root.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('15px');

    release();
    expect(root.style.overflow).toBe('');
    expect(document.body.style.paddingRight).toBe('');
  });

  it('adds no padding without a scrollbar', () => {
    setViewportWidth(window.innerWidth);

    const release = lockPageScroll(document);
    expect(document.body.style.paddingRight).toBe('');
    release();
  });

  it('stays locked until the last lock is released, ignoring repeated releases', () => {
    const first = lockPageScroll(document);
    const second = lockPageScroll(document);

    first();
    first();
    expect(root.style.overflow).toBe('hidden');

    second();
    expect(root.style.overflow).toBe('');
  });
});
