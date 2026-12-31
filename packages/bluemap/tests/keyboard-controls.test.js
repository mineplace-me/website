import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { Vector3 } from "three";
import { KeyMoveControls as Pan } from "../src/js/controls/map/keyboard/KeyMoveControls";
import { KeyRotateControls } from "../src/js/controls/map/keyboard/KeyRotateControls";
import { KeyAngleControls } from "../src/js/controls/map/keyboard/KeyAngleControls";
import { KeyZoomControls } from "../src/js/controls/map/keyboard/KeyZoomControls";
import { KeyMoveControls as Fly } from "../src/js/controls/freeflight/keyboard/KeyMoveControls";
import { KeyHeightControls } from "../src/js/controls/freeflight/keyboard/KeyHeightControls";

vi.mock("hammerjs", () => ({}));
vi.hoisted(() => {
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => null }) });
});

const canvas = {};
const root = {};
const field = { localName: "input" };
let manager;

beforeEach(() => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", { body: {}, documentElement: {} });
  manager = {
    mapViewer: { rootElement: root },
    position: new Vector3(),
    rotation: 0,
    angle: 0.5,
    distance: 100,
  };
});

afterEach(() => vi.unstubAllGlobals());

// Simulate events bubbling to the window with their original target intact.
function send(type, code, target, options = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), {
    code,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    ...options,
  });
  Object.defineProperty(event, "target", { value: target });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

const bindings = [
  ["pan", Pan, "ArrowUp", "up"],
  ["rotate", KeyRotateControls, "Delete", "left"],
  ["tilt", KeyAngleControls, "PageDown", "down"],
  ["zoom", KeyZoomControls, "Home", "out"],
  ["fly", Fly, "KeyW", "up"],
  ["altitude", KeyHeightControls, "Space", "up"],
];

it.each(bindings)("leaves %s keys to focused page controls", (_, Control, code, flag) => {
  const control = new Control(canvas, 0.1, 0.2);
  control.start(manager);
  for (const target of [field, { localName: "button" }, { isContentEditable: true }]) {
    expect(send("keydown", code, target)).toBe(false);
    expect(control[flag]).toBe(false);
  }
  for (const target of [root, canvas, document.body]) {
    expect(send("keydown", code, target)).toBe(true);
    expect(control[flag]).toBe(true);
    send("keyup", code, field);
    expect(control[flag]).toBe(false);
  }
  control.stop();
  expect(send("keydown", code, root)).toBe(false);
});

it.each(bindings)(
  "clears held %s keys and momentum across camera switches",
  (_, Control, code, flag) => {
    const control = new Control(canvas, 0.1, 0.2);
    control.start(manager);
    send("keydown", code, root);
    control.update(16);
    control.stop();
    send("keyup", code, root);
    control.start(manager);
    const camera = { ...manager, position: manager.position.clone() };
    control.update(16);
    expect(control[flag]).toBe(false);
    expect(manager).toEqual(camera);
    control.stop();
  },
);

it("stops free flight immediately on focus transfer or window blur", () => {
  const control = new Fly(canvas, 0.5, 0.1);
  control.start(manager);
  for (const [event, target] of [
    ["focusin", field],
    ["blur", window],
  ]) {
    send("keydown", "KeyD", root);
    control.update(16);
    const x = manager.position.x;
    send(event, undefined, target);
    control.update(16);
    expect(manager.position.x).toBe(x);
  }
  control.stop();
});

it("respects browser and IME shortcuts while preserving Shift + movement in free flight", () => {
  const control = new Fly(canvas, 0.5, 0.1);
  control.start(manager);
  for (const options of [
    { ctrlKey: true },
    { metaKey: true },
    { altKey: true },
    { isComposing: true },
  ]) {
    expect(send("keydown", "KeyA", root, options)).toBe(false);
  }
  expect(send("keydown", "KeyA", root, { shiftKey: true })).toBe(true);
  expect(control.left).toBe(true);
  control.stop();
});

it("preserves Alt + arrow rotation and respects already handled events", () => {
  const rotate = new KeyRotateControls(canvas, 0.5, 0.1);
  const pan = new Pan(canvas, 0.5, 0.1);
  window.addEventListener("keydown", (event) => event.preventDefault(), { once: true });
  pan.start(manager);
  rotate.start(manager);
  send("keydown", "ArrowLeft", root);
  expect(pan.left).toBe(false);
  expect(send("keydown", "ArrowLeft", root, { altKey: true })).toBe(true);
  expect(pan.left).toBe(false);
  expect(rotate.left).toBe(true);
  rotate.stop();
  pan.stop();
});
