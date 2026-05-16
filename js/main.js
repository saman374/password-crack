/**
 * main.js
 * ─────────────────────────────────────────────────────────────
 * App controller — wires together UI, algorithm, and visualizer.
 * ─────────────────────────────────────────────────────────────
 */

// ── Character sets ────────────────────────────────────────────
const CHARSETS = {
  lower:   'abcdefghijklmnopqrstuvwxyz',
  upper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits:  '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?',
};

// ── Speed config: slider index → [delay ms, label] ────────────
const SPEEDS = [
  [500, '500 ms / step'],
  [150, '150 ms / step'],
  [50,  '50 ms / step' ],
  [15,  '15 ms / step' ],
  [3,   '3 ms / step'  ],
];

// ── DOM refs ──────────────────────────────────────────────────
const $target    = document.getElementById('targetPassword');
const $charCount = document.getElementById('charCount');
const $useLower  = document.getElementById('useLower');
const $useUpper  = document.getElementById('useUpper');
const $useDigits = document.getElementById('useDigits');
const $useSymbols= document.getElementById('useSymbols');
const $speedSldr = document.getElementById('speedSlider');
const $speedLbl  = document.getElementById('speedValue');

const $btnStart  = document.getElementById('btnStart');
const $btnPause  = document.getElementById('btnPause');
const $btnResume = document.getElementById('btnResume');
const $btnStop   = document.getElementById('btnStop');
const $btnReset  = document.getElementById('btnReset');
const $btnClear  = document.getElementById('btnClearLog');
const $btnClose  = document.getElementById('btnCloseResult');

// ── App state ─────────────────────────────────────────────────
let cracker = null;
let running = false;
const viz   = new Visualizer();

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

function buildCharset() {
  let cs = '';
  if ($useLower.checked)   cs += CHARSETS.lower;
  if ($useUpper.checked)   cs += CHARSETS.upper;
  if ($useDigits.checked)  cs += CHARSETS.digits;
  if ($useSymbols.checked) cs += CHARSETS.symbols;
  return cs || CHARSETS.lower;
}

function getDelay() {
  return SPEEDS[parseInt($speedSldr.value)]?.[0] ?? 50;
}

function updateCharCount() {
  const len = $target.value.trim().length;
  $charCount.textContent = len === 1 ? '1 char' : `${len} chars`;
}

function refreshComplexity() {
  const pwd = $target.value.trim() || 'abc';
  const cs  = buildCharset();
  const tmp = new PasswordCracker({ target: pwd, charset: cs });
  viz.showComplexity(tmp.getComplexity());
}

function setButtons(state) {
  // state: 'idle' | 'running' | 'paused' | 'stopped'
  $btnStart.disabled  = state !== 'idle';
  $btnPause.disabled  = state !== 'running';
  $btnResume.disabled = state !== 'paused';
  $btnStop.disabled   = state === 'idle' || state === 'stopped';
}

function validate() {
  const pwd = $target.value.trim();
  if (!pwd) {
    alert('Enter a target password first.');
    return false;
  }

  const cs = buildCharset();
  for (const ch of pwd) {
    if (!cs.includes(ch)) {
      alert(
        `The character "${ch}" is not in the selected character set.\n` +
        `Enable the matching charset toggle or choose a different password.`
      );
      return false;
    }
  }

  // Warn on very large search spaces
  const worst = cs.length ** pwd.length;
  if (worst > 10_000_000) {
    return confirm(
      `Large search space detected.\n\n` +
      `Charset size : ${cs.length}\n` +
      `Password length : ${pwd.length}\n` +
      `Worst-case combinations : ≈ ${(worst / 1e6).toFixed(1)}M\n\n` +
      `Use a faster speed setting to keep the simulation responsive.\nContinue?`
    );
  }
  return true;
}

// ─────────────────────────────────────────────────────────────
// EVENT HANDLERS
// ─────────────────────────────────────────────────────────────

$btnStart.addEventListener('click', () => {
  if (!validate()) return;

  const target  = $target.value.trim();
  const charset = buildCharset();
  const delay   = getDelay();

  viz.reset();
  viz.setupSlots(target.length);

  cracker = new PasswordCracker({
    target,
    charset,
    delay,

    onStep: async (step) => {
      viz.updateStep(step);
    },

    onFound: async (data) => {
      running = false;
      viz.setStatus('FOUND');

      // Flash all slots to found state
      document.querySelectorAll('.slot').forEach(el => {
        el.className = 'slot found';
      });

      viz.updateStep({
        ...data,
        type:    'found',
        current: data.attempt.split(''),
      });

      setTimeout(() => {
        viz.showResult(data);
        setButtons('stopped');
      }, 500);
    },

    onStop: (data) => {
      running = false;
      if (data.reason === 'exhausted') {
        alert(
          'Password not found.\n' +
          'Make sure all character types in the password are enabled in the charset.'
        );
        viz.setStatus('IDLE');
        setButtons('idle');
      } else {
        viz.setStatus('STOPPED');
        setButtons('stopped');
      }
    },
  });

  viz.setStatus('RUNNING');
  setButtons('running');
  running = true;
  cracker.start();
});

$btnPause.addEventListener('click', () => {
  cracker?.pause();
  viz.setStatus('PAUSED');
  setButtons('paused');
});

$btnResume.addEventListener('click', () => {
  cracker?.resume();
  viz.setStatus('RUNNING');
  setButtons('running');
});

$btnStop.addEventListener('click', () => {
  cracker?.stop();
  running = false;
  viz.setStatus('STOPPED');
  setButtons('stopped');
});

$btnReset.addEventListener('click', () => {
  cracker?.stop();
  cracker = null;
  running = false;
  viz.reset();
  viz.setupSlots($target.value.trim().length || 3);
  setButtons('idle');
  refreshComplexity();
});

$btnClear.addEventListener('click',  () => viz.clearLog());
$btnClose.addEventListener('click',  () => viz.hideResult());

// Close result by clicking the overlay backdrop
document.getElementById('resultPanel').addEventListener('click', e => {
  if (e.target === document.getElementById('resultPanel')) viz.hideResult();
});

// Speed slider
$speedSldr.addEventListener('input', () => {
  const [delay, label] = SPEEDS[parseInt($speedSldr.value)];
  $speedLbl.textContent = label;
  if (cracker) cracker.setDelay(delay);
});

// Password input — update slot display and complexity
$target.addEventListener('input', () => {
  updateCharCount();
  if (!running) {
    const len = $target.value.trim().length || 3;
    viz.setupSlots(len);
    refreshComplexity();
  }
});

// Charset toggles — update complexity
[$useLower, $useUpper, $useDigits, $useSymbols].forEach(cb => {
  cb.addEventListener('change', () => {
    if (!running) refreshComplexity();
  });
});

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────
(function init() {
  setButtons('idle');
  viz.setStatus('IDLE');
  updateCharCount();
  viz.setupSlots($target.value.trim().length || 3);
  $speedLbl.textContent = SPEEDS[parseInt($speedSldr.value)][1];
  refreshComplexity();
  $target.focus();
})();