/* palette-lab home: sheets that reach over each other. No dependency. */
(function () {
  'use strict';

  // The eight showcase palettes of the product.
  var PALETTES = [
    ['#FFD23F', '#FF7A1A', '#E83F6F', '#7B2CBF', '#2EC4B6'],
    ['#D4F25A', '#6BD49A', '#2E7D7A', '#173F4F', '#F2A2C0'],
    ['#1F2F6B', '#3E5FD9', '#7FB2F0', '#F2E86D', '#F36B4E'],
    ['#F7C4C0', '#EE6C6C', '#B3264B', '#5B1240', '#FFB347'],
    ['#0F4C45', '#1F9E89', '#8FD9B6', '#F4F0C8', '#E8505B'],
    ['#3D1F4A', '#8E3B7A', '#E06C9F', '#F9B4C6', '#FFF1D6'],
    ['#243B4A', '#47726A', '#D9C27E', '#E98A5B', '#B8D4E3'],
    ['#E9DFCB', '#C9B79C', '#8C7B6B', '#4F5D75', '#2D3142']
  ];
  var INK = '#08060C';
  var PAPER = '#FFFFFF';
  var COUNT = 5;

  var root = document.documentElement;
  var stage = document.getElementById('stage');
  if (!stage) return;

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var rowsMQ = window.matchMedia('(max-width: 999px), (max-aspect-ratio: 1/1)');
  var say = document.getElementById('say');

  // Per sheet: the flat color, and the plate that carries its print.
  var sheets = [], plates = [];
  for (var n = 1; n <= COUNT; n++) {
    sheets.push(stage.querySelector('.sheet.n' + n));
    plates.push(stage.querySelector('.specimen .plate.n' + n));
  }
  var seams = Array.prototype.slice.call(stage.querySelectorAll('.seam'));
  var slots = {};
  Array.prototype.forEach.call(stage.querySelectorAll('[data-slot]'), function (el) {
    slots[el.getAttribute('data-slot')] = el;
  });
  var nextButtons = Array.prototype.slice.call(stage.querySelectorAll('[data-next]'));

  /* ---------- color ---------- */

  function rgb(hex) {
    var h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function toHex(c) {
    return '#' + c.map(function (v) {
      var s = v.toString(16).toUpperCase();
      return s.length < 2 ? '0' + s : s;
    }).join('');
  }
  function luminance(c) {
    var l = c.map(function (v) {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  // The color between two: the plain midpoint of each channel.
  function between(a, b) {
    return a.map(function (v, i) { return Math.round((v + b[i]) / 2); });
  }
  function inkOn(c) {
    return contrast(c, rgb(INK)) >= contrast(c, rgb(PAPER)) ? INK : PAPER;
  }

  var current = 0;
  var shown = {};
  var colorTimers = [];

  function setText(slot, hex) {
    var el = slots[slot];
    if (!el) return;
    shown[slot] = hex;
    if (el.classList.contains('is-copied')) return;
    el.querySelector('[data-hex]').textContent = hex;
    el.setAttribute('aria-label', slot.charAt(0) === 'm' ? 'Copy ' + hex + ', the color between' : 'Copy ' + hex);
  }

  function setPalette(index, animate) {
    current = (index + PALETTES.length) % PALETTES.length;
    var colors = PALETTES[current].map(rgb);
    var step = animate && !reduceMQ.matches ? 70 : 0;
    colorTimers.forEach(clearTimeout);
    colorTimers = [];

    colors.forEach(function (c, i) {
      var k = i + 1;
      var on = inkOn(c);
      stage.style.setProperty('--c' + k, toHex(c));
      stage.style.setProperty('--o' + k, on);
      stage.style.setProperty('--v' + k, on === INK ? PAPER : INK);
      var apply = function () { setText('c' + k, toHex(c)); };
      if (step) colorTimers.push(setTimeout(apply, i * step + 200)); else apply();
      if (i < COUNT - 1) {
        var m = between(c, colors[i + 1]);
        stage.style.setProperty('--mo' + k, inkOn(m));
        var applyMid = function () { setText('m' + k, toHex(m)); };
        if (step) colorTimers.push(setTimeout(applyMid, i * step + 340)); else applyMid();
      }
    });

    var label = (current + 1) + '/' + PALETTES.length;
    nextButtons.forEach(function (b) {
      b.querySelector('[data-count]').textContent = label;
      b.setAttribute('aria-label', 'Next palette, showing ' + (current + 1) + ' of ' + PALETTES.length);
    });
    if (edges.length) fit();
  }

  nextButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      setPalette(current + 1, true);
      say.textContent = 'Palette ' + (current + 1) + ' of ' + PALETTES.length + ': ' + PALETTES[current].join(', ');
    });
  });

  /* ---------- copy a hex code ---------- */

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy refused'));
    });
  }

  Object.keys(slots).forEach(function (slot) {
    var el = slots[slot];
    var timer = 0;
    el.addEventListener('click', function () {
      var hex = shown[slot] || el.querySelector('[data-hex]').textContent;
      var done = function (word, spoken) {
        el.classList.add('is-copied');
        el.querySelector('[data-hex]').textContent = word;
        say.textContent = spoken;
        clearTimeout(timer);
        timer = setTimeout(function () {
          el.classList.remove('is-copied');
          setText(slot, shown[slot] || hex);
        }, 1300);
      };
      copyText(hex).then(
        function () { done('Copied', 'Copied ' + hex); },
        function () { done('Select it', 'Copy was refused. The code is ' + hex); }
      );
    });
  });

  /* ---------- sheets that reach over each other ---------- */

  // Near an overlap, the upper sheet reaches further over the one before it and
  // the color between them grows. The print never moves, and the reach stops
  // short of any small print, so nothing readable or clickable is disturbed.

  var rows = rowsMQ.matches;
  var W = 0, H = 0;
  var edges = [];       // leading edge of sheets 2 to 5, at rest
  var seamAt = [];      // resting position of each overlap, on the short axis
  var seamLean = [];    // lean of each overlap line, in degrees
  var limit = [0, 0, 0, 0]; // how far each overlap may grow, in pixels
  var open = [0, 0, 0, 0];
  var want = [0, 0, 0, 0];
  var pointer = null;   // {x, y} in stage coordinates
  var holdUntil = 0;
  var focusSeam = -1;
  var demo = { seam: -1, until: 0, next: -1, left: 8 };
  var lastTouch = 0;
  var byHand = 0;       // how far the pointer itself opens an overlap
  var arriving = false; // true while the stylesheet plays the entrance
  var raf = 0;
  var last = 0;

  function lean(el) { return parseFloat(getComputedStyle(el).rotate) || 0; }

  // The leading edge of a sheet (left edge in columns, top edge in rows) as a
  // function of the other axis, from its layout box and its lean.
  function edgeOf(plate) {
    var origin = getComputedStyle(plate).transformOrigin.split(' ').map(parseFloat);
    var r = lean(plate) * Math.PI / 180;
    var px = plate.offsetLeft + origin[0], py = plate.offsetTop + origin[1];
    var sin = Math.sin(r), cos = Math.cos(r);
    return rows
      ? function (x) { return py + ((x - px - origin[1] * sin) / cos) * sin - origin[1] * cos; }
      : function (y) { return px - origin[0] * cos - ((y - py + origin[0] * sin) / cos) * sin; };
  }

  function measure() {
    rows = rowsMQ.matches;
    W = stage.clientWidth;
    H = stage.clientHeight;
    edges = [];
    seamAt = [];
    seamLean = [];
    for (var k = 0; k < COUNT - 1; k++) {
      var a = plates[k], b = plates[k + 1];
      edges.push(edgeOf(b));
      seamAt.push(rows
        ? (a.offsetTop + a.offsetHeight + b.offsetTop) / 2
        : (a.offsetLeft + a.offsetWidth + b.offsetLeft) / 2);
      seamLean.push((lean(a) + lean(b)) / 2);
    }
  }

  function reach() { return rows ? H * 0.085 : W * 0.115; }
  function travel() { return rows ? Math.min(H * 0.032, 28) : Math.min(W * 0.03, 46); }

  // Room between the print on a sheet and the edge that comes over it.
  function room(el, edge, box) {
    var r = el.getBoundingClientRect();
    return rows
      ? Math.min(edge(r.left - box.left), edge(r.right - box.left)) - (r.bottom - box.top)
      : Math.min(edge(r.top - box.top), edge(r.bottom - box.top)) - (r.right - box.left);
  }

  // Small print is never covered. A headline word may be, as long as it still
  // reads at 3 to 1 on the color between.
  function fit() {
    if (arriving) return;
    var box = stage.getBoundingClientRect();
    var colors = PALETTES[current].map(rgb);
    for (var k = 0; k < COUNT - 1; k++) {
      var cap = travel();
      var small = stage.querySelectorAll('.plate.n' + (k + 1) + ' .hex, .plate.n' + (k + 1) + ' .btn, .plate.n' + (k + 1) + ' .lead__text');
      for (var i = 0; i < small.length; i++) {
        if (small[i].offsetParent === null) continue;
        // a hex code is measured by its text, not by its larger touch area
        cap = Math.min(cap, room(small[i].querySelector('[data-hex]') || small[i], edges[k], box) - 6);
      }
      var word = stage.querySelector('.plate.n' + (k + 1) + ' .word');
      var reads = contrast(rgb(inkOn(colors[k])), between(colors[k], colors[k + 1])) >= 3;
      if (word && !reads) cap = Math.min(cap, room(word, edges[k], box) - 4);
      limit[k] = Math.max(0, cap);
    }
  }

  function smooth(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }

  function aim(now) {
    byHand = 0;
    for (var k = 0; k < COUNT - 1; k++) {
      var v = 0;
      if (pointer) {
        var tan = Math.tan(seamLean[k] * Math.PI / 180);
        var d = rows
          ? Math.abs(pointer.y - (seamAt[k] + (pointer.x - W / 2) * tan))
          : Math.abs(pointer.x - (seamAt[k] - (pointer.y - H / 2) * tan));
        v = smooth(1 - d / reach());
        byHand = Math.max(byHand, v);
      }
      if (focusSeam === k) v = 1;
      if (demo.seam === k && now < demo.until) v = 1;
      want[k] = v;
    }
  }

  function place() {
    for (var k = 0; k < COUNT - 1; k++) {
      var g = limit[k] * open[k];
      sheets[k + 1].style.setProperty('--g', g < 0.05 ? '0px' : g.toFixed(2) + 'px');
    }
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min(64, now - (last || now));
    last = now;

    if (pointer && pointer.release && now > holdUntil) pointer = null;
    if (demo.seam >= 0 && now >= demo.until) demo.seam = -1;

    aim(now);
    // once a visitor has opened an overlap, the hint has done its job
    if (demo.left && (focusSeam >= 0 || (byHand > 0.6 && now - lastTouch < 1000))) demo.left = 0;
    var busy = false;
    var ease = 1 - Math.exp(-dt / 120);
    for (var k = 0; k < COUNT - 1; k++) {
      open[k] += (want[k] - open[k]) * ease;
      if (Math.abs(want[k] - open[k]) < 0.002) open[k] = want[k]; else busy = true;
    }
    place();
    if (demo.seam >= 0 || (pointer && pointer.release)) busy = true;

    if (busy) run(); else last = 0;
  }

  function run() {
    if (raf || arriving || reduceMQ.matches) return;
    raf = requestAnimationFrame(frame);
  }

  function onPoint(e) {
    if (reduceMQ.matches) return;
    var box = stage.getBoundingClientRect();
    pointer = { x: e.clientX - box.left, y: e.clientY - box.top, release: false };
    lastTouch = performance.now();
    if (e.pointerType !== 'mouse') {
      pointer.release = true;
      holdUntil = lastTouch + 900;
    }
    run();
  }
  function onLeave(e) {
    if (e.pointerType === 'mouse') { pointer = null; run(); }
  }

  stage.addEventListener('pointermove', onPoint, { passive: true });
  stage.addEventListener('pointerdown', onPoint, { passive: true });
  stage.addEventListener('pointerleave', onLeave);
  root.addEventListener('mouseleave', function () { pointer = null; run(); });

  seams.forEach(function (s, k) {
    var b = s.querySelector('button');
    b.addEventListener('focus', function () {
      if (reduceMQ.matches || !b.matches(':focus-visible')) return;
      focusSeam = k; run();
    });
    b.addEventListener('blur', function () { if (focusSeam === k) { focusSeam = -1; run(); } });
  });

  // Now and then, while nobody has tried it, one overlap shows the move:
  // each overlap twice at most, then the page stays still.
  function hint() {
    if (!demo.left) return;
    var now = performance.now();
    if (!reduceMQ.matches && !document.hidden && focusSeam < 0 && !arriving && now - lastTouch > 5000) {
      demo.left -= 1;
      demo.next = (demo.next + 1) % (COUNT - 1);
      demo.seam = demo.next;
      demo.until = now + 1600;
      run();
    }
    setTimeout(hint, 7000);
  }

  function settle() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    pointer = null;
    demo.seam = -1;
    open = [0, 0, 0, 0];
    want = [0, 0, 0, 0];
    place();
  }

  function arrived() {
    if (!arriving) return;
    arriving = false;
    root.classList.remove('is-arriving');
    measure();
    fit();
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var was = rows;
      measure();
      if (was !== rows) settle();
      fit();
    }, 120);
  });
  var onMotionPref = function () { if (reduceMQ.matches) { arrived(); settle(); } };
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onMotionPref);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  /* ---------- start ---------- */

  setPalette(0, false);
  measure();

  arriving = root.classList.contains('is-arriving') && !reduceMQ.matches;
  if (arriving) {
    // The stylesheet plays the entrance; the class comes off once it has ended.
    setTimeout(arrived, 1300);
  } else {
    root.classList.remove('is-arriving');
    fit();
  }
  setTimeout(hint, 6500);
})();
