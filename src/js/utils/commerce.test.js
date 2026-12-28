import { afterEach, describe, expect, it } from 'vitest';
import {
  calculateOrderBreakdown,
  formatMoney,
  getExpressThresholdStatus,
  setCurrency,
  setMeasurementUnit,
  userPreferences,
  validatePromoCode
} from './commerce.js';

describe('commerce preferences, promo codes and shipping calculations', function () {
  afterEach(function () {
    setCurrency('USD');
    setMeasurementUnit('cm');
  });

  it('formats money across supported currencies and ignores unknown codes', function () {
    expect(formatMoney(100)).toBe('$100.00');
    expect(setCurrency('AUD')).toBe(true);
    expect(formatMoney(100)).toBe('A$154.00');
    expect(setCurrency('EUR')).toBe(true);
    expect(formatMoney(100)).toBe('€92.00');
    expect(setCurrency('GBP')).toBe(true);
    expect(formatMoney(100)).toBe('£79.00');
    expect(setCurrency('XYZ')).toBe(false);
    expect(userPreferences.currency).toBe('GBP');
  });

  it('validates demo promo codes and minimum subtotal rules', function () {
    expect(validatePromoCode('', 100).ok).toBe(false);
    expect(validatePromoCode('INVALID', 100).ok).toBe(false);
    expect(validatePromoCode('thecut15', 100)).toMatchObject({ ok: true });
    expect(validatePromoCode('ARCHIVE50', 180).ok).toBe(false);
    expect(validatePromoCode('ARCHIVE50', 320).ok).toBe(true);
    expect(validatePromoCode('freeship', 75).ok).toBe(true);
  });

  it('calculates order breakdowns with promo discounts, shipping tiers and gift packaging', function () {
    var standard = calculateOrderBreakdown({
      packagingOption: 'standard',
      promoCode: 'THECUT15',
      shippingMethod: 'standard',
      subtotal: 100
    });

    expect(standard).toMatchObject({
      discount: 15,
      packagingCost: 0,
      promoCode: 'THECUT15',
      shippingCost: 15,
      subtotal: 100,
      total: 100
    });

    var expressFree = calculateOrderBreakdown({
      packagingOption: 'garment-bag',
      promoCode: 'ARCHIVE50',
      shippingMethod: 'express',
      subtotal: 350
    });

    expect(expressFree).toMatchObject({
      discount: 50,
      packagingCost: 12,
      promoCode: 'ARCHIVE50',
      shippingCost: 0,
      subtotal: 350,
      total: 312
    });

    var freeShipPromo = calculateOrderBreakdown({
      promoCode: 'FREESHIP',
      shippingMethod: 'express',
      subtotal: 80
    });

    expect(freeShipPromo.shippingCost).toBe(0);
    expect(freeShipPromo.total).toBe(80);
  });

  it('tracks progress toward complimentary express courier', function () {
    expect(getExpressThresholdStatus(150)).toEqual({
      progress: 50,
      remaining: 150,
      unlocked: false
    });
    expect(getExpressThresholdStatus(320)).toEqual({
      progress: 100,
      remaining: 0,
      unlocked: true
    });
    expect(getExpressThresholdStatus(50, 'FREESHIP')).toEqual({
      progress: 100,
      remaining: 0,
      unlocked: true
    });
  });
});
