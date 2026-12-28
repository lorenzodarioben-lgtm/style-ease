import { describe, expect, it } from 'vitest';
import { products } from './catalog.js';
import { findJournalEssay, journalEssays } from './journal.js';
import { lookbookSpreads } from './lookbook.js';
import {
  getMaterialBySlug,
  getMaterialForProduct,
  getProductsForMaterial,
  materialsArchive
} from './materials.js';
import { getFitFeedbackSummary } from '../utils/catalog-utils.js';

describe('materials lab, journal archive and fit feedback', function () {
  it('maps every material pillar to real catalog styles', function () {
    expect(materialsArchive).toHaveLength(6);

    materialsArchive.forEach(function (study) {
      expect(getMaterialBySlug(study.slug)).toBe(study);
      expect(getProductsForMaterial(study).length).toBeGreaterThan(0);
    });

    var moto = products.find((p) => p.id === 26);
    var knit = products.find((p) => p.id === 30);

    expect(getMaterialForProduct(moto).slug).toBe('calfskin');
    expect(getMaterialForProduct(knit).slug).toBe('knitwear');
  });

  it('resolves all four journal essays with valid lookbook spreads and product references', function () {
    expect(journalEssays).toHaveLength(4);

    journalEssays.forEach(function (essay) {
      expect(findJournalEssay(essay.slug)).toBe(essay);
      expect(lookbookSpreads.some((spread) => spread.id === essay.spreadId)).toBe(true);
      essay.productIds.forEach(function (id) {
        expect(products.some((product) => product.id === id)).toBe(true);
      });
    });
  });

  it('computes accurate community fit feedback summaries from reviews', function () {
    expect(getFitFeedbackSummary([{ rating: 5, comment: 'Great' }])).toBeNull();
    expect(
      getFitFeedbackSummary([
        { rating: 5, fit: 'true' },
        { rating: 4, fit: 'large' }
      ])
    ).toEqual({
      count: 2,
      counts: { large: 1, small: 0, true: 1 },
      label: 'Runs large',
      position: 75
    });
    expect(getFitFeedbackSummary([{ rating: 4, fit: 'small' }]).label).toBe('Runs small');
  });
});
