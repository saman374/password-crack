/**
 * backtracking.js
 * ─────────────────────────────────────────────────────────────
 * Core Backtracking Algorithm for Password Cracking Simulation
 * Design & Analysis of Algorithms — College Project (CL3)
 * ─────────────────────────────────────────────────────────────
 *
 * ALGORITHM SUMMARY
 * ─────────────────
 * The backtracking approach tries every possible character at
 * each position, recursively building candidate strings of the
 * target length. When a full-length string doesn't match the
 * target, we "backtrack" (undo the last choice) and try the
 * next character in the charset. This continues until the
 * correct password is found or all combinations are exhausted.
 *
 * COMPLEXITY
 * ──────────
 *   Time  : O(n^L)  — n = charset size, L = password length
 *   Space : O(L)    — recursion depth equals password length
 */

class PasswordCracker {
  /**
   * @param {Object} options
   * @param {string}   options.target     - The password to crack
   * @param {string}   options.charset    - Characters to try
   * @param {number}   options.delay      - ms between steps (controls speed)
   * @param {Function} options.onStep     - Called on every algorithm step
   * @param {Function} options.onFound    - Called when password is found
   * @param {Function} options.onStop     - Called when algorithm ends/stopped
   */
  constructor(options = {}) {
    this.target     = options.target   || '';
    this.charset    = options.charset  || 'abcdefghijklmnopqrstuvwxyz';
    this.delay      = options.delay    || 50;

    // Runtime counters
    this.attempts   = 0;
    this.backtracks = 0;
    this.found      = false;
    this.paused     = false;
    this.stopped    = false;
    this.startTime  = null;
    this.endTime    = null;

    // Callbacks
    this.onStep  = options.onStep  || (() => {});
    this.onFound = options.onFound || (() => {});
    this.onStop  = options.onStop  || (() => {});
  }

  // ─── Public API ────────────────────────────────────────────

  /** Begin the cracking simulation */
  start() {
    this.attempts   = 0;
    this.backtracks = 0;
    this.found      = false;
    this.paused     = false;
    this.stopped    = false;
    this.startTime  = Date.now();
    this._run();
  }

  /** Pause execution between steps */
  pause()  { this.paused = true;  }

  /** Resume after pause */
  resume() { this.paused = false; }

  /** Abort the simulation */
  stop()   { this.stopped = true; }

  /** Update delay mid-run (for live speed control) */
  setDelay(ms) { this.delay = ms; }

  // ─── Complexity Analysis ───────────────────────────────────

  /**
   * Returns Big-O and combinatorial data for the current config.
   * Uses BigInt to handle astronomical worst-case counts safely.
   */
  getComplexity() {
    const n = this.charset.length;
    const L = this.target.length;

    // Worst case = n^1 + n^2 + ... + n^L  (all shorter lengths too)
    let worst = 0n;
    for (let i = 1; i <= L; i++) {
      worst += BigInt(n) ** BigInt(i);
    }

    const fmt = (x) => {
      if (x >= 1_000_000_000n) return (Number(x) / 1e9).toFixed(2)  + ' Billion';
      if (x >= 1_000_000n)     return (Number(x) / 1e6).toFixed(2)  + ' Million';
      if (x >= 1_000n)         return (Number(x) / 1e3).toFixed(2)  + ' Thousand';
      return x.toString();
    };

    return {
      n,
      L,
      worstCase:       fmt(worst),
      timeComplexity:  `O(n^L)`,
      spaceComplexity: `O(L) = O(${L})`,
      bestCase:        'O(1)',
    };
  }

  // ─── Internal Async Runner ─────────────────────────────────

  async _run() {
    const L = this.target.length;

    // Try every candidate length from 1 up to target length
    for (let len = 1; len <= L; len++) {
      await this._backtrack([], len);
      if (this.stopped || this.found) break;
    }

    if (!this.stopped && !this.found) {
      this.onStop({ reason: 'exhausted', attempts: this.attempts });
    } else if (this.stopped) {
      this.onStop({ reason: 'user', attempts: this.attempts });
    }
  }

  /**
   * Recursive backtracking function
   * @param {string[]} current    - Characters chosen so far (the partial candidate)
   * @param {number}   targetLen  - Length we are building toward
   */
  async _backtrack(current, targetLen) {
    if (this.stopped) return;

    // ── Honour pause ──────────────────────────────────────────
    while (this.paused) {
      await this._sleep(100);
      if (this.stopped) return;
    }

    // ── BASE CASE: full-length candidate ready ─────────────────
    if (current.length === targetLen) {
      this.attempts++;
      const attempt = current.join('');

      // Notify UI of the CHECK event
      await this.onStep({
        type:       'check',
        attempt,
        current:    [...current],
        attempts:   this.attempts,
        backtracks: this.backtracks,
        elapsed:    Date.now() - this.startTime,
      });

      await this._sleep(this.delay);

      // ── SOLUTION FOUND ──────────────────────────────────────
      if (attempt === this.target) {
        this.found   = true;
        this.endTime = Date.now();
        await this.onFound({
          attempt,
          attempts:   this.attempts,
          backtracks: this.backtracks,
          elapsed:    this.endTime - this.startTime,
        });
      }
      return;
    }

    // ── RECURSIVE CASE: try each character at position current.length ──
    for (const char of this.charset) {
      if (this.stopped || this.found) return;
      while (this.paused) {
        await this._sleep(100);
        if (this.stopped) return;
      }

      // ❶ CHOOSE — place this character
      current.push(char);

      await this.onStep({
        type:       'explore',
        char,
        depth:      current.length,
        current:    [...current],
        attempts:   this.attempts,
        backtracks: this.backtracks,
        elapsed:    Date.now() - this.startTime,
      });

      await this._sleep(Math.max(1, Math.floor(this.delay / 3)));

      // ❷ EXPLORE — go deeper into the recursion tree
      await this._backtrack(current, targetLen);

      if (this.stopped || this.found) return;

      // ❸ UN-CHOOSE — backtrack (remove the last character)
      current.pop();
      this.backtracks++;

      await this.onStep({
        type:       'backtrack',
        char,
        depth:      current.length,
        current:    [...current],
        attempts:   this.attempts,
        backtracks: this.backtracks,
        elapsed:    Date.now() - this.startTime,
      });

      await this._sleep(Math.max(1, Math.floor(this.delay / 6)));
    }
  }

  // ─── Utility ───────────────────────────────────────────────

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}