import {
  component$,
  type Component,
  Signal,
  QRL,
  useId,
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
    const sidebarId = useId();
    const status = useSignal<'loading' | 'error' | 'ready'>('ready');
    const rankings = status.value === 'ready' ? leaderboard.value : undefined;
    const entries = rankings?.data.leaderboard ?? [];
    const ready = mapStore.loadState === 'ready';
    const showSidebar =
      sidebarOpen.value && (ready || mapStore.sidebar === 'leaderboard');

    return (
      <div
        inert={!closed.value}
        class="pointer-events-none fixed inset-2 grid grid-cols-[auto_1fr] grid-rows-[auto_minmax(0,1fr)_auto] items-start gap-2 md:grid-cols-[auto_1fr_auto] xl:grid-cols-[1fr_auto_1fr] xl:grid-rows-[auto_minmax(0,1fr)]"
      >
        <div class="contents">
          <button
            class={{
              'lum-btn col-start-1 row-start-1 cursor-pointer flex-row items-center justify-self-start p-2 text-left drop-shadow-xl backdrop-blur-lg transition-all duration-400 lg:p-4': true,
              '-mt-10 opacity-0': !closed.value,
              'pointer-events-auto': closed.value,
            }}
            aria-label="Open Mineplace home"
            title="Home, server address, links and store"
            aria-haspopup="dialog"
            onClick$={() => (closed.value = !closed.value)}
          >
            <img
              src={Mineplace}
              width={48}
              height={48}
              class="size-8 lg:size-12"
              alt="Mineplace Logo"
            />
            <span class="hidden text-2xl font-bold lg:block">
              Mineplace
              <span class="flex items-center gap-1 text-base font-normal">
                <Birdflop size={20} />
                Powered by Birdflop Hosting
              </span>
            </span>
          </button>
          <div class="col-span-full row-start-2 flex h-full min-h-0 items-start gap-1">
            <div class="z-10 shrink-0">
              <div
                class={{
                  'lum-card flex-col gap-1 p-2 drop-shadow-xl backdrop-blur-lg transition-all duration-400 [@media(max-height:28rem)]:grid [@media(max-height:28rem)]:grid-cols-2': true,
                  'opacity-0': !closed.value,
                  'pointer-events-auto': closed.value,
                }}
              >
                <button
                  aria-label="Online players"
                  disabled={!ready || !mapStore.capabilities?.players}
                  aria-controls={sidebarId}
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
                  aria-controls={sidebarId}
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
                  aria-controls={sidebarId}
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
                <hr class="border-lum-border/40 my-2 [@media(max-height:28rem)]:hidden" />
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
                  onClick$={() => mapStore.refresh?.()}
                  class="lum-btn rounded-lum-2 lum-bg-transparent p-2"
                >
                  <RefreshCcw size={24} />
                </button>
                <MapLink disabled={!ready || !mapStore.capabilities?.link} />
              </div>
            </div>
            <div
              key={mapStore.sidebar ?? 'closed'}
              id={sidebarId}
              role="region"
              aria-labelledby={`${sidebarId}-title`}
              tabIndex={showSidebar ? 0 : -1}
              inert={!closed.value || !showSidebar}
              class={{
                'lum-card max-h-full w-80 min-w-0 flex-col gap-1 overflow-y-auto overscroll-contain p-2 drop-shadow-xl backdrop-blur-lg motion-safe:transition-[opacity,translate] motion-safe:duration-300 sm:p-4': true,
                '-translate-x-full opacity-0': !closed.value || !showSidebar,
                'pointer-events-auto': closed.value && showSidebar,
              }}
            >
              {mapStore.sidebar === 'player' && (
                <>
                  <h2
                    id={`${sidebarId}-title`}
                    class="mb-2 flex items-center gap-2 text-xl font-bold sm:text-2xl"
                  >
                    <Users size={24} />
                    Online Players: {mapStore.players.length}
                  </h2>
                  <input
                    type="search"
                    aria-label="Search online players"
                    class="lum-input rounded-lum-2 mb-1 w-full min-w-0 shrink-0"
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
                <h2
                  id={`${sidebarId}-title`}
                  class="mb-2 flex items-center gap-2 text-xl font-bold sm:text-2xl"
                >
                  <Settings size={24} />
                  Settings
                </h2>
              )}
              {mapStore.sidebar === 'leaderboard' && (
                <h2
                  id={`${sidebarId}-title`}
                  class="mb-2 flex items-center gap-2 text-xl font-bold sm:text-2xl"
                >
                  <Trophy size={24} />
                  Leaderboard{' '}
                  {rankings?.success && rankings.data.totalPlayers
                    ? `(${entries.length}/${rankings.data.totalPlayers} players)`
                    : ''}
                </h2>
              )}
              {mapStore.sidebar === 'player' && (
                <div class="flex min-h-28 flex-col gap-2 overflow-y-auto overscroll-contain *:shrink-0 empty:hidden">
                  {playerSearch.results.value.map((player) => (
                    <button
                      key={player.uuid}
                      class="lum-btn rounded-lum-2 cursor-pointer flex-row items-center gap-2 p-2 text-left sm:gap-4 sm:p-4"
                      onClick$={() => void setPosition(player.position)}
                    >
                      <span>
                        <img
                          src={`https://mc-heads.net/head/${player.uuid}`}
                          aria-hidden="true"
                          alt={player.name}
                          class="rounded-lum-3 size-8 sm:size-12"
                          width={48}
                          height={48}
                        />
                      </span>
                      <span class="flex min-w-0 flex-1 flex-col wrap-anywhere">
                        <span class="font-bold sm:text-lg">{player.name}</span>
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
                        class="lum-card rounded-lum-2 grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-2 p-2 text-sm sm:text-base"
                      >
                        <span class="row-span-2 font-bold">{entry.rank}.</span>
                        <img
                          src={`https://mc-heads.net/head/${entry.uuid}`}
                          aria-hidden="true"
                          alt={entry.username}
                          class="rounded-lum-3 row-span-2"
                          width={24}
                          height={24}
                        />
                        <span class="font-bold wrap-anywhere">
                          {entry.username}
                        </span>
                        <span class="text-green-700 dark:text-green-300">
                          {entry.totalActions}
                        </span>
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
        <div class="col-span-full row-start-3 flex w-full max-w-[26rem] gap-1 justify-self-center sm:gap-2 xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:w-[26rem]">
          {(['x', 'y', 'z'] as const).map((axis) => (
            <div
              key={axis}
              class={{
                'lum-card flex min-w-0 flex-1 flex-row items-center gap-1 p-1 drop-shadow-xl backdrop-blur-lg transition-all duration-400 sm:gap-2 sm:p-2': true,
                '-mt-10 opacity-0': !closed.value,
                'pointer-events-auto': closed.value,
              }}
            >
              <label
                for={axis}
                class={{
                  'pl-1 text-lg font-bold sm:pr-2 sm:pl-3 sm:text-xl': true,
                  'text-red-700 dark:text-red-300': axis === 'x',
                  'text-green-700 dark:text-green-300': axis === 'y',
                  'text-blue-700 dark:text-blue-300': axis === 'z',
                }}
              >
                {axis}
              </label>
              <input
                id={axis}
                type="number"
                disabled={!ready}
                class="lum-input rounded-lum-2 w-full min-w-0 px-1 text-center"
                readOnly={
                  !mapStore.capabilities?.position ||
                  (axis === 'y' && mapStore.viewMode !== 'free')
                }
                title={
                  axis === 'y' && mapStore.capabilities?.position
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
        <div class="contents">
          <div
            class={{
              'lum-card pointer-events-auto col-span-full row-start-4 w-full max-w-lg gap-1 justify-self-center p-2 drop-shadow-xl backdrop-blur-lg transition-all duration-400 md:col-span-1 md:col-start-2 md:row-start-1 md:w-auto xl:col-start-3 xl:justify-self-end [@media(max-height:38rem)_and_(max-width:47.99rem)]:hidden': true,
              '-mt-10 opacity-0': !closed.value,
            }}
          >
            <SocialButtons />
          </div>
          {/* Recreate the trigger so its handler sees the new disabled state. */}
          <SelectMenu
            key={ready ? 'ready' : 'loading'}
            align="right"
            aria-label={`Map view, ${CurrentViewMode.name}`}
            outerProps={{
              class:
                'pointer-events-auto z-20 col-start-2 row-start-1 justify-self-end md:col-start-3 xl:row-start-2',
            }}
            panelProps={{ class: 'w-[min(24rem,calc(100vw-1rem))]' }}
            disabled={!ready}
            class={{
              'flex gap-1 drop-shadow-xl backdrop-blur-lg transition-all duration-400': true,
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
                class="text-lum-text-secondary hidden text-sm sm:block"
              >
                {option.description}
              </span>
            ))}
          </SelectMenu>
        </div>
      </div>
    );
  }
);
