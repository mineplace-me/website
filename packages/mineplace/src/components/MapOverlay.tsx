import {
  component$,
  type Component,
  Signal,
  QRL,
  useSignal,
} from '@qwik.dev/core';
import { Birdflop } from '@luminescent/icons-qwik';
import Users from 'lucide-icons-qwik/icons/Users';
import type { IconProps } from 'lucide-icons-qwik';
import type { usePlayerSearch } from '~/player-search';
import Trophy from 'lucide-icons-qwik/icons/Trophy';
import Settings from 'lucide-icons-qwik/icons/Settings';
import { MapLink } from './MapLink';
import Sun from 'lucide-icons-qwik/icons/Sun';
import RefreshCcw from 'lucide-icons-qwik/icons/RefreshCcw';
import { Label, NumberInput, Toggle, SelectMenu } from '@luminescent/ui-qwik';
import type { MapStore } from '~/types';
import type { LeaderboardResponse } from '~/leaderboard';
import { SocialButtons } from './HeroSection';
import { applyNumericSetting, numericSettings } from '~/map-settings';

const Mineplace = '/branding/icon.svg';

type ViewModeOption = {
  name: string;
  icon: Component<IconProps>;
  description: string;
};

export type MapOverlayProps = {
  closed: Signal<boolean>;
  playerSearch: ReturnType<typeof usePlayerSearch>;
  sidebarOpen: Signal<boolean>;
  mapStore: MapStore;
  leaderboard: { value: LeaderboardResponse | undefined };
  setPosition: QRL<(pos: { x?: number; y?: number; z?: number }) => void>;
  setViewMode: QRL<(mode: 'flat' | 'perspective' | 'free') => void>;
  viewModeOptions: Record<string, ViewModeOption>;
  CurrentViewMode: ViewModeOption;
  refreshLeaderboard$: QRL<() => Promise<void>>;
};

