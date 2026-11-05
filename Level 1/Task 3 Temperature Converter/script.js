(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('form'), input = $('value'), error = $('error'), results = $('results');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ABS_ZERO_C = -273.15;
  const EPS = 1e-9;                       // guards against floating-point noise at the limit
  const LIMITS = { C: '-273.15 °C', F: '-459.67 °F', K: '0 K' };
  const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;

  /* ---- conversion: always go through Celsius ---- */
  const toC = { C: (v) => v, F: (v) => (v - 32) * 5 / 9, K: (v) => v - 273.15 };
  const fromC = { C: (c) => c, F: (c) => c * 9 / 5 + 32, K: (c) => c + 273.15 };
  const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  const unit = () => form.elements.unit.value;

  /* ---- validation: returns {ok, value} or {ok:false, message} ---- */
  function validate(raw) {
    const text = raw.trim().replace('\u2212', '-').replace(',', '.');   // accept "−" and decimal comma
    if (text === '') return { ok: false, message: 'Please enter a temperature value.' };
    if (!NUMBER.test(text)) return { ok: false, message: 'Numbers only, please. Example: 25 or -40.5' };
    const v = parseFloat(text);
    if (!Number.isFinite(v) || Math.abs(v) > 1e12) return { ok: false, message: 'That number is too large. Try something smaller.' };
    const c = toC[unit()](v);
    if (c < ABS_ZERO_C - EPS) {
      return { ok: false, message: `That is below absolute zero (${LIMITS[unit()]}), the lowest temperature possible.` };
    }
    return { ok: true, value: v };
  }

  function showError(message) {
    error.textContent = message || '';
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  /* ---- result display ---- */
  function tween(el, to) {
    const t0 = performance.now(), from = parseFloat(el.dataset.v || '0');
    el.dataset.v = to;
    const tick = (t) => {
      const p = reduce ? 1 : Math.min((t - t0) / 600, 1);
      el.textContent = (from + (to - from) * (1 - Math.pow(1 - p, 3))).toFixed(2);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = to.toFixed(2);
    };
    requestAnimationFrame(tick);
  }

  function feeling(c) {
    if (c <= ABS_ZERO_C + EPS) return 'Absolute zero. Molecular motion all but stops.';
    if (c <= 0) return 'Freezing: ice territory.';
    if (c < 15) return 'Cold. Bring a jacket.';
    if (c < 25) return 'Mild and comfortable.';
    if (c < 35) return 'Warm.';
    if (c < 100) return 'Hot.';
    return 'At or above the boiling point of water at sea level.';
  }

  function show(v) {
    const from = unit(), c = toC[from](v);
    ['C', 'F', 'K'].forEach((u) => {
      tween($('out' + u), round(fromC[u](c)));
      results.querySelector(`.rcard[data-u="${u}"]`).classList.toggle('src', u === from);
    });
    const pct = Math.max(6, Math.min(100, ((c + 50) / 150) * 100));   // map -50..100 °C to the thermometer
    $('fill').style.height = pct + '%';
    results.style.setProperty('--h', Math.round(210 - pct * 2.1));   // blue (cold) to red (hot)
    $('feel').textContent = feeling(c);
    results.hidden = false;
  }

  /* ---- events ---- */
  input.addEventListener('input', () => {              // real-time validation while typing
    if (input.value.trim() === '') return showError('');
    const r = validate(input.value);
    showError(r.ok ? '' : r.message);
  });

  form.addEventListener('submit', (e) => {              // Convert button (or Enter key)
    e.preventDefault();
    const r = validate(input.value);
    if (!r.ok) { showError(r.message); results.hidden = true; input.focus(); return; }
    showError(''); show(r.value);
  });

  form.elements.unit.forEach?.call(form.elements.unit, (radio) => radio.addEventListener('change', () => {
    if (input.value.trim() === '') return;
    const r = validate(input.value);
    showError(r.ok ? '' : r.message);
    if (r.ok && !results.hidden) show(r.value); else if (!r.ok) results.hidden = true;
  }));

  document.querySelectorAll('.presets button').forEach((b) => b.addEventListener('click', () => {
    input.value = b.dataset.v;
    form.elements.unit.value = b.dataset.u;
    form.requestSubmit();
  }));

  $('reset').addEventListener('click', () => {
    form.reset(); showError(''); results.hidden = true;
    ['C', 'F', 'K'].forEach((u) => { $('out' + u).dataset.v = 0; });
    input.focus();
  });
})();
