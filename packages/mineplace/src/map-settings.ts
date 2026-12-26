import type { BlueMapBridgeApi } from '~/types/bluemap';
import type { MapStore } from '~/types';

export function numericSettings(settings: MapStore['settings']) {
  return [
    {
      key: 'hiresDistance',
      label: 'High Resolution Render Distance',
      setter: 'setHiresDistance',
      min: settings.hiresSliderMin ?? 0,
      max: settings.hiresSliderMax ?? 500,
      step: 10,
    },
    {
      key: 'lowresDistance',
      label: 'Low Resolution Render Distance',
      setter: 'setLowresDistance',
      min: settings.lowresSliderMin ?? 500,
      max: settings.lowresSliderMax ?? 7000,
      step: 100,
    },
    {
      key: 'mouseSensitivity',
      label: 'Mouse Sensitivity',
      setter: 'setMouseSensitivity',
      min: 0.1,
      max: 5,
      step: 0.05,
    },
    {
      key: 'superSampling',
      label: 'Supersampling',
      setter: 'setSuperSampling',
      min: 0.5,
      max: 2,
      step: 0.5,
    },
  ] as const;
}

type NumericSetting = ReturnType<typeof numericSettings>[number];

export function applyNumericSetting(
  bridge: Pick<BlueMapBridgeApi, NumericSetting['setter']> | undefined,
  settings: MapStore['settings'],
  field: NumericSetting,
  value: number
) {
  if (
    !bridge ||
    !Number.isFinite(value) ||
    value < field.min ||
    value > field.max
  )
    return;
  if (settings[field.key] === value) return;
  bridge[field.setter](value);
  settings[field.key] = value;
}
