# PassCrack — Password Cracking Simulation Tool
**Design & Analysis of Algorithms — College Project (CL3)**

---

## Overview

**PassCrack** is an educational web application that demonstrates how weak passwords can be compromised using the **Backtracking algorithm**. The tool visually simulates the process of generating all possible character combinations to discover a target password, making the algorithmic concepts of backtracking tangible and intuitive.

---

## Features

| Feature | Description |
|---|---|
| 🔍 Live Attempt Display | Shows each character slot being filled and backtracked in real time |
| 🌳 Recursive Call Stack | Visual representation of the recursion depth at every step |
| 📊 Complexity Analysis | Auto-calculated Big-O, charset size (n), password length (L), worst-case combos |
| 📜 Attempt Log | Scrollable log of every full combination tested |
| ⚙️ Charset Control | Toggle lowercase, uppercase, digits, and symbols independently |
| 🎚️ Speed Control | 5 speed levels from 500 ms/step (very slow) to 3 ms/step (very fast) |
| ⏸️ Pause / Resume | Halt and continue the simulation mid-run |
| 🏆 Result Overlay | Animated success screen showing time, attempts, and backtracks |

---

## Algorithm: Backtracking

### Concept

Backtracking is a **systematic recursive search** strategy. It builds a solution incrementally, one step at a time, and abandons ("backtracks") a partial solution as soon as it determines that it cannot possibly lead to a valid complete solution.

For password cracking, this means:
1. Start with an empty string
2. At each position, **choose** a character from the charset
3. **Recurse** to fill the next position
4. When a full-length string is formed, **check** whether it matches the target
5. If not, **backtrack** (remove the last character) and try the next character
6. Repeat until the correct password is found

### Pseudocode

```
BACKTRACK(current, targetLength):
    if len(current) == targetLength:
        attempts ← attempts + 1
        if current == target:
            FOUND!  ← return
        return                        ← base case: full candidate, no match

    for each character c in charset:
        current.push(c)               ← ❶ CHOOSE
        BACKTRACK(current, targetLength)  ← ❷ EXPLORE
        current.pop()                 ← ❸ UN-CHOOSE (backtrack)
        backtracks ← backtracks + 1
```

### Complexity

| Measure | Complexity | Notes |
|---|---|---|
| **Time — Worst Case** | O(n^L) | n = charset size, L = password length |
| **Time — Best Case** | O(1) | Target is the very first combination tried |
| **Time — Average Case** | O(n^L / 2) | Password is ~halfway through the search space |
| **Space** | O(L) | Recursion depth equals password length |

**Why exponential?**  
At each of the L positions, we have n choices. The total number of candidates is therefore:

> n¹ + n² + ... + nᴸ  ≈  nᴸ  (dominated by the longest length)

A 4-character password with lowercase only has 26⁴ = **456,976** combinations.  
Adding uppercase doubles the charset to 52, giving 52⁴ = **7,311,616** — 16× harder.

---

## Project Structure

```
password-cracker/
│
├── index.html            ← Main UI page (open this in a browser)
│
├── css/
│   └── style.css         ← Cyberpunk terminal aesthetic
│
├── js/
│   ├── backtracking.js   ← Core backtracking algorithm (PasswordCracker class)
│   ├── visualizer.js     ← DOM updates & UI rendering (Visualizer class)
│   └── main.js           ← App controller — wires everything together
│
└── README.md             ← This file
```

---

## How to Run

1. **Download / extract** the project folder
2. **Open** `index.html` in any modern browser (Chrome, Firefox, Edge)
3. **No installation**, server, build step, or internet connection required
4. Enter a target password → select charset → click **▶ START**

---

## Usage Guide

### Step 1 — Enter a Password
Type the password you want to simulate cracking. For best visualization, use 3–5 characters. Passwords up to 8 characters are supported.

### Step 2 — Select Character Set
Enable checkboxes that include every character type appearing in your password:
- **Lowercase** for `abc`, `hello`
- **Digits** for `123`
- **Mixed** for `a1b` → enable Lowercase + Digits

### Step 3 — Set Speed
- **Slow** (500 ms) — ideal for step-by-step learning
- **Medium** (50 ms default) — balanced for visualization
- **Fast** (3 ms) — race mode for longer passwords

### Step 4 — Run & Observe
Watch the:
- **Slots** light up green (explore), blue (filled), red (backtrack), gold (found)
- **Call Stack** grow and shrink as recursion deepens/returns
- **Stats** count attempts, backtracks, elapsed time, and speed
- **Log** record every full combination checked

---

## Educational Takeaways

### Why does backtracking work here?
Every possible password of a given length is a leaf node in an implicit **n-ary tree** of depth L. Backtracking performs a **Depth-First Search (DFS)** of this tree, visiting each leaf exactly once.

### Why are short / simple passwords weak?
The fewer characters in the charset (n) and the shorter the password (L), the fewer combinations there are. A 3-char lowercase password has only 26³ = **17,576** guesses at most — crackable in milliseconds even on slow hardware.

### What makes passwords strong?
- Length (L↑ → nᴸ grows exponentially)
- Diversity (mix of lower + upper + digits + symbols → n↑)
- A 12-char password with all charset types (n≈95) has 95¹² ≈ **5.4 × 10²³** combinations — effectively uncrackable by brute force

---

## Limitations

- This simulator uses **JavaScript's single thread** with async/await; very large search spaces at maximum speed may cause temporary browser lag
- This is a **brute-force** simulation — real password cracking also uses dictionary attacks, rainbow tables, and GPU acceleration
- The tool does **not** interact with any real authentication system; it only simulates matching against the locally stored target string

---

## Academic Disclaimer

This tool was built purely for **educational purposes** to demonstrate the Backtracking algorithm as part of the Design and Analysis of Algorithms curriculum. It does not attempt to crack real system passwords, authentication tokens, or hashed credentials.

---

*DAA College Project — Backtracking Algorithm Simulation*