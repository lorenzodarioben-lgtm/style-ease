import { describe, expect, it, vi } from 'vitest';
import CommandPalette from './command-palette.js';

describe('editorial command palette', function () {
  it('groups styles, capsules, categories and actions for a query', function () {
    var state = Object.assign(CommandPalette.data(), {
      cartCount: 2,
      query: 'wool'
    });

    state.trimmedQuery = CommandPalette.computed.trimmedQuery.call(state);
    state.lowerQuery = CommandPalette.computed.lowerQuery.call(state);
    state.matchedProducts = CommandPalette.computed.matchedProducts.call(state);
    state.matchedCapsules = CommandPalette.computed.matchedCapsules.call(state);
    state.matchedCategories = CommandPalette.computed.matchedCategories.call(state);
    state.matchedActions = CommandPalette.computed.matchedActions.call(state);

    var sections = CommandPalette.computed.sections.call(state);
    var styleSection = sections.find(function (section) {
      return section.id === 'styles';
    });

    expect(styleSection).toBeTruthy();
    expect(styleSection.items.length).toBeGreaterThan(0);
    expect(
      styleSection.items.some(function (item) {
        return item.title === 'Cantilever Wool Overcoat';
      })
    ).toBe(true);
  });

  it('opens on Cmd/Ctrl+K and slash shortcut outside editable fields', function () {
    var emit = vi.fn();
    var close = vi.fn();
    var context = {
      $emit: emit,
      close: close,
      isOpen: false
    };

    var preventCmd = vi.fn();
    CommandPalette.methods.handleGlobalKeydown.call(context, {
      key: 'k',
      metaKey: true,
      preventDefault: preventCmd
    });
    expect(preventCmd).toHaveBeenCalledOnce();
    expect(emit).toHaveBeenCalledWith('open');

    var preventSlash = vi.fn();
    CommandPalette.methods.handleGlobalKeydown.call(context, {
      key: '/',
      preventDefault: preventSlash,
      target: { tagName: 'BODY' }
    });
    expect(preventSlash).toHaveBeenCalledOnce();
    expect(emit).toHaveBeenCalledTimes(2);

    var preventInInput = vi.fn();
    CommandPalette.methods.handleGlobalKeydown.call(context, {
      key: '/',
      preventDefault: preventInInput,
      target: { tagName: 'INPUT' }
    });
    expect(preventInInput).not.toHaveBeenCalled();
  });

  it('executes route and bag actions and closes cleanly', function () {
    var emit = vi.fn();
    var push = vi.fn();
    var close = vi.fn();
    var context = Object.assign(CommandPalette.data(), {
      $emit: emit,
      $router: { push: push },
      close: close,
      saveRecent: vi.fn(),
      trimmedQuery: 'archive'
    });

    CommandPalette.methods.executeItem.call(context, {
      action: 'route',
      to: '/archive'
    });
    expect(push).toHaveBeenCalledWith('/archive');
    expect(close).toHaveBeenCalledOnce();

    CommandPalette.methods.executeItem.call(context, { action: 'cart' });
    expect(emit).toHaveBeenCalledWith('open-cart');
  });
});
