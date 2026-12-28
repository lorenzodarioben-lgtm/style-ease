import { describe, expect, it } from 'vitest';
import { createCatalogueQuery, readCatalogueQuery } from './catalogue-state.js';

describe('catalogue URL state', function () {
  it('reads only supported values from a catalogue URL', function () {
    expect(
      readCatalogueQuery({
        q: '  jacket ',
        category: 'T-Shirts,Tops,Tops,Unknown',
        collection: 'Tailoring,Unknown',
        fit: 'Oversized,Nope',
        color: 'Black,Blue',
        size: 'M,Invalid',
        price: 'Over $300',
        inStock: '1',
        sort: 'price-desc',
        view: 'editorial',
        page: '3'
      })
    ).toMatchObject({
      currentPage: 3,
      filters: {
        category: ['Tops'],
        collection: ['Tailoring'],
        color: ['Black', 'Blue'],
        fit: ['Oversized'],
        inStock: true,
        size: ['M']
      },
      searchQuery: 'jacket',
      sortBy: 'price-desc',
      viewMode: 'editorial'
    });
  });

  it('creates compact query strings without default values', function () {
    expect(
      createCatalogueQuery({
        currentPage: 2,
        filters: {
          category: ['Jackets'],
          collection: ['Tailoring'],
          color: [],
          fit: ['Tailored'],
          inStock: true,
          priceRange: null,
          size: ['M']
        },
        searchQuery: 'jacket',
        sortBy: 'price-desc',
        viewMode: 'index'
      })
    ).toEqual({
      category: 'Jackets',
      collection: 'Tailoring',
      fit: 'Tailored',
      inStock: '1',
      page: '2',
      q: 'jacket',
      size: 'M',
      sort: 'price-desc',
      view: 'index'
    });
    expect(
      createCatalogueQuery({ currentPage: 1, filters: {}, searchQuery: '', sortBy: 'featured' })
    ).toEqual({});
    expect(readCatalogueQuery({ view: 'globe' }).viewMode).toBe('globe');
    expect(
      createCatalogueQuery({
        currentPage: 1,
        filters: {},
        searchQuery: '',
        sortBy: 'featured',
        viewMode: 'globe'
      })
    ).toEqual({ view: 'globe' });
  });
});
