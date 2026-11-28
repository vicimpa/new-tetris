# New Tetris

**New Tetris** is a modern implementation of the classic Tetris game, built using react and the Canvas 2D API. The project focuses on clean code, performance, and a minimalist interface.

---

## 📸 Screenshots

![Screenshot 1](screen/screen1.png)
*Gameplay with active pieces and next queue.*

![Screenshot 2](screen/screen2.png)
*Particle effects on line clear.*

![Screenshot 3](screen/screen3.png)
*Particle effects on dash piece.*

---

## 🚀 Installation and Running

### 1. Clone the repository

```bash
git clone https://github.com/vicimpa/new-tetris.git
cd new-tetris
```

### 2. Install dependencies

```bash
bun install
# or
npm install
```

### 3. Run in development mode

```bash
bun dev
# or
npm run dev
```

### 4. Open the game

Open your browser and go to [http://localhost:3344](http://localhost:3344).

---

## 🧩 Project Structure

* `src/`: Application source code

  * `core/`: Game logic (mechanics, state management)
  * `ui/`: User interface components (game field, stats, settings)
  * `hooks/`: Custom hooks for state and effects
  * `utils/`: Utilities and helper functions
* `public/`: Static assets (icons, fonts, etc.)
* `index.html`: Entry point of the application

---

## 🎮 Key Features

- **Solo modes** include progressive Marathon, 40-line Sprint, and Zen with no gravity or lock timer.
- **Replays** record solo inputs and timing. The Replays menu can save a run, play it back, and import or export a JSON file.
- **Controls** include keyboard, touch, and standard gamepad mapping in solo play. Settings → Input lets you tune DAS and ARR for keyboard and gamepad.
- **Sound** is synthesized in the browser. Settings → Audio has a separate level for the danger cues.
- **Offline play** works on the production build after the site finishes caching on the first visit. Use the browser’s install command to add the app to your device.

Run the game-engine tests with `bun test`.

---

## 📦 Technologies

* **React** and **Signals** power the interface and reactive game state.
* **Canvas 2D API**: Used for rendering the game field and animations.
* **TypeScript**: Static typing for increased reliability.
* **Bun**: Modern runtime and build tool.
* **Vite**: Fast development server with hot module replacement.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
