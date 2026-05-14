/**
 * visualizer.js
 * ─────────────────────────────────────────────────────────────
 * UI Visualization Layer — maps algorithm events to DOM updates
 * Design & Analysis of Algorithms — College Project (CL3)
 * ─────────────────────────────────────────────────────────────
 *
 * Visualizer is a pure-UI class with no algorithm knowledge.
 * It receives step-event objects from PasswordCracker via
 * callbacks and updates the DOM accordingly.
 */

class Visualizer {
  constructor() {
    // ── Attempt display ────────────────────────────────────────
    this.$slots          = document.getElementById('passwordSlots');
    this.$currentText    = document.getElementById('currentAttemptText');
    this.$stepType       = document.getElementById('stepTypeText');

    // ── Recursive stack panel ──────────────────────────────────
    this.$stackViz       = document.getElementById('stackViz');
    this.$stackDepth     = document.getElementById('stackDepth');
    this.$currentChar    = document.getElementById('currentChar');

    // ── Stat counters ──────────────────────────────────────────
    this.$attempts       = document.getElementById('statAttempts');
    this.$backtracks     = document.getElementById('statBacktracks');
    this.$time           = document.getElementById('statTime');
    this.$speed          = document.getElementById('statSpeed');
    this.$status         = document.getElementById('statStatus');

    // ── Complexity panel ───────────────────────────────────────
    this.$cxTime         = document.getElementById('cxTime');
    this.$cxSpace        = document.getElementById('cxSpace');
    this.$cxN            = document.getElementById('cxN');
    this.$cxL            = document.getElementById('cxL');
    this.$cxWorst        = document.getElementById('cxWorst');
    this.$cxBest         = document.getElementById('cxBest');

    // ── Attempt log ────────────────────────────────────────────
    this.$log            = document.getElementById('attemptLog');

    // ── Result overlay ─────────────────────────────────────────
    this.$resultPanel    = document.getElementById('resultPanel');
    this.$resultPwd      = document.getElementById('resultPassword');
    this.$resultAttempts = document.getElementById('resultAttempts');
    this.$resultTime     = document.getElementById('resultTime');
    this.$resultBT       = document.getElementById('resultBacktracks');

    // ── Internal state ─────────────────────────────────────────
    this.logCount        = 0;
    this.maxLogLines     = 300;
    this._lastSampleTime = Date.now();
    this._lastAttempts   = 0;
  }

  // ─────────────────────────────────────────────────────────────
  // SETUP
  // ─────────────────────────────────────────────────────────────

  /** Render empty character slots for a password of given length */
  setupSlots(len) {
    this.$slots.innerHTML = '';
    for (let i = 0; i < len; i++) {
      const s = document.createElement('div');
      s.className  = 'slot';
      s.id         = `slot-${i}`;
      s.textContent = '_';
      this.$slots.appendChild(s);
    }
  }

  /** Populate the complexity panel */
  showComplexity(info) {
    this.$cxTime.textContent  = info.timeComplexity;
    this.$cxSpace.textContent = info.spaceComplexity;
    this.$cxN.textContent     = info.n;
    this.$cxL.textContent     = info.L;
    this.$cxWorst.textContent = info.worstCase;
    this.$cxBest.textContent  = info.bestCase;
  }

  // ─────────────────────────────────────────────────────────────
  // PER-STEP UPDATE (called on every algorithm event)
  // ─────────────────────────────────────────────────────────────

  updateStep(step) {
    this._updateStats(step);
    this._updateSlots(step);
    this._updateStack(step);
    this._updateStepLabel(step);
    this._maybeLog(step);
    this._sampleSpeed(step);
  }

  // ─────────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────────────────────────

  _updateStats(s) {
    this.$attempts.textContent   = s.attempts.toLocaleString();
    this.$backtracks.textContent = s.backtracks.toLocaleString();
    this.$time.textContent       = (s.elapsed / 1000).toFixed(2) + 's';
    this.$currentText.textContent = s.attempt || s.current.join('') || '—';
  }

  _sampleSpeed(s) {
    const now = Date.now();
    if (now - this._lastSampleTime >= 500) {
      const rate = Math.round(
        (s.attempts - this._lastAttempts) / ((now - this._lastSampleTime) / 1000)
      );
      this.$speed.textContent  = rate.toLocaleString();
      this._lastAttempts       = s.attempts;
      this._lastSampleTime     = now;
    }
  }

  _updateSlots(s) {
    const current = s.current || [];
    const totalSlots = this.$slots.querySelectorAll('.slot').length;

    for (let i = 0; i < totalSlots; i++) {
      const el = document.getElementById(`slot-${i}`);
      if (!el) continue;

      if (i < current.length - 1) {
        // Filled (not the current active position)
        el.className  = 'slot filled';
        el.textContent = current[i];
      } else if (i === current.length - 1) {
        // Current active position
        if (s.type === 'backtrack') {
          el.className  = 'slot backtrack';
        } else if (s.type === 'found') {
          el.className  = 'slot found';
        } else {
          el.className  = 'slot active';
        }
        el.textContent = current[i] || '_';
      } else {
        // Future positions — empty
        el.className  = 'slot';
        el.textContent = '_';
      }
    }
  }

