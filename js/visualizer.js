/**
 * visualizer.js
 * ─────────────────────────────────────────────────────────────
 * Maps algorithm step events to DOM updates.
 * All IDs match index.html; all class names match style.css.
 * ─────────────────────────────────────────────────────────────
 */

class Visualizer {
  constructor() {
    // ── Attempt display ────────────────────────────────────────
    this.$slots       = document.getElementById('passwordSlots');
    this.$currentText = document.getElementById('currentAttemptText');
    this.$actionText  = document.getElementById('stepTypeText');

    // ── Call stack ─────────────────────────────────────────────
    this.$stack       = document.getElementById('stackViz');
    this.$stackDepth  = document.getElementById('stackDepth');
    this.$currentChar = document.getElementById('currentChar');

    // ── Topbar stats ───────────────────────────────────────────
    this.$attempts    = document.getElementById('statAttempts');
    this.$backtracks  = document.getElementById('statBacktracks');
    this.$time        = document.getElementById('statTime');
    this.$speed       = document.getElementById('statSpeed');
    this.$status      = document.getElementById('statStatus');
    this.$statusDot   = document.getElementById('statusDot');

    // ── Complexity ─────────────────────────────────────────────
    this.$cxTime      = document.getElementById('cxTime');
    this.$cxSpace     = document.getElementById('cxSpace');
    this.$cxN         = document.getElementById('cxN');
    this.$cxL         = document.getElementById('cxL');
    this.$cxWorst     = document.getElementById('cxWorst');
    this.$cxBest      = document.getElementById('cxBest');

    // ── Log ────────────────────────────────────────────────────
    this.$log         = document.getElementById('attemptLog');

    // ── Result overlay ─────────────────────────────────────────
    this.$result      = document.getElementById('resultPanel');
    this.$resultPwd   = document.getElementById('resultPassword');
    this.$resultAtts  = document.getElementById('resultAttempts');
    this.$resultTime  = document.getElementById('resultTime');
    this.$resultBT    = document.getElementById('resultBacktracks');

    // ── Internal ───────────────────────────────────────────────
    this._logCount        = 0;
    this._maxLog          = 400;
    this._lastSampleTime  = Date.now();
    this._lastAttempts    = 0;
  }

  // ─────────────────────────────────────────────────────────────
  // SETUP
  // ─────────────────────────────────────────────────────────────

  /** Render empty character slots */
  setupSlots(len) {
    this.$slots.innerHTML = '';
    for (let i = 0; i < len; i++) {
      const el = document.createElement('div');
      el.className  = 'slot';
      el.id         = `slot-${i}`;
      el.textContent = '_';
      this.$slots.appendChild(el);
    }
  }

  /** Fill in the complexity panel */
  showComplexity(info) {
    this.$cxTime.textContent  = info.timeComplexity;
    this.$cxSpace.textContent = info.spaceComplexity;
    this.$cxN.textContent     = info.n;
    this.$cxL.textContent     = info.L;
    this.$cxWorst.textContent = info.worstCase;
    this.$cxBest.textContent  = info.bestCase;
  }

  // ─────────────────────────────────────────────────────────────
  // PER-STEP UPDATE
  // ─────────────────────────────────────────────────────────────

  updateStep(step) {
    this._updateCounters(step);
    this._updateSlots(step);
    this._updateStack(step);
    this._updateAction(step);
    this._maybeLog(step);
    this._sampleSpeed(step);
  }

  // ─────────────────────────────────────────────────────────────
  // PRIVATE
  // ─────────────────────────────────────────────────────────────

  _updateCounters(s) {
    this.$attempts.textContent   = s.attempts.toLocaleString();
    this.$backtracks.textContent = s.backtracks.toLocaleString();
    this.$time.textContent       = (s.elapsed / 1000).toFixed(2) + 's';
    this.$currentText.textContent = s.attempt || s.current.join('') || '—';
  }

  _sampleSpeed(s) {
    const now = Date.now();
    if (now - this._lastSampleTime >= 600) {
      const rate = Math.round(
        (s.attempts - this._lastAttempts) /
        ((now - this._lastSampleTime) / 1000)
      );
      this.$speed.textContent  = rate.toLocaleString();
      this._lastAttempts       = s.attempts;
      this._lastSampleTime     = now;
    }
  }

  _updateSlots(s) {
    const current = s.current || [];
    const total   = this.$slots.querySelectorAll('.slot').length;

    for (let i = 0; i < total; i++) {
      const el = document.getElementById(`slot-${i}`);
      if (!el) continue;

      if (i < current.length - 1) {
        el.className   = 'slot filled';
        el.textContent = current[i];
      } else if (i === current.length - 1) {
        el.textContent = current[i] || '_';
        if (s.type === 'backtrack') {
          el.className = 'slot backtrack';
        } else if (s.type === 'found') {
          el.className = 'slot found';
        } else {
          el.className = 'slot active';
        }
      } else {
        el.className   = 'slot';
        el.textContent = '_';
      }
    }
  }

