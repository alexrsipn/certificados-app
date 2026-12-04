import { paginate } from './paginate';

describe('paginate', () => {
  const items = Array.from({ length: 25 }, (_, index) => index + 1);

  it('returns the requested slice and the unpaginated total', () => {
    const page = paginate(items, { page: 2, pageSize: 10 });
    expect(page.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(page.total).toBe(25);
    expect(page.page).toBe(2);
    expect(page.pageSize).toBe(10);
  });

  it('returns a partial last page', () => {
    expect(paginate(items, { page: 3, pageSize: 10 }).items).toEqual([21, 22, 23, 24, 25]);
  });

  it('returns no items when the page is out of range but keeps the total', () => {
    const page = paginate(items, { page: 9, pageSize: 10 });
    expect(page.items).toEqual([]);
    expect(page.total).toBe(25);
  });

  it('normalizes invalid page and page size', () => {
    const page = paginate(items, { page: 0, pageSize: 0 });
    expect(page.page).toBe(1);
    expect(page.pageSize).toBe(1);
    expect(page.items).toEqual([1]);
  });
});
