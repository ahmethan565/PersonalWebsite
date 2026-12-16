// Mouse-following dots, header scroll progress, and a portrait hover that reacts
// only to the visible pixels of the cut-out photo.
(function () {
  'use strict';
  var root = document.documentElement;
  var page = document.getElementById('page');
  var portrait = document.getElementById('portrait');
  var img = portrait ? portrait.querySelector('img') : null;
  var alpha = null;

  function readAlpha() {
    if (alpha || !img || !img.complete || !img.naturalWidth) return alpha;
    try {
      var c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      var g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      alpha = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
    } catch (e) {
      alpha = { box: true }; // pixels not readable: fall back to the whole box
    }
    return alpha;
  }

  function hitPortrait(x, y) {
    if (!img) return;
    var r = img.getBoundingClientRect();
    var hot = false;
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
      var a = readAlpha();
      if (a && a.box) hot = true;
      else if (a) {
        var px = Math.floor((x - r.left) / r.width * a.w);
        var py = Math.floor((y - r.top) / r.height * a.h);
        var rad = portrait.classList.contains('is-hot') ? 14 : 0; // tolerance once active, so edges do not flicker
        for (var dy = -rad; dy <= rad && !hot; dy += 7) {
          for (var dx = -rad; dx <= rad && !hot; dx += 7) {
            var qx = px + dx, qy = py + dy;
            if (qx >= 0 && qy >= 0 && qx < a.w && qy < a.h && a.d[(qy * a.w + qx) * 4 + 3] > 40) hot = true;
          }
        }
      }
    }
    portrait.classList.toggle('is-hot', hot);
  }

  var raf = 0, lastX = 0, lastY = 0;
  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    lastX = e.clientX; lastY = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (page) {
        var r = page.getBoundingClientRect();
        page.style.setProperty('--mx', (lastX - r.left) + 'px');
        page.style.setProperty('--my', (lastY - r.top) + 'px');
      }
      hitPortrait(lastX, lastY);
    });
  }

  function onLeave() {
    if (page) { page.style.setProperty('--mx', '-999px'); page.style.setProperty('--my', '-999px'); }
    if (portrait) portrait.classList.remove('is-hot');
  }

  function onScroll() {
    var max = root.scrollHeight - root.clientHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    root.style.setProperty('--p', p.toFixed(4));
    if (lastX || lastY) onMove({ clientX: lastX, clientY: lastY });
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
