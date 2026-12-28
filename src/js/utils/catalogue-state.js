import { filterOptions } from '../data/catalog.js';
import { createEmptyFilters } from './catalog-utils.js';

const SORT_OPTIONS = ['featured', 'newest', 'price-asc', 'price-desc', 'name'];
const VIEW_OPTIONS = ['grid', 'editorial', 'index', 'globe'];
const CATEGORY_ALIASES = {
  'T-Shirts': 'Tops'
};

function asString(value) {
  return Array.isArray(value) ? value[0] || '' : typeof value === 'string' ? value : '';
}

function readList(value, allowedValues, aliases) {
  return Array.from(
    new Set(
      asString(value)
        .split(',')
        .map(function (item) {
          return (aliases && aliases[item]) || item;
        })
        .filter(function (item) {
          return allowedValues.indexOf(item) > -1;
        })
    )
  );
}

function readPriceRange(value) {
  return (
    filterOptions.priceRanges.find(function (range) {
      return range.label === asString(value);
    }) || null
  );
}

function writeList(values) {
  return Array.isArray(values) && values.length ? values.join(',') : undefined;
}

export function createCatalogueQuery(state) {
  var filters = state.filters || createEmptyFilters();
  var query = {};

  if (state.searchQuery) {
    query.q = state.searchQuery;
  }

  if (filters.category && filters.category.length) {
    query.category = writeList(filters.category);
  }

  if (filters.collection && filters.collection.length) {
    query.collection = writeList(filters.collection);
  }

  if (filters.fit && filters.fit.length) {
    query.fit = writeList(filters.fit);
  }

  if (filters.size && filters.size.length) {
    query.size = writeList(filters.size);
  }

  if (filters.color && filters.color.length) {
    query.color = writeList(filters.color);
  }

  if (filters.priceRange) {
    query.price = filters.priceRange.label;
  }

  if (filters.inStock) {
    query.inStock = '1';
  }

  if (state.sortBy && state.sortBy !== 'featured') {
    query.sort = state.sortBy;
  }

  if (state.viewMode && state.viewMode !== 'grid' && VIEW_OPTIONS.indexOf(state.viewMode) > -1) {
    query.view = state.viewMode;
  }

  if (Number(state.currentPage) > 1) {
    query.page = String(state.currentPage);
  }

  return query;
}

export function readCatalogueQuery(query) {
  var source = query || {};
  var page = Number.parseInt(asString(source.page), 10);
  var view = asString(source.view);

  return {
    currentPage: Number.isFinite(page) && page > 0 ? page : 1,
    filters: {
      category: readList(source.category, filterOptions.categories, CATEGORY_ALIASES),
      collection: readList(source.collection, filterOptions.collections),
      color: readList(source.color, filterOptions.colors),
      fit: readList(source.fit, filterOptions.fits),
      inStock: asString(source.inStock) === '1',
      priceRange: readPriceRange(source.price),
      size: readList(source.size, filterOptions.sizes)
    },
    searchQuery: asString(source.q).trim(),
    sortBy: SORT_OPTIONS.indexOf(asString(source.sort)) > -1 ? asString(source.sort) : 'featured',
    viewMode: VIEW_OPTIONS.indexOf(view) > -1 ? view : 'grid'
  };
}
