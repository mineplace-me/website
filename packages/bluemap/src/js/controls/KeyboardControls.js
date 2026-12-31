/*
 * This file is part of BlueMap, licensed under the MIT License (MIT).
 *
 * Copyright (c) Blue (Lukas Rieger) <https://bluecolored.de>
 * Copyright (c) contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

// All camera modes listen on window so an unfocused canvas can still be navigated.
export class KeyboardControls {
  constructor(target, speed, stiffness) {
    this.target = target;
    this.manager = null;
    this.speed = speed;
    this.stiffness = stiffness;
  }

  start(manager) {
    this.manager = manager;
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.onKeyUp, true);
    window.addEventListener("focusin", this.handleFocusIn, true);
    window.addEventListener("blur", this.onStop);
  }

  stop() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.onKeyUp, true);
    window.removeEventListener("focusin", this.handleFocusIn, true);
    window.removeEventListener("blur", this.onStop);
    this.onStop();
  }

  // Leave typing, scrolling and keyboard activation to the focused widget.
  isMapTarget(target) {
    return (
      !target?.isContentEditable &&
      (target === this.target ||
        target === this.manager.mapViewer?.rootElement ||
        target === document.body ||
        target === document.documentElement ||
        target === document ||
        target === window)
    );
  }

  handleKeyDown = (event) => {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
    if (this.isMapTarget(event.target)) this.onKeyDown(event);
  };

  // A dialog can consume the eventual keyup. Stop as soon as it takes focus.
  handleFocusIn = (event) => {
    if (!this.isMapTarget(event.target)) this.onStop();
  };
}
