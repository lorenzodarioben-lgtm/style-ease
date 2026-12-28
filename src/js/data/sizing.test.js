import { describe, expect, it } from 'vitest';
import { products } from './catalog.js';
import { collections, findCollectionBySlug } from './collections.js';
import { findProductById } from '../utils/catalog-utils.js';
import { formatMeasure, getMeasurementTable, recommendSize, supportsFitFinder } from './sizing.js';

describe('garment sizing and collections', function () {
  it('formats measurements in centimetres and inches', function () {
    expect(formatMeasure(108, 'cm')).toBe('108 cm');
    expect(formatMeasure(108, 'in')).toBe('42.5 in');
    expect(formatMeasure('M', 'in')).toBe('M');
  });

  it('builds garment-specific measurement tables for apparel, denim and footwear', function () {
    var coat = findProductById(25);
    var denim = findProductById(34);
    var boots = findProductById(45);
    var coatTable = getMeasurementTable(coat);
    var denimTable = getMeasurementTable(denim);
    var bootTable = getMeasurementTable(boots);

    expect(coatTable.columns).toEqual(['Size', 'Chest', 'Shoulder', 'Length', 'Sleeve']);
    expect(coatTable.rows).toHaveLength(coat.sizes.length);
    expect(denimTable.columns).toEqual(['Size', 'Waist', 'Front rise', 'Inseam', 'Hem width']);
    expect(bootTable.columns).toEqual(['US', 'EU', 'Foot length']);
  });

  it('recommends a valid available size adjusted for garment silhouette', function () {
    var oversizedTee = findProductById(21);
    var slimJeans = findProductById(3);
    var wallet = findProductById(16);

    expect(supportsFitFinder(oversizedTee)).toBe(true);
    expect(supportsFitFinder(wallet)).toBe(false);

    var closeRec = recommendSize(oversizedTee, {
      heightCm: 175,
      weightKg: 70,
      preference: 'close'
    });
    var generousRec = recommendSize(oversizedTee, {
      heightCm: 185,
      weightKg: 92,
      preference: 'generous'
    });
    var denimRec = recommendSize(slimJeans, {
      heightCm: 180,
      weightKg: 78,
      preference: 'standard'
    });

    expect(oversizedTee.sizes).toContain(closeRec.size);
    expect(oversizedTee.sizes).toContain(generousRec.size);
    expect(slimJeans.sizes).toContain(denimRec.size);
    expect(closeRec.size).not.toBe(generousRec.size);
  });

  it('maps every catalogue product to a valid capsule collection', function () {
    var names = collections.map(function (c) {
      return c.name;
    });

    expect(findCollectionBySlug('tailoring').name).toBe('Tailoring');
    products.forEach(function (product) {
      expect(names).toContain(product.collection);
    });
  });
});
