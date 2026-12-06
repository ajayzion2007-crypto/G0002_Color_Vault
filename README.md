# Color Vault (`G0002`)

> **CRACK THE CODE. UNLOCK THE VAULT.**

**Genre:** Puzzle  
**Difficulty:** Medium  
**Live Game URL:** [https://ajayzion2007-crypto.github.io/G0002_Color_Vault/](https://ajayzion2007-crypto.github.io/G0002_Color_Vault/)  
**GitHub Repository:** [https://github.com/ajayzion2007-crypto/G0002_Color_Vault](https://github.com/ajayzion2007-crypto/G0002_Color_Vault)

---

## Description

Breach 10 high-security neon vaults before the countdown expires. Match each door's target color sequence using static and periodically shifting color keys, manage your attempts, and deploy hints when security tightens.

---

## Screenshots

The welcome page features an interactive custom SVG preview and theme tailored to **Color Vault**, transitioning directly into the 60 FPS HTML5 Canvas arena.

---

## Features

- 10 progressively challenging neon vault levels
- Periodically shifting color keys with visual cycle timers
- Hint system, attempt limits, and countdown timer
- Procedural Web Audio feedback and localStorage high scores

---

## Gameplay Instructions

Match the target color sequence shown at the top of the vault door. Keys surrounded by a rotating pink arc cycle through colors periodically—time your selection carefully. Wrong combinations cost 1 attempt and 4 seconds.

## Controls

| Input | Action |
|-------|--------|
| `Mouse Click / 1-8` | Select color key |
| `Enter` | Confirm combination |
| `Backspace` | Remove last selection |

---

## Technologies Used

- **HTML5 & HTML5 Canvas**
- **CSS3** (Custom theme, animations, responsive layout)
- **Vanilla JavaScript (ES6+)**
- **Web Audio API** (Procedural sound effects)
- **localStorage** (Persistent high scores and progress)

---

## Project Folder Structure

```text
G0002_Color_Vault/
├── index.html
├── README.md
├── LICENSE
├── .gitignore
├── assets/
│   └── icons/
│       └── gamehub.svg
├── css/
│   ├── common.css
│   └── style.css
├── js/
│   ├── common.js
│   └── game.js
├── docs/
│   ├── GAMEPLAY.md
│   └── DEVELOPMENT.md
└── .github/
    └── workflows/
        └── deploy.yml
```

---

## Installation & Local Setup

1. Clone this repository:
   ```bash
   git clone https://github.com/ajayzion2007-crypto/G0002_Color_Vault.git
   cd G0002_Color_Vault
   ```
2. Start a local static server (or use **VS Code Live Server**):
   ```bash
   python -m http.server 5500
   ```
3. Open `http://localhost:5500/` in your browser.

---

## GitHub Pages Deployment

This repository deploys automatically via GitHub Actions (`.github/workflows/deploy.yml`) on every push to `main` (and supports manual `workflow_dispatch`).

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/improvement`)
3. Commit your changes and open a Pull Request

## Credits

Developed by **Team T113**. Licensed under the [MIT License](./LICENSE).

---

## Automated Smoke Test & Scripts

- Start local server: `npm start` (or `python -m http.server 5500`)
- Run standalone smoke test: `npm test`
- Press `Escape` or `P` anytime during gameplay to pause/resume (auto-pauses when switching browser tabs).
