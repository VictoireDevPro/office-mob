import { create } from 'zustand/index.js';
import { persist, createJSONStorage } from 'zustand/middleware.js';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
  // Display preferences
  theme: 'light' | 'dark' | 'system';
  hapticEnabled: boolean;
  soundEnabled: boolean;

  // Data preferences
  keepHistoryDays: number; // How many days of history to keep locally
  autoDeleteSynced: boolean; // Auto-delete synced entries after X days

  // Actions
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setHapticEnabled: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setKeepHistoryDays: (days: number) => void;
  setAutoDeleteSynced: (enabled: boolean) => void;
  reset: () => void;
}

const initialState = {
  theme: 'system' as const,
  hapticEnabled: true,
  soundEnabled: true,
  keepHistoryDays: 30,
  autoDeleteSynced: false,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...initialState,

      setTheme: (theme) => set({ theme }),

      setHapticEnabled: (enabled) => set({ hapticEnabled: enabled }),

      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

      setKeepHistoryDays: (days) => set({ keepHistoryDays: days }),

      setAutoDeleteSynced: (enabled) => set({ autoDeleteSynced: enabled }),

      reset: () => set(initialState),
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Selectors
export const selectTheme = (state: SettingsState) => state.theme;
export const selectHapticEnabled = (state: SettingsState) => state.hapticEnabled;
