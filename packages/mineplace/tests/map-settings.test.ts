import { expect, it, vi } from 'vite-plus/test';
import { applyNumericSetting, numericSettings } from '../src/map-settings';
import type { MapStore } from '../src/types';

function mockBridge() {
  return {
    setSuperSampling: vi.fn(),
    setHiresDistance: vi.fn(),
    setLowresDistance: vi.fn(),
    setMouseSensitivity: vi.fn(),
  };
}

it.each(numericSettings({}))(
  'applies $key only once and within its limits',
  (field) => {
    const settings: MapStore['settings'] = {};
    const bridge = mockBridge();
    for (const value of [
      NaN,
      Infinity,
      field.min - field.step,
      field.max + field.step,
    ]) {
      applyNumericSetting(bridge, settings, field, value);
    }
    expect(settings[field.key]).toBeUndefined();
    expect(bridge[field.setter]).not.toHaveBeenCalled();

    for (const value of [field.min, field.min, field.max]) {
      applyNumericSetting(bridge, settings, field, value);
    }
    expect(settings[field.key]).toBe(field.max);
    expect(bridge[field.setter].mock.calls).toEqual([[field.min], [field.max]]);
  }
);

it('uses the configured distance limits and waits for the bridge', () => {
  const settings = { hiresSliderMin: 20, hiresSliderMax: 300 };
  const [hires] = numericSettings(settings);
  expect(hires.min).toBe(20);
  expect(hires.max).toBe(300);
  applyNumericSetting(undefined, settings, hires, 100);
  expect(settings).not.toHaveProperty('hiresDistance');
});
