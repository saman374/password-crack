/**
 * main.js
 * ─────────────────────────────────────────────────────────────
 * Application Controller — wires the UI, algorithm & visualizer
 * Design & Analysis of Algorithms — College Project (CL3)
 * ─────────────────────────────────────────────────────────────
 */

// ── Character-set definitions ────────────────────────────────
const CHARSETS = {
  lower:   'abcdefghijklmnopqrstuvwxyz',
  upper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits:  '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?',
};

// ── Speed slider: index → delay (ms) ────────────────────────
const SPEED_MS     = [500, 150, 50, 15, 3];
const SPEED_LABELS = ['500ms (Slowest)', '150ms', '50ms (Default)', '15ms', '3ms (Fastest)'];

// ── DOM refs ──────────────────────────────────────────────────
const $target    = document.getElementById('targetPassword');
const $useLower  = document.getElementById('useLower');
const $useUpper  = document.getElementById('useUpper');
const $useDigits = document.getElementById('useDigits');
const $useSymbols= document.getElementById('useSymbols');
const $speed     = document.getElementById('speedSlider');
const $speedLbl  = document.getElementById('speedValue');

const $btnStart  = document.getElementById('btnStart');
const $btnPause  = document.getElementById('btnPause');
const $btnResume = document.getElementById('btnResume');
const $btnStop   = document.getElementById('btnStop');
const $btnReset  = document.getElementById('btnReset');
const $btnClear  = document.getElementById('btnClearLog');
const $btnClose  = document.getElementById('btnCloseResult');

// ── App state ─────────────────────────────────────────────────
let cracker   = null;
let viz       = new Visualizer();
let running   = false;

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

function buildCharset() {
  let cs = '';
  if ($useLower.checked)   cs += CHARSETS.lower;
  if ($useUpper.checked)   cs += CHARSETS.upper;
  if ($useDigits.checked)  cs += CHARSETS.digits;
  if ($useSymbols.checked) cs += CHARSETS.symbols;
  return cs || CHARSETS.lower; // never return empty
}

function getDelay() {
  return SPEED_MS[parseInt($speed.value)] ?? 50;
}

function updateComplexityDisplay() {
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

function validateAndWarn() {
  const pwd = $target.value.trim();
  if (!pwd) { alert('Please enter a target password.'); return false; }

  const cs = buildCharset();
  for (const ch of pwd) {
    if (!cs.includes(ch)) {
      alert(
        `Character "${ch}" is not in the selected charset.\n` +
        `Please enable the matching charset checkbox or change the password.`
      );
      return false;
    }
  }

  // Big combinatorial warning
  const n    = cs.length;
  const L    = pwd.length;
  const worst = n ** L;
  if (worst > 5_000_000) {
    return confirm(
      `⚠️  Large search space detected!\n\n` +
      `Charset size (n) : ${n}\n` +
      `Password length (L): ${L}\n` +
      `Worst-case combos : ≈ ${(worst / 1e6).toFixed(1)} Million\n\n` +
      `This may take a very long time at slow speeds.\n` +
      `Use a fast speed setting or a shorter password.\n\nContinue anyway?`
    );
  }
  return true;
}

// ─────────────────────────────────────────────────────────────
// EVENT HANDLERS
// ─────────────────────────────────────────────────────────────

/** ▶ START */
$btnStart.addEventListener('click', () => {
  if (!validateAndWarn()) return;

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

      // Final slot flash
      document.querySelectorAll('.slot').forEach(el => {
        el.className = 'slot found';
      });

      // Update the step label
      viz.updateStep({
        ...data,
        type:    'found',
        current: data.attempt.split(''),
      });

      setTimeout(() => {
        viz.showResult(data);
        setButtons('stopped');
      }, 600);
    },

    onStop: (data) => {
      running = false;
      if (data.reason === 'exhausted') {
        alert('Password not found in the search space.\nCheck that your charset includes all characters in the password.');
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

/** ⏸ PAUSE */
$btnPause.addEventListener('click', () => {
  cracker?.pause();
  viz.setStatus('PAUSED');
  setButtons('paused');
});

/** ▶ RESUME */
$btnResume.addEventListener('click', () => {
  cracker?.resume();
  viz.setStatus('RUNNING');
  setButtons('running');
});

/** ⏹ STOP */
$btnStop.addEventListener('click', () => {
  cracker?.stop();
  running = false;
  viz.setStatus('STOPPED');
  setButtons('stopped');
});

/** ↺ RESET */
$btnReset.addEventListener('click', () => {
  cracker?.stop();
  cracker = null;
  running = false;
  viz.reset();
  viz.setupSlots($target.value.trim().length || 3);
  setButtons('idle');
  updateComplexityDisplay();
});

/** Clear log button */
$btnClear.addEventListener('click', () => viz.clearLog());

/** Close result overlay */
$btnClose.addEventListener('click', () => viz.hideResult());

/** Click outside result box also closes it */
document.getElementById('resultPanel').addEventListener('click', (e) => {
  if (e.target === document.getElementById('resultPanel')) viz.hideResult();
});

/** Speed slider */
$speed.addEventListener('input', () => {
  $speedLbl.textContent = SPEED_LABELS[parseInt($speed.value)];
  if (cracker) cracker.setDelay(getDelay());
});

/** Target input change → rebuild slots & complexity */
$target.addEventListener('input', () => {
  if (!running) {
    const len = $target.value.trim().length || 3;
    viz.setupSlots(len);
    updateComplexityDisplay();
  }
});

/** Charset checkbox changes → update complexity */
[$useLower, $useUpper, $useDigits, $useSymbols].forEach(cb => {
  cb.addEventListener('change', () => {
    if (!running) updateComplexityDisplay();
  });
});

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────
(function init() {
  setButtons('idle');
  $speedLbl.textContent = SPEED_LABELS[parseInt($speed.value)];
  viz.setupSlots(3);          // default 3-char slots for "abc"
  viz.setStatus('IDLE');
  updateComplexityDisplay();

  // Start typing animation hint in the input
  $target.focus();
})();