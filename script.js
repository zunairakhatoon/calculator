document.addEventListener('DOMContentLoaded', () => {
  const expressionEl = document.getElementById('expression');
  const resultEl = document.getElementById('result');
  const degBtn = document.getElementById('degBtn');
  const radBtn = document.getElementById('radBtn');

  let justCalculated = false;
  let degMode = true;
  let lastAnswer = 0;

  /* ---------- Deg / Rad toggle ---------- */
  degBtn.addEventListener('click', () => setMode(true));
  radBtn.addEventListener('click', () => setMode(false));

  function setMode(isDeg) {
    degMode = isDeg;
    degBtn.classList.toggle('active', isDeg);
    radBtn.classList.toggle('active', !isDeg);
  }

  /* ---------- Button clicks ---------- */
  document.querySelectorAll('.button-grid button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.action === 'clear') return clearDisplay();
      if (btn.dataset.action === 'delete') return deleteLastChar();
      if (btn.dataset.action === 'calculate') return calculate();
      if (btn.dataset.value !== undefined) return appendChar(btn.dataset.value);
    });
  });

  /* ---------- Keyboard support (numbers & basic operators only) ---------- */
  document.addEventListener('keydown', (e) => {
    if (/^[0-9+\-*/().]$/.test(e.key)) {
      appendChar(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      calculate();
    } else if (e.key === 'Backspace') {
      deleteLastChar();
    } else if (e.key === 'Escape') {
      clearDisplay();
    }
  });

  function appendChar(chunk) {
    if (justCalculated) {
      const isOperator = /^[+\-*/]$/.test(chunk);
      expressionEl.value = isOperator ? resultEl.value : '';
      resultEl.value = '';
      justCalculated = false;
    }
    expressionEl.value += chunk;
    updateFontScale();
  }

  function clearDisplay() {
    expressionEl.value = '';
    resultEl.value = '';
    justCalculated = false;
    updateFontScale();
  }

  function deleteLastChar() {
    // delete whole function names in one press (e.g. "asin(") instead of one character at a time
    const multiCharTokens = ['asin(', 'acos(', 'atan(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', '√(', 'Ans'];
    let val = expressionEl.value;
    const matched = multiCharTokens.find(tok => val.endsWith(tok));
    expressionEl.value = matched ? val.slice(0, -matched.length) : val.slice(0, -1);
    updateFontScale();
  }

  /* ---------- Scientific helper functions ---------- */
  function toRad(x) { return degMode ? (x * Math.PI) / 180 : x; }
  function fromRad(x) { return degMode ? (x * 180) / Math.PI : x; }

  function sinf(x) { return Math.sin(toRad(x)); }
  function cosf(x) { return Math.cos(toRad(x)); }
  function tanf(x) { return Math.tan(toRad(x)); }
  function asinf(x) { return fromRad(Math.asin(x)); }
  function acosf(x) { return fromRad(Math.acos(x)); }
  function atanf(x) { return fromRad(Math.atan(x)); }

  function factorial(n) {
    if (n < 0 || !Number.isInteger(n)) return NaN;
    if (n > 170) return Infinity;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  }

  function calculate() {
    let expr = expressionEl.value;
    if (!expr.trim()) return;

    try {
      // implicit multiplication: 2(3) -> 2*(3), (2)(3) -> (2)*(3), (2)3 -> (2)*3,
      // 2sin(30) -> 2*sin(30), (2)π -> (2)*π, etc.
      expr = expr.replace(/(\d)(\()/g, '$1*$2');
      expr = expr.replace(/(\))(\d)/g, '$1*$2');
      expr = expr.replace(/(\))(\()/g, '$1*$2');
      expr = expr.replace(/(\d)([a-zA-Zπ√])/g, '$1*$2');
      expr = expr.replace(/(\))([a-zA-Zπ√])/g, '$1*$2');

      // percentage: 50% -> (50/100)
      expr = expr.replace(/(\d+(\.\d+)?)%/g, '($1/100)');

      // factorial: 5! -> factorial(5)
      expr = expr.replace(/(\d+(\.\d+)?)!/g, 'factorial($1)');

      // constants
      expr = expr.replace(/π/g, 'Math.PI');
      expr = expr.replace(/e/g, 'Math.E');

      // functions (sin(/cos(/tan( also fixes asin(/acos(/atan( as a side effect,
      // since "asin(" contains "sin(" as a substring)
      expr = expr.replace(/sin\(/g, 'sinf(');
      expr = expr.replace(/cos\(/g, 'cosf(');
      expr = expr.replace(/tan\(/g, 'tanf(');
      expr = expr.replace(/log\(/g, 'Math.log10(');
      expr = expr.replace(/ln\(/g, 'Math.log(');
      expr = expr.replace(/√\(/g, 'Math.sqrt(');

      // power
      expr = expr.replace(/\^/g, '**');

      const fn = new Function(
        'sinf', 'cosf', 'tanf', 'asinf', 'acosf', 'atanf', 'factorial', 'Ans',
        `"use strict"; return (${expr});`
      );
      const value = fn(sinf, cosf, tanf, asinf, acosf, atanf, factorial, lastAnswer);

      if (typeof value !== 'number' || !isFinite(value)) {
        resultEl.value = 'Error';
        return;
      }

      const rounded = Number(value.toFixed(10));
      resultEl.value = rounded.toString();
      lastAnswer = rounded;
      justCalculated = true;
    } catch (err) {
      resultEl.value = 'Error';
    }
  }

  function updateFontScale() {
    const len = expressionEl.value.length;
    expressionEl.classList.toggle('long', len > 16);
    expressionEl.classList.toggle('longer', len > 26);
  }
});