  _updateStack(s) {
    const current = s.current || [];
    this.$stackDepth.textContent = current.length;
    this.$currentChar.textContent =
      s.char || current[current.length - 1] || '—';

    this.$stackViz.innerHTML = '';

    if (current.length === 0) {
      this.$stackViz.innerHTML =
        '<div class="stack-empty">Stack empty — awaiting first recursive call</div>';
      return;
    }

    // Render one frame per recursion depth
    for (let i = 0; i < current.length; i++) {
      const isLast       = i === current.length - 1;
      const isBacktrack  = isLast && s.type === 'backtrack';
      const frame        = document.createElement('div');

      frame.className =
        'stack-frame' +
        (isLast       ? ' active'       : '') +
        (isBacktrack  ? ' backtracking' : '');

      // Indented call signature to mimic a call stack
      const indent = '&nbsp;'.repeat(i * 3);
      frame.innerHTML = `
        <span class="frame-depth">${i}</span>
        <span class="frame-char">'${current[i]}'</span>
        <span class="frame-sig">${indent}backtrack(depth=${i + 1}, char='${current[i]}')</span>
      `;
      this.$stackViz.appendChild(frame);
    }
  }

  _updateStepLabel(s) {
    const el = this.$stepType;
    el.className = 'step-value';

    switch (s.type) {
      case 'explore':
        el.textContent = `EXPLORE  →  placing '${s.char}' at position ${s.depth}`;
        el.classList.add('lbl-explore');
        break;
      case 'check':
        el.textContent = `CHECK  →  testing "${s.attempt}"`;
        el.classList.add('lbl-check');
        break;
      case 'backtrack':
        el.textContent = `BACKTRACK  ←  removing char, depth now ${s.depth}`;
        el.classList.add('lbl-backtrack');
        break;
      case 'found':
        el.textContent = `✓ FOUND  →  "${s.attempt || s.current.join('')}" is the password!`;
        el.classList.add('lbl-found');
        break;
      default:
        el.textContent = '—';
    }
  }

  _maybeLog(s) {
    // Only log full checks and the found event to keep the log meaningful
    if (s.type !== 'check' && s.type !== 'found') return;

    // Trim log if it exceeds max
    if (this.logCount >= this.maxLogLines) {
      if (this.$log.firstChild) this.$log.removeChild(this.$log.firstChild);
    }

    const row    = document.createElement('div');
    row.className = 'log-row';

    const isFound = s.type === 'found';
    row.innerHTML = `
      <span class="log-num">#${s.attempts}</span>
      <span class="log-type ${isFound ? 'log-found' : 'log-check'}">
        ${isFound ? '✓ FOUND' : 'CHECK'}
      </span>
      <span class="log-val">"${s.attempt || s.current.join('')}"</span>
    `;

    this.$log.appendChild(row);
    this.$log.scrollTop = this.$log.scrollHeight;
    this.logCount++;
  }

  // ─────────────────────────────────────────────────────────────
  // STATUS
  // ─────────────────────────────────────────────────────────────

  setStatus(status) {
    const COLOR = {
      IDLE:    'var(--text-dim)',
      RUNNING: 'var(--green)',
      PAUSED:  'var(--orange)',
      STOPPED: 'var(--red)',
      FOUND:   'var(--yellow)',
    };
    this.$status.textContent  = status;
    this.$status.style.color  = COLOR[status] || 'var(--cyan)';
    this.$status.style.textShadow =
      status === 'RUNNING' ? '0 0 8px rgba(0,255,136,0.5)' : 'none';
  }

  // ─────────────────────────────────────────────────────────────
  // RESULT OVERLAY
  // ─────────────────────────────────────────────────────────────

  showResult(data) {
    this.$resultPwd.textContent      = data.attempt;
    this.$resultAttempts.textContent = data.attempts.toLocaleString();
    this.$resultTime.textContent     = (data.elapsed / 1000).toFixed(3) + 's';
    this.$resultBT.textContent       = data.backtracks.toLocaleString();
    this.$resultPanel.classList.remove('hidden');
  }

  hideResult() {
    this.$resultPanel.classList.add('hidden');
  }

  // ─────────────────────────────────────────────────────────────
  // RESET
  // ─────────────────────────────────────────────────────────────

  reset() {
    this.logCount            = 0;
    this._lastAttempts       = 0;
    this._lastSampleTime     = Date.now();

    this.$log.innerHTML      = '';
    this.$stackViz.innerHTML = '';
    this.$currentText.textContent = '—';
    this.$stepType.textContent    = '—';
    this.$stackDepth.textContent  = '0';
    this.$currentChar.textContent = '—';
    this.$attempts.textContent    = '0';
    this.$backtracks.textContent  = '0';
    this.$time.textContent        = '0.00s';
    this.$speed.textContent       = '0';

    this.setStatus('IDLE');
    this.hideResult();

    document.querySelectorAll('.slot').forEach(el => {
      el.className  = 'slot';
      el.textContent = '_';
    });
  }

  clearLog() {
    this.$log.innerHTML = '';
    this.logCount       = 0;
  }
}