(() => {
  const calc = new Calculator();
  const topEl = document.getElementById('expression');
  const mainEl = document.getElementById('result');
  const keys = document.querySelectorAll('.key');

  function render() {
    const v = calc.view();
    topEl.textContent = v.top;
    mainEl.textContent = v.main;
    mainEl.classList.toggle('is-error', v.error);
    mainEl.classList.toggle('small', v.main.length > 9 && !v.error);
    mainEl.classList.toggle('smaller', v.main.length > 13 && !v.error);
    topEl.scrollLeft = topEl.scrollWidth;
  }

  function press(action, value) {
    switch (action) {
      case 'digit':     calc.digit(value); break;
      case 'decimal':   calc.decimal(); break;
      case 'operator':  calc.operator(value); break;
      case 'equals':    calc.equals(); break;
      case 'clear':     calc.clear(); break;
      case 'backspace': calc.backspace(); break;
      case 'negate':    calc.negate(); break;
    }
    render();
  }

  /* Every button gets its own listener (no inline onclick) */
  keys.forEach((btn) => btn.addEventListener('click', () => press(btn.dataset.action, btn.dataset.value)));

  /* Keyboard support */
  const MAP = { '+': '+', '-': '−', '*': '×', 'x': '×', '/': '÷' };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    let action, value;
    if (/^[0-9]$/.test(e.key)) { action = 'digit'; value = e.key; }
    else if (e.key === '.' || e.key === ',') action = 'decimal';
    else if (MAP[e.key]) { action = 'operator'; value = MAP[e.key]; }
    else if (e.key === 'Enter' || e.key === '=') action = 'equals';
    else if (e.key === 'Backspace') action = 'backspace';
    else if (e.key === 'Escape' || e.key.toLowerCase() === 'c') action = 'clear';
    else return;
    e.preventDefault();
    press(action, value);
    const sel = `.key[data-action="${action}"]` + (value ? `[data-value="${value}"]` : '');
    const btn = document.querySelector(sel);
    if (btn) { btn.classList.add('flash'); setTimeout(() => btn.classList.remove('flash'), 120); }
  });

  render();
})();
