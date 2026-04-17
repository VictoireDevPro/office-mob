import {
  clearAllAuthData,
  setAuthToken,
  setDeviceId as setDeviceIdToStore,
  setEnterpriseId as setEnterpriseIdToStore,
} from "@/services/api/auth";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand/index.js";
import { createJSONStorage, persist } from "zustand/middleware.js";

// Enterprise configuration received from server
export interface EnterpriseConfig {
  id: string;
  name: string;
  logoUrl?: string;
  primaryColor?: string;
  customFieldsConfig: CustomField[];
  locationsConfig: Location[];
  purposesConfig: Purpose[];
  enabledFieldsConfig?: {
    phone: boolean;
    purpose: boolean;
    floor?: boolean;
    personVisited?: boolean;
    company?: boolean;
  };
  timeZone: string;
  dateFormat: string;
  languagePreference: string;
}

export interface CustomField {
  id: string;
  name: string;
  labelFr: string;
  labelEn: string;
  type: "text" | "number" | "select" | "date" | "phone" | "email";
  required: boolean;
  options?: string[];
  placeholder?: string;
  order: number;
}

export interface Location {
  id: string;
  name: string;
  nameFr?: string;
  nameEn?: string;
}

export interface Purpose {
  id: string;
  name?: string;
  nameFr?: string;
  nameEn?: string;
  labelFr?: string;
  labelEn?: string;
}

// Device info stored locally
export interface DeviceInfo {
  id: string;
  identifier: string;
  name: string;
  location: string;
  type: "phone" | "tablet";
}

interface AuthState {
  // Hydration state - MUST be checked before using persisted values
  _hasHydrated: boolean;

  // Onboarding state
  isOnboarded: boolean;
  onboardingStep: number;

  // Language preference
  language: "fr" | "en" | null;

  // Temporary access code (used during onboarding)
  pendingAccessCode: string | null;

  // Device authentication
  deviceId: string | null;
  deviceIdentifier: string | null;
  authToken: string | null;
  deviceInfo: DeviceInfo | null;
  deviceName: string | null;
  deviceLocation: string | null;

  // Enterprise
  enterpriseId: string | null;
  enterpriseConfig: EnterpriseConfig | null;

  // Actions
  setHasHydrated: (state: boolean) => void;
  setOnboardingStep: (step: number) => void;
  setLanguage: (language: "fr" | "en") => void;
  setPendingAccessCode: (code: string | null) => void;
  setDevice: (
    deviceId: string,
    deviceIdentifier: string,
    authToken: string,
  ) => void;
  setDeviceId: (deviceId: string) => void;
  setDeviceInfo: (info: DeviceInfo) => void;
  setDeviceName: (name: string) => void;
  setDeviceLocation: (location: string) => void;
  setEnterprise: (enterpriseId: string, config: EnterpriseConfig) => void;
  setEnterpriseId: (enterpriseId: string) => void;
  completeOnboarding: () => void;
  updateDeviceInfo: (updates: Partial<DeviceInfo>) => void;
  reset: () => void;
}

// Secure storage adapter for Zustand
const secureStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(name);
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(name, value);
    } catch {
      console.error("Failed to save to secure storage");
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(name);
    } catch {
      console.error("Failed to remove from secure storage");
    }
  },
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      // Hydration state - starts false, set true after storage loads
      _hasHydrated: false,

      // Initial state
      isOnboarded: false,
      onboardingStep: 0,
      language: null,
      pendingAccessCode: null,
      deviceId: null,
      deviceIdentifier: null,
      authToken: null,
      deviceInfo: null,
      deviceName: null,
      deviceLocation: null,
      enterpriseId: null,
      enterpriseConfig: null,

      // Actions
      setHasHydrated: (state) => set({ _hasHydrated: state }),
      setOnboardingStep: (step) => set({ onboardingStep: step }),

      setLanguage: (language) => set({ language }),

      setPendingAccessCode: (code) => set({ pendingAccessCode: code }),

      setDevice: (deviceId, deviceIdentifier, authToken) => {
        // Also write to direct SecureStore keys for sync engine
        setDeviceIdToStore(deviceId).catch(console.error);
        setAuthToken(authToken).catch(console.error);
        set({ deviceId, deviceIdentifier, authToken });
      },

      setDeviceId: (deviceId) => {
        setDeviceIdToStore(deviceId).catch(console.error);
        set({ deviceId });
      },

      setDeviceInfo: (info) => set({ deviceInfo: info }),

      setDeviceName: (name) => set({ deviceName: name }),

      setDeviceLocation: (location) => set({ deviceLocation: location }),

      setEnterprise: (enterpriseId, config) => {
        // Also write to direct SecureStore key for sync engine
        setEnterpriseIdToStore(enterpriseId).catch(console.error);
        set({ enterpriseId, enterpriseConfig: config });
      },

      setEnterpriseId: (enterpriseId) => {
        setEnterpriseIdToStore(enterpriseId).catch(console.error);
        set({ enterpriseId });
      },

      completeOnboarding: () => set({ isOnboarded: true }),

      updateDeviceInfo: (updates) =>
        set((state) => ({
          deviceInfo: state.deviceInfo
            ? { ...state.deviceInfo, ...updates }
            : null,
        })),

      reset: () => {
        // Clear direct SecureStore keys
        clearAllAuthData().catch(console.error);
        set({
          isOnboarded: false,
          onboardingStep: 0,
          language: null,
          pendingAccessCode: null,
          deviceId: null,
          deviceIdentifier: null,
          authToken: null,
          deviceInfo: null,
          deviceName: null,
          deviceLocation: null,
          enterpriseId: null,
          enterpriseConfig: null,
        });
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => secureStorage),
      // Only persist these fields (NOT _hasHydrated)
      partialize: (state) => ({
        isOnboarded: state.isOnboarded,
        language: state.language,
        deviceId: state.deviceId,
        deviceIdentifier: state.deviceIdentifier,
        authToken: state.authToken,
        deviceInfo: state.deviceInfo,
        deviceName: state.deviceName,
        deviceLocation: state.deviceLocation,
        enterpriseId: state.enterpriseId,
        enterpriseConfig: state.enterpriseConfig,
      }),
      // Called when hydration is complete
      onRehydrateStorage: () => (state) => {
        // Set hydration flag to true after storage loads
        state?.setHasHydrated(true);
      },
    },
  ),
);
