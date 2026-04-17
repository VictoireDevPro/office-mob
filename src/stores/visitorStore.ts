import { create } from 'zustand/index.js';
import { persist, createJSONStorage } from 'zustand/middleware.js';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocalVisitor {
  id: string;
  localId: string;
  enterpriseId: string;
  visitorName: string;
  phone: string;
  purpose: string;
  floor?: number;
  personVisited?: string;
  company?: string;
  entryTime: string;
  entryDate: string;
  deviceName: string;
  deviceLocation: string;
  customData: Record<string, unknown>;
  synced: boolean;
  serverId?: string;
  syncedAt?: number;
  deleted: boolean;
  createdAt: number;
}

interface VisitorState {
  visitors: LocalVisitor[];

  // Actions
  addVisitor: (visitor: Omit<LocalVisitor, 'id' | 'createdAt'>) => string;
  updateVisitor: (id: string, updates: Partial<LocalVisitor>) => void;
  deleteVisitor: (id: string) => void;
  markSynced: (localId: string, serverId: string) => void;
  markMultipleSynced: (results: Array<{ localId: string; serverId: string }>) => void;
  getPendingVisitors: () => LocalVisitor[];
  getPendingCount: () => number;
  getVisitorsByDate: (date: string) => LocalVisitor[];
  clearSyncedVisitors: (olderThanDays?: number) => void;
  clearAll: () => void;
}

export const useVisitorStore = create<VisitorState>()(
  persist(
    (set, get) => ({
      visitors: [],

      addVisitor: (visitorData) => {
        const id = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const visitor: LocalVisitor = {
          ...visitorData,
          id,
          createdAt: Date.now(),
        };
        set((state) => ({
          visitors: [visitor, ...state.visitors],
        }));
        return id;
      },

      updateVisitor: (id, updates) => {
        set((state) => ({
          visitors: state.visitors.map((v) =>
            v.id === id ? { ...v, ...updates } : v
          ),
        }));
      },

      deleteVisitor: (id) => {
        set((state) => ({
          visitors: state.visitors.map((v) =>
            v.id === id ? { ...v, deleted: true } : v
          ),
        }));
      },

      markSynced: (localId, serverId) => {
        set((state) => ({
          visitors: state.visitors.map((v) =>
            v.localId === localId
              ? { ...v, synced: true, serverId, syncedAt: Date.now() }
              : v
          ),
        }));
      },

      markMultipleSynced: (results) => {
        set((state) => ({
          visitors: state.visitors.map((v) => {
            const result = results.find((r) => r.localId === v.localId);
            if (result) {
              return { ...v, synced: true, serverId: result.serverId, syncedAt: Date.now() };
            }
            return v;
          }),
        }));
      },

      getPendingVisitors: () => {
        return get().visitors.filter((v) => !v.synced && !v.deleted);
      },

      getPendingCount: () => {
        return get().visitors.filter((v) => !v.synced && !v.deleted).length;
      },

      getVisitorsByDate: (date) => {
        return get().visitors.filter((v) => v.entryDate === date && !v.deleted);
      },

      clearSyncedVisitors: (olderThanDays = 7) => {
        const cutoff = Date.now() - olderThanDays * 24 * 60 * 60 * 1000;
        set((state) => ({
          visitors: state.visitors.filter(
            (v) => !v.synced || (v.syncedAt && v.syncedAt > cutoff)
          ),
        }));
      },

      clearAll: () => {
        set({ visitors: [] });
      },
    }),
    {
      name: 'visitor-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Helper functions for sync engine compatibility
export const visitorStoreHelpers = {
  async getPendingVisitors(): Promise<LocalVisitor[]> {
    return useVisitorStore.getState().getPendingVisitors();
  },

  async getPendingCount(): Promise<number> {
    return useVisitorStore.getState().getPendingCount();
  },

  async markSynced(results: Array<{ localId: string; serverId: string }>): Promise<void> {
    useVisitorStore.getState().markMultipleSynced(results);
  },

  toQueuedVisitor(visitor: LocalVisitor) {
    return {
      id: visitor.id,
      localId: visitor.localId,
      visitorName: visitor.visitorName,
      phone: visitor.phone,
      purpose: visitor.purpose,
      floor: visitor.floor,
      personVisited: visitor.personVisited,
      company: visitor.company,
      entryTime: visitor.entryTime,
      entryDate: visitor.entryDate,
      deviceName: visitor.deviceName,
      deviceLocation: visitor.deviceLocation,
      customData: visitor.customData,
      createdAt: visitor.createdAt,
    };
  },
};
