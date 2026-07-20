/* NovaCalc: small, dependency-free expression engine and UI controller. */
const el = (id) => document.getElementById(id);
const expressionEl = el('expression'), resultEl = el('result'), keypad = el('keypad');
let expression = '', history = JSON.parse(localStorage.getItem('novacalc-history') || '[]');

const pretty = (value) => value.replaceAll('*', '×').replaceAll('/', '÷').replaceAll('pi', 'π');
const format = (number) => {
  if (!Number.isFinite(number)) throw new Error('Result is undefined');
  const rounded = Number(number.toPrecision(12));
  return Math.abs(rounded) >= 1e12 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-9) ? rounded.toExponential(8) : String(rounded);
};
function factorial(n) { if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('Invalid factorial'); let total = 1; for (let i = 2; i <= n; i++) total *= i; return total; }
function evaluate(input) {
  let exp = input.replaceAll('π','pi').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-');
  exp = exp.replace(/(\d|\))(?=(pi|e|sin|cos|tan|log|ln|sqrt|\())/g, '$1*').replace(/(pi|e|\))(?=\d|\()/g, '$1*');
  exp = exp.replace(/(\d+(?:\.\d+)?|\([^()]+\))!/g, 'factorial($1)').replaceAll('^', '**').replaceAll('%', '/100');
  exp = exp.replace(/\bsin\(/g, 'sin(').replace(/\bcos\(/g, 'cos(').replace(/\btan\(/g, 'tan(').replace(/\blog\(/g, 'log(').replace(/\bln\(/g, 'ln(').replace(/\bsqrt\(/g, 'sqrt(');
  if (!/^[0-9+\-*/().,\s*pieasincotglqrf]+$/.test(exp)) throw new Error('Invalid expression');
  const fn = Function('sin','cos','tan','log','ln','sqrt','factorial','pi','e', `"use strict"; return (${exp})`);
  return fn(x => Math.sin(x * Math.PI / 180), x => Math.cos(x * Math.PI / 180), x => Math.tan(x * Math.PI / 180), Math.log10, Math.log, Math.sqrt, factorial, Math.PI, Math.E);
}
function update(result = null) { expressionEl.textContent = pretty(expression || '0'); resultEl.textContent = result ?? (expression ? '…' : '0'); resultEl.classList.remove('pop'); void resultEl.offsetWidth; resultEl.classList.add('pop'); }
function add(value) { const last = expression.at(-1); if ('+-*/^'.includes(value) && '+-*/^'.includes(last)) expression = expression.slice(0, -1); expression += value; update(); }
function calculate() { if (!expression) return; try { const answer = format(evaluate(expression)); const shown = pretty(expression); history.unshift({ expression: shown, result: answer }); history = history.slice(0, 20); localStorage.setItem('novacalc-history', JSON.stringify(history)); renderHistory(); update(answer); expression = answer; } catch { resultEl.textContent = 'Error'; resultEl.classList.add('pop'); } }
function applyFunction(fn) { if (!expression || /[+\-*/^(]$/.test(expression)) { expression += `${fn}(`; } else if (fn === 'square') expression += '^2'; else if (fn === 'cube') expression += '^3'; else if (fn === 'factorial') expression += '!'; else expression = `${fn}(${expression})`; update(); }
function renderHistory() { const list = el('historyList'); if (!history.length) { list.innerHTML = '<p class="empty-history">No calculations yet.<br>Your results will appear here.</p>'; return; } list.innerHTML = history.map((item, i) => `<button class="history-item" data-history="${i}"><span class="history-expression">${item.expression}</span><span class="history-value">= ${item.result}</span></button>`).join(''); }
function beep() { try { const audio = new AudioContext(); const oscillator = audio.createOscillator(), gain = audio.createGain(); oscillator.frequency.value = 420; gain.gain.setValueAtTime(.025, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .05); oscillator.connect(gain).connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + .05); } catch {} }
function ripple(button, event) { const dot = document.createElement('i'), rect = button.getBoundingClientRect(); dot.className = 'ripple'; dot.style.width = dot.style.height = Math.max(rect.width,rect.height) + 'px'; dot.style.left = ((event?.clientX || rect.left + rect.width / 2) - rect.left) + 'px'; dot.style.top = ((event?.clientY || rect.top + rect.height / 2) - rect.top) + 'px'; button.append(dot); dot.addEventListener('animationend', () => dot.remove()); }
keypad.addEventListener('click', (event) => { const button = event.target.closest('.key'); if (!button) return; ripple(button,event); beep(); if (button.dataset.value) add(button.dataset.value); else if (button.dataset.fn) applyFunction(button.dataset.fn); else if (button.dataset.action === 'clear') { expression = ''; update(); } else if (button.dataset.action === 'delete') { expression = expression.slice(0,-1); update(); } else if (button.dataset.action === 'sign') { expression = expression ? `-(${expression})` : '-'; update(); } else calculate(); });
document.addEventListener('keydown', (event) => { const k = event.key; if ('0123456789.+-*/()%^'.includes(k)) { event.preventDefault(); add(k); } else if (k === 'Enter' || k === '=') { event.preventDefault(); calculate(); } else if (k === 'Backspace') { expression = expression.slice(0,-1); update(); } else if (k === 'Escape') { expression=''; update(); } });
el('themeToggle').addEventListener('click', () => { document.body.classList.toggle('light'); el('themeIcon').textContent = document.body.classList.contains('light') ? '☀' : '☾'; });
el('historyToggle').addEventListener('click', () => { const panel = el('historyPanel'); panel.classList.toggle('open'); panel.setAttribute('aria-hidden', !panel.classList.contains('open')); });
el('clearHistory').addEventListener('click', () => { history=[]; localStorage.removeItem('novacalc-history'); renderHistory(); });
el('historyList').addEventListener('click', (event) => { const item = event.target.closest('[data-history]'); if (!item) return; const saved = history[item.dataset.history]; expression = saved.result; update(saved.result); });
el('copyButton').addEventListener('click', async () => { try { await navigator.clipboard.writeText(resultEl.textContent); el('copyButton').textContent='✓'; setTimeout(() => el('copyButton').textContent='⧉', 1200); } catch {} });
window.addEventListener('load', () => setTimeout(() => el('loader').classList.add('hide'), 500)); renderHistory(); update();
