import { describe, expect, it } from 'vitest';
import { products } from '../data/catalog.js';
import { createStorefrontStore } from '../store/storefront.js';
import { readStorefrontState, saveStorefrontState } from '../store/storage.js';
import {
  buildProductStudioRoute,
  buildStudioRoute,
  composeHarmonizedLook,
  composeLookFromProduct,
  CURATED_STUDIO_LOOKS,
  extractLookPalette,
  parseStudioRouteQuery,
  slotsToProductList
} from './studio.js';

describe('style studio composition, sharing and saved looks', function () {
  it('composes a full 5-piece harmonized look from the 96-piece catalog', function () {
    var look = composeHarmonizedLook({
      collection: 'Tailoring',
      rng: function () {
        return 0.4;
      }
    });
    var items = slotsToProductList(look.slots);

    expect(items).toHaveLength(5);
    expect(new Set(items.map((item) => item.id)).size).toBe(5);
    expect(extractLookPalette(items).length).toBeGreaterThan(0);
  });

  it('seeds a complete look directly from any product and round-trips through URL query', function () {
    var moto = products.find(function (item) {
      return item.id === 26;
    });
    var composed = composeLookFromProduct(moto, function () {
      return 0.2;
    });
    var items = slotsToProductList(composed.slots);

    expect(items.some((item) => item.id === 26)).toBe(true);
    expect(items).toHaveLength(5);

    var route = buildProductStudioRoute(moto);
    var parsed = parseStudioRouteQuery(route.query);

    expect(parsed).not.toBeNull();
    expect(slotsToProductList(parsed.slots).map((item) => item.id)).toEqual(
      items.map((item) => item.id)
    );
  });

  it('validates all curated studio presets against real catalog ids and drops invalid query ids', function () {
    CURATED_STUDIO_LOOKS.forEach(function (preset) {
      var parsed = parseStudioRouteQuery(buildStudioRoute(preset.itemIds, preset.title).query);

      expect(parsed).not.toBeNull();
      expect(slotsToProductList(parsed.slots)).toHaveLength(5);
    });

    var sanitized = parseStudioRouteQuery({ items: '26,999999,abc,95', title: '  Tabi   Moto  ' });

    expect(sanitized.title).toBe('Tabi Moto');
    expect(slotsToProductList(sanitized.slots).map((item) => item.id)).toEqual([26, 95]);
  });

  it('persists and restores saved looks cleanly in storefront store and storage', function () {
    var memory = {};
    var storage = {
      getItem: function (key) {
        return memory[key] || null;
      },
      setItem: function (key, val) {
        memory[key] = val;
      }
    };
    var store = createStorefrontStore();
    var saved = store.saveLook({ itemIds: [26, 23, 36, 46, 49], title: 'Shearline Study' });

    expect(saved).not.toBeNull();
    expect(store.state.savedLooks).toHaveLength(1);

    saveStorefrontState(store.state, storage);

    var restored = readStorefrontState(storage);

    expect(restored.savedLooks).toHaveLength(1);
    expect(restored.savedLooks[0].title).toBe('Shearline Study');
    expect(restored.savedLooks[0].itemIds).toEqual([26, 23, 36, 46, 49]);

    expect(store.removeSavedLook(saved.id)).toBe(true);
    expect(store.state.savedLooks).toHaveLength(0);
  });
});
