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

import { MathUtils } from "three";
import { KeyCombination } from "../../KeyCombination";
import { KeyboardControls } from "../../KeyboardControls";

export class KeyHeightControls extends KeyboardControls {
  static KEYS = {
    UP: [new KeyCombination("Space"), new KeyCombination("PageUp")],
    DOWN: [
      new KeyCombination("ShiftLeft"),
      new KeyCombination("ShiftRight"),
      new KeyCombination("PageDown"),
    ],
  };

  deltaY = 0;

  up = false;
  down = false;

  /**
   * @param delta {number}
   * @param _map {Map}
   */
  update(delta, _map) {
    if (this.up) this.deltaY += 1;
    if (this.down) this.deltaY -= 1;

    if (this.deltaY === 0) return;

    let smoothing = this.stiffness / (16.666 / delta);
    smoothing = MathUtils.clamp(smoothing, 0, 1);

    this.manager.position.y += this.deltaY * smoothing * this.speed * delta * 0.06;

    this.deltaY *= 1 - smoothing;
    if (Math.abs(this.deltaY) < 0.0001) {
      this.deltaY = 0;
    }
  }

  /**
   * @param evt {KeyboardEvent}
   */
  onKeyDown = (evt) => {
    if (evt.altKey) return;
    if (KeyCombination.oneUp(evt, ...KeyHeightControls.KEYS.UP)) {
      this.up = true;
      evt.preventDefault();
    } else if (KeyCombination.oneUp(evt, ...KeyHeightControls.KEYS.DOWN)) {
      this.down = true;
      evt.preventDefault();
    }
  };

  /**
   * @param evt {KeyboardEvent}
   */
  onKeyUp = (evt) => {
    if (KeyCombination.oneUp(evt, ...KeyHeightControls.KEYS.UP)) {
      this.up = false;
    }
    if (KeyCombination.oneUp(evt, ...KeyHeightControls.KEYS.DOWN)) {
      this.down = false;
    }
  };

  onStop = () => {
    this.deltaY = 0;
    this.up = false;
    this.down = false;
  };
}
