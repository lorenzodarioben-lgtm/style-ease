import { describe, expect, it, vi } from 'vitest';
import { lookbookSpreads } from '../data/lookbook.js';
import LookbookSpread from '../components/lookbook-spread.js';
import LookbookPage from './lookbook.js';

describe('lookbook colour-peel blade and shoppable spreads', function () {
  it('clamps peel positions and responds to keyboard slider navigation', function () {
    var spread = lookbookSpreads[0];
    var data = LookbookSpread.data.call({ peelOverride: null, spread: spread });
    var context = Object.assign(data, { spread: spread });
    var preventDefault = vi.fn();

    context.peel = 100;
    LookbookSpread.methods.onBladeKeydown.call(context, {
      key: 'ArrowLeft',
      preventDefault: preventDefault,
      shiftKey: true
    });
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(context.peel).toBe(85);

    LookbookSpread.methods.onBladeKeydown.call(context, {
      key: 'Home',
      preventDefault: vi.fn()
    });
    expect(context.peel).toBe(0);

    LookbookSpread.methods.onBladeKeydown.call(context, {
      key: 'End',
      preventDefault: vi.fn()
    });
    expect(context.peel).toBe(100);
  });

  it('resolves lookbook spreads and emits all available pieces on Add Full Look', function () {
    var pageData = LookbookPage.data();
    var allSpreads = LookbookPage.computed.visibleSpreads.call(pageData);

    expect(allSpreads).toHaveLength(8);

    var spreadFour = lookbookSpreads[3];
    var data = LookbookSpread.data.call({ peelOverride: null, spread: spreadFour });
    var resolvedPins = LookbookSpread.computed.resolvedPins.call({ spread: spreadFour });
    var availablePins = LookbookSpread.computed.availablePins.call({ resolvedPins: resolvedPins });
    var emit = vi.fn();

    expect(resolvedPins).toHaveLength(4);
    expect(availablePins).toHaveLength(3);

    var context = Object.assign(data, {
      $emit: emit,
      availablePins: availablePins,
      getSelectedSize: LookbookSpread.methods.getSelectedSize,
      spread: spreadFour
    });

    LookbookSpread.methods.addFullLook.call(context);

    expect(emit).toHaveBeenCalledWith(
      'add-look-to-cart',
      expect.objectContaining({
        items: expect.any(Array),
        title: expect.stringContaining('Look 04')
      })
    );
    expect(emit.mock.calls[0][1].items).toHaveLength(3);
  });
});
