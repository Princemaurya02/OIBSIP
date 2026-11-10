/* Calculator engine: pure logic, no DOM, no eval().
   Expressions are stored as tokens, e.g. ['5', '+', '3', '×', '2'], and evaluated
   with a two-pass algorithm so × and ÷ run before + and −. */
class Calculator {
  constructor() { this.clear(); }

  clear() {
    this.tokens = [];      // finished numbers and operators
    this.current = '';     // number being typed
    this.error = '';
    this.done = false;     // true right after "="
    this.result = '';
    this.expr = '';
  }

  digit(d) {
    if (this.error || this.done) this.clear();
    if (this.current === '0') this.current = d;
    else if (this.current.replace(/[-.]/g, '').length < 15) this.current += d;
  }

  decimal() {
    if (this.error || this.done) this.clear();
    if (this.current === '') this.current = '0.';
    else if (!this.current.includes('.')) this.current += '.';
  }

  negate() {
    if (this.error) return;
    if (this.done) { this.current = this.result; this.tokens = []; this.done = false; }
    if (this.current === '' || this.current === '0') return;
    this.current = this.current.startsWith('-') ? this.current.slice(1) : '-' + this.current;
  }

  operator(op) {
    if (this.error) return;
    if (this.done) { this.tokens = [this.result]; this.done = false; this.tokens.push(op); return; }
    if (this.current === '') {
      if (this.tokens.length === 0) this.current = '0';
      else { this.tokens[this.tokens.length - 1] = op; return; }   // change the operator
    }
    this.tokens.push(this.current.replace(/\.$/, ''), op);
    this.current = '';
  }

  backspace() {
    if (this.error || this.done) return this.clear();
    if (this.current !== '') {
      this.current = this.current.slice(0, -1);
      if (this.current === '-') this.current = '';
    } else if (this.tokens.length) {
      this.tokens.pop();                                // remove the operator
      this.current = this.tokens.pop() || '';           // bring the last number back for editing
    }
  }

  equals() {
    if (this.error || this.done) return;
    const toks = this.tokens.slice();
    if (this.current !== '') toks.push(this.current.replace(/\.$/, ''));
    else if (toks.length) toks.pop();                   // drop a trailing operator
    if (!toks.length) return;
    this.expr = toks.join(' ') + ' =';
    try {
      this.result = Calculator.format(Calculator.evaluate(toks));
    } catch (e) {
      this.error = e.message;
    }
    this.tokens = []; this.current = ''; this.done = true;
  }

  static evaluate(toks) {
    const nums = [parseFloat(toks[0])], ops = [];
    for (let i = 1; i < toks.length; i += 2) {          // pass 1: × and ÷
      const op = toks[i], n = parseFloat(toks[i + 1]);
      switch (op) {
        case '×': nums[nums.length - 1] *= n; break;
        case '÷':
          if (n === 0) throw new Error('Cannot divide by zero');
          nums[nums.length - 1] /= n; break;
        default: ops.push(op); nums.push(n);
      }
    }
    let r = nums[0];                                    // pass 2: + and −
    ops.forEach((op, i) => { r = op === '+' ? r + nums[i + 1] : r - nums[i + 1]; });
    if (!Number.isFinite(r)) throw new Error('Number too large');
    return r;
  }

  static format(n) {
    return String(parseFloat(n.toPrecision(12)));       // hides float noise: 0.1 + 0.2 → 0.3
  }

  /* What the screen should show */
  view() {
    if (this.error) return { top: this.expr, main: this.error, error: true };
    if (this.done) return { top: this.expr, main: this.result, error: false };
    const lastNum = this.tokens.length ? this.tokens[this.tokens.length - 2] : '0';
    return { top: this.tokens.join(' '), main: this.current || lastNum, error: false };
  }
}
if (typeof module !== 'undefined') module.exports = Calculator;
