// Shared motion helpers. Everything here writes only `transform` and `translate`, which browsers
// move without laying out or repainting the page, and the frame loop sleeps when nothing moves.

const SETTLED = 0.2;
const active = new Set();
var frame = 0;
var lastTime = 0;

function matches(query) {
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia(query).matches;
}

export function prefersReducedMotion() {
  return matches('(prefers-reduced-motion: reduce)');
}

export function hasFinePointer() {
  return matches('(hover: hover) and (pointer: fine)');
}

function tick(time) {
  var elapsed = Math.min(64, time - lastTime || 16);

  lastTime = time;
  active.forEach(function (follower) {
    follower.step(elapsed);
  });
  frame = active.size ? requestAnimationFrame(tick) : 0;
}

function wake(follower) {
  active.add(follower);

  if (!frame) {
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

// Eases a point towards wherever it was last sent. `speed` is how quickly it closes the gap, and
// the easing is the same at 60 and 144 frames a second.
export function createFollower(apply, speed) {
  var rate = (speed || 8) / 1000;
  var follower = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    to: function (x, y) {
      follower.targetX = x;
      follower.targetY = y;
      wake(follower);
    },
    jump: function (x, y) {
      follower.x = follower.targetX = x;
      follower.y = follower.targetY = y;
      apply(x, y, 0, 0);
    },
    stop: function () {
      active.delete(follower);
    },
    step: function (elapsed) {
      var ease = 1 - Math.exp(-elapsed * rate);
      var moveX = (follower.targetX - follower.x) * ease;
      var moveY = (follower.targetY - follower.y) * ease;

      follower.x += moveX;
      follower.y += moveY;

      if (
        Math.abs(follower.targetX - follower.x) < SETTLED &&
        Math.abs(follower.targetY - follower.y) < SETTLED
      ) {
        follower.x = follower.targetX;
        follower.y = follower.targetY;
        moveX = moveY = 0;
        active.delete(follower);
      }

      apply(follower.x, follower.y, moveX / elapsed, moveY / elapsed);
    }
  };

  return follower;
}