export const MapOverlay = component$<MapOverlayProps>(
  ({
    closed,
    playerSearch,
    sidebarOpen,
    mapStore,
    leaderboard,
    setPosition,
    setViewMode,
    viewModeOptions,
    CurrentViewMode,
    refreshLeaderboard$,
  }) => {
    const status = useSignal<'loading' | 'error' | 'ready'>('ready');
    const rankings = status.value === 'ready' ? leaderboard.value : undefined;
    const entries = rankings?.data.leaderboard ?? [];
    const ready = mapStore.loadState === 'ready';
    const showSidebar =
      sidebarOpen.value && (ready || mapStore.sidebar === 'leaderboard');

    return (
      <div
        inert={!closed.value}
        class={{
          'pointer-events-none fixed inset-2 flex w-full flex-col items-start justify-between gap-2 pr-4 sm:flex-row': true,
        }}
      >
        <div class="flex w-full flex-1 flex-col items-start gap-2 lg:w-auto">
          <button
            class={{
              'lum-btn w-full cursor-pointer flex-row items-center p-4 text-left drop-shadow-xl backdrop-blur-lg transition-all duration-400 hover:duration-400 lg:w-auto': true,
              '-mt-10 opacity-0': !closed.value,
              'pointer-events-auto': closed.value,
            }}
            aria-label="Open Mineplace home"
            aria-haspopup="dialog"
            onClick$={() => (closed.value = !closed.value)}
          >
            <img src={Mineplace} width={48} height={48} alt="Mineplace Logo" />
            <span class="text-2xl font-bold">
              Mineplace
              <span class="flex items-center gap-1 text-base font-normal">
                <Birdflop size={20} />
                Powered by Birdflop Hosting
              </span>
            </span>
          </button>
          <div
            class={{
              'flex h-full flex-1 gap-1': true,
            }}
          >
            <div>
              <div
                class={{
                  'lum-card flex-col gap-1 p-2 drop-shadow-xl backdrop-blur-lg transition-all duration-400': true,
                  'opacity-0': !closed.value,
                  'pointer-events-auto': closed.value,
                }}
              >
                <button
                  aria-label="Online players"
                  disabled={!ready}
                  aria-expanded={mapStore.sidebar === 'player' && showSidebar}
                  class={{
                    'lum-btn rounded-lum-2 p-2': true,
                    'lum-bg-transparent':
                      mapStore.sidebar !== 'player' || !showSidebar,
                  }}
                  onClick$={() => {
                    if (mapStore.sidebar == 'player' && sidebarOpen.value)
                      return (sidebarOpen.value = false);
                    sidebarOpen.value = true;
                    mapStore.sidebar = 'player';
                  }}
                >
                  <Users size={24} />
                </button>
                <button
                  class={{
                    'lum-btn rounded-lum-2 p-2': true,
                    'lum-bg-transparent':
                      mapStore.sidebar !== 'leaderboard' || !sidebarOpen.value,
                  }}
                  aria-label="Leaderboard"
                  aria-expanded={
                    mapStore.sidebar === 'leaderboard' && sidebarOpen.value
                  }
                  onClick$={async () => {
                    if (mapStore.sidebar == 'leaderboard' && sidebarOpen.value)
                      return (sidebarOpen.value = false);
                    sidebarOpen.value = true;
                    mapStore.sidebar = 'leaderboard';
                    if (status.value === 'loading') return;
                    status.value = 'loading';
                    try {
                      await refreshLeaderboard$();
                      status.value = 'ready';
                    } catch {
                      status.value = 'error';
                    }
                  }}
                >
                  <Trophy size={24} />
                </button>
                <button
                  class={{
                    'lum-btn rounded-lum-2 p-2': true,
                    'lum-bg-transparent':
                      mapStore.sidebar !== 'settings' || !showSidebar,
                  }}
                  aria-label="Map settings"
                  disabled={!ready}
                  aria-expanded={mapStore.sidebar === 'settings' && showSidebar}
                  onClick$={() => {
                    if (mapStore.sidebar == 'settings' && sidebarOpen.value)
                      return (sidebarOpen.value = false);
                    sidebarOpen.value = true;
                    mapStore.sidebar = 'settings';
                  }}
                >
                  <Settings size={24} />
                </button>
                <hr class="border-lum-border/40 my-2" />
                <button
                  aria-label="Cycle sunlight"
                  disabled={!ready}
                  onClick$={() => {
                    const bridge = window.BlueMapBridge;
                    if (!bridge) return;
                    bridge.cycleSunlightStrength();
                    mapStore.settings.sunlightStrength =
                      bridge.getSettings().sunlightStrength;
                  }}
                  class="lum-btn rounded-lum-2 lum-bg-transparent p-2"
                >
                  <Sun size={24} />
                </button>
                <button
                  aria-label="Refresh map"
                  disabled={!ready}
                  onClick$={async () => {
                    const bridge = window.BlueMapBridge;
                    if (!bridge || mapStore.loadState !== 'ready') return;
                    mapStore.loadState = 'refreshing';
                    // The mount's error handler owns failed refreshes.
                    if (await bridge.updateMap()) mapStore.loadState = 'ready';
                  }}
                  class="lum-btn rounded-lum-2 lum-bg-transparent p-2"
                >
                  <RefreshCcw size={24} />
                </button>
                <MapLink disabled={!ready} />
              </div>
            </div>
            <div
              inert={!closed.value || !showSidebar}
              class={{
                'lum-card -z-1 flex-col gap-1 p-4 drop-shadow-xl backdrop-blur-lg transition-all duration-300': true,
                'ml-[-100%] opacity-0': !closed.value || !showSidebar,
                'pointer-events-auto': closed.value,
                'min-w-68': showSidebar,
              }}
            >
              {mapStore.sidebar === 'player' && (
                <>
                  <h2 class="mb-2 flex items-center gap-2 text-2xl font-bold">
                    <Users size={24} />
                    Online Players: {mapStore.players.length}
                  </h2>
                  <input
                    type="search"
                    aria-label="Search online players"
                    class="lum-input rounded-lum-2 mb-1 w-full"
                    placeholder="Search by name"
                    autoComplete="off"
                    spellcheck={false}
                    bind:value={playerSearch.query}
                    stoppropagation:keydown
                    onKeyDown$={(event) => {
                      if (event.key === 'Escape') playerSearch.query.value = '';
                    }}
                  />
                  <span class="text-lum-text-secondary text-sm" role="status">
                    {playerSearch.message.value}
                  </span>
                </>
              )}
              {mapStore.sidebar === 'settings' && (
                <h2 class="mb-2 flex items-center gap-2 text-2xl font-bold">
                  <Settings size={24} />
                  Settings
                </h2>
              )}
              {mapStore.sidebar === 'leaderboard' && (
                <h2 class="mb-2 flex items-center gap-2 text-2xl font-bold">
                  <Trophy size={24} />
                  Leaderboard{' '}
                  {rankings?.success && rankings.data.totalPlayers
                    ? `(${entries.length}/${rankings.data.totalPlayers} players)`
                    : ''}
                </h2>
              )}
              {mapStore.sidebar === 'player' && (
                <div class="flex max-h-[min(44dvh,30rem)] flex-col gap-2 overflow-y-auto overscroll-contain *:shrink-0">
                  {playerSearch.results.value.map((player) => (
                    <button
                      key={player.uuid}
                      class="lum-btn rounded-lum-2 cursor-pointer flex-row items-center gap-4 p-4 text-left"
                      onClick$={() => void setPosition(player.position)}
                    >
                      <span>
                        <img
                          src={`https://mc-heads.net/head/${player.uuid}`}
                          alt={player.name}
                          class="rounded-lum-3"
                          width={48}
                          height={48}
                        />
                      </span>
                      <span class="flex flex-1 flex-col">
                        <span class="text-lg font-bold">{player.name}</span>
                        <span class="text-xs text-gray-500">
                          ({Math.round(player.position.x)},{' '}
                          {Math.round(player.position.y)},{' '}
                          {Math.round(player.position.z)})
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {mapStore.sidebar === 'leaderboard' && (
                <div class="flex flex-col gap-1">
                  {status.value === 'loading' ? (
                    <p role="status">Loading rankings…</p>
                  ) : !rankings?.success ? (
                    <p role="status">Rankings unavailable. Reopen to retry.</p>
                  ) : entries.length === 0 ? (
                    <p role="status">No players ranked yet.</p>
                  ) : (
                    entries.map((entry) => (
                      <div
                        key={entry.uuid}
                        class="lum-btn-p-2 lum-card rounded-lum-2 flex-row justify-between"
                      >
                        <div class="flex items-center gap-2">
                          <span class="font-bold">{entry.rank}.</span>
                          <img
                            src={`https://mc-heads.net/head/${entry.uuid}`}
                            alt={entry.username}
                            class="rounded-lum-3"
                            width={24}
                            height={24}
                          />
                          <span class="font-bold">{entry.username}</span>
                        </div>
                        <span class="text-green-500">{entry.totalActions}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
              {mapStore.sidebar === 'settings' && (
                <div class="flex flex-col gap-2">
                  {numericSettings(mapStore.settings).map((field) => (
                    <Label key={field.key} label={field.label}>
                      <NumberInput
                        id={field.key}
                        class={{ 'w-20': true }}
                        input
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={mapStore.settings[field.key]}
                        disabled={mapStore.settings[field.key] == null}
                        onInput$={(_, el) => {
                          if (!el.validity.valid) return;
                          applyNumericSetting(
                            window.BlueMapBridge,
                            mapStore.settings,
                            field,
                            el.valueAsNumber
                          );
                        }}
                        onChange$={(_, el) => {
                          if (!el.validity.valid || el.value === '') {
                            el.value = String(
                              mapStore.settings[field.key] ?? ''
                            );
                          }
                        }}
                      />
                    </Label>
                  ))}
                  <Toggle
                    id="pauseTileLoading"
                    checked={mapStore.settings.pauseTileLoading}
                    onChange$={(e, el) => {
                      mapStore.settings.pauseTileLoading = el.checked;
                      window.BlueMapBridge?.setPauseTileLoading(el.checked);
                    }}
                  >
                    Pause Tile Loading
                  </Toggle>
                  <Toggle
                    id="invertMouse"
                    checked={mapStore.settings.invertMouse}
                    onChange$={(e, el) => {
                      mapStore.settings.invertMouse = el.checked;
                      window.BlueMapBridge?.setInvertMouse(el.checked);
                    }}
                  >
                    Invert Mouse
                  </Toggle>
                  <Toggle
                    id="showChunkBorders"
                    checked={mapStore.settings.showChunkBorders}
                    onChange$={(e, el) => {
                      mapStore.settings.showChunkBorders = el.checked;
                      window.BlueMapBridge?.setChunkBorders(el.checked);
                    }}
                  >
                    Show Chunk Borders
                  </Toggle>
                  <Toggle
                    id="showDebug"
                    checked={mapStore.settings.showDebug}
                    onChange$={(e, el) => {
                      mapStore.settings.showDebug = el.checked;
                      window.BlueMapBridge?.setDebug(el.checked);
                    }}
                  >
                    Show Debug Info
                  </Toggle>
                </div>
              )}
            </div>
          </div>
        </div>
        <div class="flex-1 lg:hidden"></div>
        <div class="flex w-full justify-center gap-2 lg:flex-1">
          {(['x', 'y', 'z'] as const).map((axis) => (
            <div
              key={axis}
              class={{
                'lum-card flex flex-row items-center gap-2 p-2 drop-shadow-xl backdrop-blur-lg transition-all duration-400': true,
                '-mt-10 opacity-0': !closed.value,
                'pointer-events-auto': closed.value,
              }}
            >
              <label
                for={axis}
                class={{
                  'pr-2 pl-3 text-xl font-bold': true,
                  'text-red-300': axis === 'x',
                  'text-green-300': axis === 'y',
                  'text-blue-300': axis === 'z',
                }}
              >
                {axis}
              </label>
              <input
                id={axis}
                type="number"
                disabled={!ready}
                class="lum-input rounded-lum-2 w-20 text-center"
                readOnly={axis === 'y' && mapStore.viewMode !== 'free'}
                title={
                  axis === 'y'
                    ? 'Height is adjustable in Free Flight'
                    : undefined
                }
                value={mapStore.position[axis]}
                onChange$={(_, el) => {
                  if (Number.isFinite(el.valueAsNumber)) {
                    void setPosition({ [axis]: el.valueAsNumber });
                  } else {
                    el.value = String(mapStore.position[axis]);
                  }
                }}
              />
            </div>
          ))}
        </div>
        <div class="flex-1 lg:hidden"></div>
        <div class="flex w-full items-start justify-end gap-2 lg:w-auto lg:flex-1">
          <div
            class={{
              'flex w-full flex-col items-end gap-2 lg:w-auto': true,
              'pointer-events-auto': closed.value,
            }}
          >
            <div
              class={{
                'lum-card flex w-full gap-1 p-2 drop-shadow-xl backdrop-blur-lg transition-all duration-400': true,
                '-mt-10 opacity-0': !closed.value,
              }}
            >
              <SocialButtons />
            </div>
            <SelectMenu
              align="right"
              disabled={!ready}
              class={{
                'hidden gap-1 drop-shadow-xl backdrop-blur-lg transition-all duration-400 lg:flex': true,
                'opacity-0': !closed.value,
              }}
              values={Object.entries(viewModeOptions).map(([key, option]) => ({
                name: option.name,
                value: key,
              }))}
              value={mapStore.viewMode}
              onChange$={(e, el) =>
                void setViewMode(el.value as 'flat' | 'perspective' | 'free')
              }
            >
              <CurrentViewMode.icon q:slot="dropdown-before" />
              {Object.entries(viewModeOptions).map(([key, option]) => (
                <option.icon key={key} q:slot={`before-${key}`} />
              ))}
              {Object.entries(viewModeOptions).map(([key, option]) => (
                <span
                  key={key}
                  q:slot={`after-${key}`}
                  class="text-lum-text-secondary text-sm"
                >
                  {option.description}
                </span>
              ))}
            </SelectMenu>
          </div>
        </div>
      </div>
    );
  }
);
