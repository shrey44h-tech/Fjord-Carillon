class InputHandler {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.keysJustPressed = new Set();

    this.mouse = {
      x: 0,
      y: 0,
      isDown: false,
      justPressed: false,
      button: -1
    };

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (!this.keys.has(e.code)) {
        this.keysJustPressed.add(e.code);
      }
      this.keys.add(e.code);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
      this.keysJustPressed.clear();
      this.mouse.isDown = false;
      this.mouse.justPressed = false;
    });

    this.canvas.addEventListener("mousemove", (e) => {
      this._updateMousePosition(e);
    });

    this.canvas.addEventListener("mousedown", (e) => {
      this._updateMousePosition(e);
      if (!this.mouse.isDown) {
        this.mouse.justPressed = true;
      }
      this.mouse.isDown = true;
      this.mouse.button = e.button;
    });

    window.addEventListener("mouseup", (e) => {
      this._updateMousePosition(e);
      this.mouse.isDown = false;
      this.mouse.button = -1;
    });

    this.canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });
  }

  _updateMousePosition(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    this.mouse.x = (e.clientX - rect.left) * scaleX;
    this.mouse.y = (e.clientY - rect.top) * scaleY;
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  wasKeyJustPressed(code) {
    return this.keysJustPressed.has(code);
  }

  endFrame() {
    this.keysJustPressed.clear();
    this.mouse.justPressed = false;
  }
}
