import { create } from 'zustand/index.js';
import { SyncResult } from '@/services/sync';

interface SyncState {
  // Sync status
  isSyncing: boolean;
  lastSyncAt: number | null;
  pendingCount: number;
  lastSyncResult: SyncResult | null;

  // Auto-sync settings
  autoSyncEnabled: boolean;

  // Actions
  setIsSyncing: (value: boolean) => void;
  setLastSyncAt: (timestamp: number) => void;
  setPendingCount: (count: number) => void;
  setLastSyncResult: (result: SyncResult | null) => void;
  setAutoSyncEnabled: (enabled: boolean) => void;
  incrementPendingCount: () => void;
  decrementPendingCount: (by?: number) => void;
  reset: () => void;
}

const initialState = {
  isSyncing: false,
  lastSyncAt: null,
  pendingCount: 0,
  lastSyncResult: null,
  autoSyncEnabled: true,
};

export const useSyncStore = create<SyncState>()((set) => ({
  ...initialState,

  setIsSyncing: (value) => set({ isSyncing: value }),

  setLastSyncAt: (timestamp) => set({ lastSyncAt: timestamp }),

  setPendingCount: (count) => set({ pendingCount: count }),

  setLastSyncResult: (result) => set({ lastSyncResult: result }),

  setAutoSyncEnabled: (enabled) => set({ autoSyncEnabled: enabled }),

  incrementPendingCount: () =>
    set((state) => ({ pendingCount: state.pendingCount + 1 })),

  decrementPendingCount: (by = 1) =>
    set((state) => ({
      pendingCount: Math.max(0, state.pendingCount - by),
    })),

  reset: () => set(initialState),
}));

// Selectors for optimized re-renders
export const selectIsSyncing = (state: SyncState) => state.isSyncing;
export const selectPendingCount = (state: SyncState) => state.pendingCount;
export const selectLastSyncAt = (state: SyncState) => state.lastSyncAt;
export const selectAutoSyncEnabled = (state: SyncState) => state.autoSyncEnabled;
