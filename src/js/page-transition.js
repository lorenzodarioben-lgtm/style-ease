import { nextTick } from 'vue';

// Cross-fades between pages. When a visitor opens or leaves a product, its photograph travels
// between the two. Browsers without View Transitions simply change page.

const PHOTO_NAME = 'product-photo';
const RENDER_TIMEOUT_MS = 1000;
var announceRender = null;

function getProductId(route) {
  return route && route.path.indexOf('/product/') === 0 ? String(route.params.id) : '';
}

function findVisiblePhoto(productId) {
  return Array.from(document.querySelectorAll('[data-photo]')).find(function (photo) {
    var box = photo.getBoundingClientRect();

    return (
      photo.dataset.photo === productId &&
      box.width > 0 &&
      box.bottom > 0 &&
      box.top < window.innerHeight
    );
  });
}

function nameOnly(photo) {
  document.querySelectorAll('[data-photo]').forEach(function (candidate) {
    candidate.style.viewTransitionName = '';
  });

  if (photo) {
    photo.style.viewTransitionName = PHOTO_NAME;
  }
}

function waitForRender() {
  return new Promise(function (resolve) {
    var timer = setTimeout(resolve, RENDER_TIMEOUT_MS);

    announceRender = function () {
      nextTick()
        .then(nextTick)
        .then(function () {
          // The router restores the scroll position in its own tick, after the page renders.
          setTimeout(function () {
            clearTimeout(timer);
            resolve();
          }, 0);
        });
    };
  });
}

export function canTransition(to, from) {
  return (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    from.matched.length > 0 &&
    to.path !== from.path &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function startPageTransition(to, from) {
  if (!canTransition(to, from)) {
    return undefined;
  }

  var productId = getProductId(to) || getProductId(from);

  nameOnly(productId ? findVisiblePhoto(productId) : null);

  return new Promise(function (resolve) {
    var transition = document.startViewTransition(function () {
      var rendered = waitForRender();

      resolve();

      return rendered.then(function () {
        nameOnly(productId ? findVisiblePhoto(productId) : null);
      });
    });

    // A skipped transition still changes the page, so its rejection needs no handling.
    transition.ready.catch(function () {});
    transition.finished
      .catch(function () {})
      .then(function () {
        nameOnly(null);
      });
  });
}

export function finishPageTransition() {
  if (announceRender) {
    announceRender();
    announceRender = null;
  }
}