  _updateStack(s) {
    const current = s.current || [];
    this.$stackDepth.textContent  = current.length;
    this.$currentChar.textContent =
      s.char || current[current.length - 1] || '—';

    this.$stack.innerHTML = '';

    if (current.length === 0) {
      const msg = document.createElement('p');
      msg.className  = 'stack-empty-msg';
      msg.textContent = 'No active frames';
      this.$stack.appendChild(msg);
      return;
    }

    for (let i = 0; i < current.length; i++) {
      const isLast  = i === current.length - 1;
      const isBT    = isLast && s.type === 'backtrack';
      const frame   = document.createElement('div');

      frame.className =
        'stack-frame' +
        (isLast ? ' is-active'       : '') +
        (isBT   ? ' is-backtracking' : '');

      // Indent the signature to visualise recursion depth
      const pad = '\u00a0\u00a0'.repeat(i); // non-breaking spaces

      frame.innerHTML =
        `<span class="frame-depth">${i}</span>` +
        `<span class="frame-char">'${current[i]}'</span>` +
        `<span class="frame-sig">${pad}backtrack(depth=${i + 1})</span>`;

      this.$stack.appendChild(frame);
    }
  }

  _updateAction(s) {
    const el = this.$actionText;
    // Reset classes
    el.className = 'info-action';

    switch (s.type) {
      case 'explore':
        el.textContent = `Place '${s.char}' at position ${s.depth}`;
        el.classList.add('is-explore');
        break;
      case 'check':
        el.textContent = `Test full candidate "${s.attempt}"`;
        el.classList.add('is-check');
        break;
      case 'backtrack':
        el.textContent = `Backtrack — remove char, return to depth ${s.depth}`;
        el.classList.add('is-backtrack');
        break;
      case 'found':
        el.textContent = `Match found — "${s.attempt || s.current.join('')}"`;
        el.classList.add('is-found');
        break;
      default:
        el.textContent = '—';
    }
  }

  _maybeLog(s) {
    // Only log full-length checks and found events
    if (s.type !== 'check' && s.type !== 'found') return;

    // Trim oldest entry when limit is reached
    if (this._logCount >= this._maxLog && this.$log.firstChild) {
      this.$log.removeChild(this.$log.firstChild);
    }

    const isFound = s.type === 'found';
    const row     = document.createElement('div');
    row.className = 'log-row';

    const numEl  = document.createElement('span');
    numEl.className  = 'log-num';
    numEl.textContent = `#${String(s.attempts).padStart(4, '0')}`;

    const typeEl = document.createElement('span');
    typeEl.className  = `log-type ${isFound ? 'log-found' : 'log-check'}`;
    typeEl.textContent = isFound ? '✓ FOUND' : 'CHECK';

    const valEl  = document.createElement('code');
    valEl.className  = `log-val${isFound ? ' is-found' : ''}`;
    valEl.textContent = `"${s.attempt || s.current.join('')}"`;

    row.append(numEl, typeEl, valEl);
    this.$log.appendChild(row);
    this.$log.scrollTop = this.$log.scrollHeight;
    this._logCount++;
  }

  // ─────────────────────────────────────────────────────────────
  // STATUS
  // ─────────────────────────────────────────────────────────────

  /**
   * Updates both the text label and the animated dot.
   * @param {'IDLE'|'RUNNING'|'PAUSED'|'STOPPED'|'FOUND'} status
   */
  setStatus(status) {
    this.$status.textContent = status;

    // Map status to dot data-state (CSS handles the rest)
    const dotState = {
      IDLE:    'idle',
      RUNNING: 'running',
      PAUSED:  'paused',
      STOPPED: 'stopped',
      FOUND:   'found',
    }[status] || 'idle';

    this.$statusDot.dataset.state = dotState;

    // Also apply a color to the text for extra feedback
    const COLOR = {
      IDLE:    'var(--t3)',
      RUNNING: 'var(--ok-txt)',
      PAUSED:  'var(--amber-txt)',
      STOPPED: 'var(--err-txt)',
      FOUND:   'var(--ok-txt)',
    };
    this.$status.style.color = COLOR[status] || 'var(--t2)';
  }

  // ─────────────────────────────────────────────────────────────
  // RESULT OVERLAY
  // ─────────────────────────────────────────────────────────────

  showResult(data) {
    this.$resultPwd.textContent   = data.attempt;
    this.$resultAtts.textContent  = data.attempts.toLocaleString();
    this.$resultTime.textContent  = (data.elapsed / 1000).toFixed(3) + 's';
    this.$resultBT.textContent    = data.backtracks.toLocaleString();
    this.$result.classList.remove('hidden');
  }

  hideResult() {
    this.$result.classList.add('hidden');
  }

  // ─────────────────────────────────────────────────────────────
  // RESET
  // ─────────────────────────────────────────────────────────────

  reset() {
    this._logCount           = 0;
    this._lastAttempts       = 0;
    this._lastSampleTime     = Date.now();

    this.$log.innerHTML      = '';
    this.$stack.innerHTML    = '<p class="stack-empty-msg">No active frames</p>';
    this.$currentText.textContent = '—';
    this.$actionText.textContent  = '—';
    this.$actionText.className    = 'info-action';
    this.$stackDepth.textContent  = '0';
    this.$currentChar.textContent = '—';
    this.$attempts.textContent    = '0';
    this.$backtracks.textContent  = '0';
    this.$time.textContent        = '0.00s';
    this.$speed.textContent       = '0';

    this.setStatus('IDLE');
    this.hideResult();

    document.querySelectorAll('.slot').forEach(el => {
      el.className   = 'slot';
      el.textContent = '_';
    });
  }

  clearLog() {
    this.$log.innerHTML = '';
    this._logCount      = 0;
  }
}