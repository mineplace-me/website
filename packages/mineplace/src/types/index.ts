import type { NoSerialize } from '@qwik.dev/core';
import type { mapCapabilities } from '../map-bridge';
import type { BlueMapBridgeApi } from './bluemap';

export type LeaderboardResponse = {
  data: LeaderboardData;
  success: boolean;
  timestamp: string;
};

export type LeaderboardData = {
  leaderboard: LeaderboardEntry[];
  totalPlayers: number;
};

export type LeaderboardEntry = {
  rank: number;
  uuid: string;
  username: string;
  totalActions: number;
  availableActions: number;
  maxActions: number;
  online: boolean;
  lastLogin: string;
};

export type MapStore = {
  loadState: 'loading' | 'ready' | 'refreshing' | 'error';
  capabilities?: ReturnType<typeof mapCapabilities>;
  refresh?: NoSerialize<() => Promise<void>>;
  zoom: number;
  position: { x: number; y: number; z: number };
  viewMode: 'flat' | 'perspective' | 'free';
  players: {
    uuid: string;
    name: string;
    position: { x: number; y: number; z: number };
    rotation: { pitch: number; yaw: number; roll: number };
  }[];
  settings: Partial<ReturnType<BlueMapBridgeApi['getSettings']>>;
  sidebar: 'player' | 'settings' | 'leaderboard' | null;
};
