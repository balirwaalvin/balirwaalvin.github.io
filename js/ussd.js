/* The phone's brain: dialling, the USSD menu and Snake.
   No DOM and no three.js here, so it can be tested with `node --test`. */

export const CODE = "*256#";

const MENU = {
  en: "Balirwa Alvin Daniel\n1. My work\n2. How I build\n3. Toolbox\n4. Contact me\n5. Play Snake\n0. Luganda",
  lg: "Balirwa Alvin Daniel\n1. Emirimu gyange\n2. Engeri gye nkola\n3. Bye nkozesa\n4. Mpandiikira\n5. Zannya Snake\n0. English",
};

/* Each screen: its text, and what each key does. A string opens another
   screen; an object is an action for the page ({go} scrolls, {open} is a link). */
const SCREENS = {
  work: {
    text: "My work\n1. PDM Tracking\n2. Omega quantum app\n3. EduPay payroll\n4. NutriCan\n5. All projects\n0. Back",
    keys: { 1: "pdm", 2: "omega", 3: "edupay", 4: "nutrican", 5: { go: "projects" }, 0: "menu" },
  },
  pdm: {
    text: "PDM Tracking System\nParish loans, from\nvillage to ministry.\nDjango, USSD, SMS\n1. Show me\n0. Back",
    keys: { 1: { go: "pdm" }, 0: "work" },
  },
  omega: {
    text: "Omega\nQuantum computing\nfor UCU students.\nNext.js, Three.js\n1. Show me\n0. Back",
    keys: { 1: { go: "omega" }, 0: "work" },
  },
  edupay: {
    text: "EduPay\nThe person who runs\npayroll can't approve\nit. PostgreSQL checks.\n1. Show me\n0. Back",
    keys: { 1: { go: "p-edupay" }, 0: "work" },
  },
  nutrican: {
    text: "NutriCan\nMeal plans for people\nin cervical cancer\ncare.\n1. Show me\n0. Back",
    keys: { 1: { go: "p-nutrican" }, 0: "work" },
  },
  contact: {
    text: "Contact me\n1. Email\n2. GitHub\n3. LinkedIn\n4. X\n0. Back",
    keys: { 1: { open: "email" }, 2: { open: "github" }, 3: { open: "linkedin" }, 4: { open: "x" }, 0: "menu" },
  },
};
const MENU_KEYS = { 1: "work", 2: { go: "method" }, 3: { go: "projects" }, 4: "contact", 5: "snake", 0: "lang" };

export const COLS = 20, ROWS = 14;
const TURN = { 2: [0, -1], 4: [-1, 0], 6: [1, 0], 8: [0, 1] };

export class Phone {
  constructor({ onAction = () => {}, onChange = () => {}, random = Math.random } = {}) {
    Object.assign(this, { onAction, random, onChange: () => {} });
    this.lang = "en";
    this.best = 0;
    this.idle();
    this.onChange = onChange; // only after the first screen is ready
  }

  idle() {
    this.mode = "idle";
    this.dialled = "";
    this.note = "";
    this.onChange();
  }

  /** The text on the screen now. */
  get text() {
    if (this.mode === "idle") return this.note || this.dialled || `Dial ${CODE}\nthen press call`;
    if (this.mode === "snake") return this.snake.over ? `Game over\nScore ${this.snake.score}\nBest ${this.best}\n5. Play again\n0. Back` : `Snake. Score ${this.snake.score}`;
    return this.mode === "menu" ? MENU[this.lang] : SCREENS[this.mode].text;
  }

  press(key) {
    if (key === "end") return this.idle();
    if (this.mode === "idle") this.dial(key);
    else if (this.mode === "snake") this.steer(key);
    else this.choose(key);
    this.onChange();
  }

  dial(key) {
    if (key === "call") {
      if (this.dialled === CODE) this.mode = "menu";
      else this.note = this.dialled ? `${this.dialled}\nConnection problem\nor invalid MMI code.` : "";
      this.dialled = "";
    } else if (key === "back") this.dialled = this.dialled.slice(0, -1);
    else {
      this.note = "";
      this.dialled = (this.dialled + key).slice(-14);
    }
  }

  choose(key) {
    if (key === "back") key = "0";
    const next = (this.mode === "menu" ? MENU_KEYS : SCREENS[this.mode].keys)[key];
    if (!next) return;
    if (next === "lang") this.lang = this.lang === "en" ? "lg" : "en";
    else if (next === "snake") this.startSnake();
    else if (typeof next === "string") this.mode = next;
    else this.onAction(next);
  }

  /* Snake ---------------------------------------------------------------- */
  startSnake() {
    this.mode = "snake";
    this.snake = { body: [[6, 7], [5, 7], [4, 7]], dir: [1, 0], turns: [], food: [14, 7], score: 0, over: false };
  }

  steer(key) {
    const s = this.snake;
    if (s.over) {
      if (key === "5" || key === "call") this.startSnake();
      if (key === "0" || key === "back") this.mode = "menu";
      return;
    }
    if (key === "0" || key === "back") { this.mode = "menu"; return; }
    const turn = TURN[key], last = s.turns.at(-1) || s.dir;
    // Queue quick double turns, and never reverse into the neck.
    if (turn && s.turns.length < 2 && turn[0] !== -last[0] | turn[1] !== -last[1]) s.turns.push(turn);
  }

  /** Move the snake one step. The page calls this on a timer. */
  tick() {
    const s = this.snake;
    if (this.mode !== "snake" || s.over) return;
    s.dir = s.turns.shift() || s.dir;
    const head = [(s.body[0][0] + s.dir[0] + COLS) % COLS, (s.body[0][1] + s.dir[1] + ROWS) % ROWS];
    const ate = head[0] === s.food[0] && head[1] === s.food[1];
    if (!ate) s.body.pop();
    if (s.body.some(([x, y]) => x === head[0] && y === head[1])) {
      s.over = true;
      this.best = Math.max(this.best, s.score);
    }
    s.body.unshift(head);
    if (ate) {
      s.score += 1;
      const free = [];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!s.body.some((b) => b[0] === x && b[1] === y)) free.push([x, y]);
      s.food = free[Math.floor(this.random() * free.length)];
    }
    this.onChange();
  }
}
