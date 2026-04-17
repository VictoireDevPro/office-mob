import { useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useEnterprise } from './useEnterprise';
import { apiClient, EnterpriseConfigResponse } from '@/services/api';
import { setAuthToken, setDeviceId, setEnterpriseId } from '@/services/api/auth';
import { registerBackgroundSync } from '@/services/sync';

export interface OnboardingState {
  step: number;
  language: 'fr' | 'en' | null;
  accessCode: string | null;
  enterpriseConfig: EnterpriseConfigResponse | null;
  deviceName: string;
  deviceLocation: string;
  error: string | null;
  isLoading: boolean;
}

const initialState: OnboardingState = {
  step: 1,
  language: null,
  accessCode: null,
  enterpriseConfig: null,
  deviceName: '',
  deviceLocation: '',
  error: null,
  isLoading: false,
};

/**
 * Hook for managing the onboarding flow
 */
export function useOnboarding() {
  const [state, setState] = useState<OnboardingState>(initialState);
  const router = useRouter();
  const { saveEnterpriseConfig } = useEnterprise();
  const {
    setLanguage,
    setEnterpriseId: setStoreEnterpriseId,
    setDeviceId: setStoreDeviceId,
    setDeviceName: setStoreDeviceName,
    setDeviceLocation: setStoreDeviceLocation,
    completeOnboarding,
  } = useAuthStore();

  // Step 1: Set language
  const setLanguageChoice = useCallback(
    (lang: 'fr' | 'en') => {
      setState((s) => ({ ...s, language: lang }));
      setLanguage(lang);
      router.push('/(onboarding)/authenticate');
    },
    [setLanguage, router]
  );

  // Step 2: Validate access code
  const validateAccessCode = useCallback(
    async (code: string): Promise<boolean> => {
      setState((s) => ({ ...s, isLoading: true, error: null }));

      try {
        const result = await apiClient.validateAccessCode(code);

        if (!result.valid || !result.config) {
          setState((s) => ({
            ...s,
            isLoading: false,
            error: 'Code invalide',
          }));
          return false;
        }

        setState((s) => ({
          ...s,
          accessCode: code,
          enterpriseConfig: {
            id: result.enterprise!.id,
            name: result.enterprise!.name,
            logoUrl: result.enterprise!.logoUrl,
            primaryColor: result.enterprise!.primaryColor,
            ...result.config!,
          },
          isLoading: false,
        }));

        router.push('/(onboarding)/download');
        return true;
      } catch (error) {
        setState((s) => ({
          ...s,
          isLoading: false,
          error: 'Erreur de connexion',
        }));
        return false;
      }
    },
    [router]
  );

  // Step 3: Download and save config
  const downloadConfig = useCallback(async (): Promise<boolean> => {
    if (!state.enterpriseConfig) return false;

    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      // Save enterprise config to local database
      await saveEnterpriseConfig(state.enterpriseConfig);
      await setEnterpriseId(state.enterpriseConfig.id);
      setStoreEnterpriseId(state.enterpriseConfig.id);

      setState((s) => ({ ...s, isLoading: false }));
      router.push('/(onboarding)/configure');
      return true;
    } catch (error) {
      setState((s) => ({
        ...s,
        isLoading: false,
        error: 'Erreur de téléchargement',
      }));
      return false;
    }
  }, [state.enterpriseConfig, saveEnterpriseConfig, setStoreEnterpriseId, router]);

  // Step 4: Configure device
  const configureDevice = useCallback(
    async (name: string, location: string): Promise<boolean> => {
      if (!state.enterpriseConfig) return false;

      setState((s) => ({
        ...s,
        deviceName: name,
        deviceLocation: location,
        isLoading: true,
        error: null,
      }));

      try {
        // Register device with server
        const result = await apiClient.registerDevice({
          enterpriseId: state.enterpriseConfig.id,
          deviceName: name,
          deviceLocation: location,
          deviceIdentifier: `${Platform.OS}-${Device.modelName ?? 'unknown'}`,
          deviceType: 'phone',
          accessCode: state.accessCode!,
        });

        // Store credentials
        await Promise.all([
          setAuthToken(result.authToken),
          setDeviceId(result.deviceId),
        ]);

        setStoreDeviceId(result.deviceId);
        setStoreDeviceName(name);
        setStoreDeviceLocation(location);

        setState((s) => ({ ...s, isLoading: false }));
        router.push('/(onboarding)/permissions');
        return true;
      } catch (error) {
        setState((s) => ({
          ...s,
          isLoading: false,
          error: "Erreur d'enregistrement",
        }));
        return false;
      }
    },
    [
      state.enterpriseConfig,
      setStoreDeviceId,
      setStoreDeviceName,
      setStoreDeviceLocation,
      router,
    ]
  );

  // Step 5: Request permissions (handled in screen)

  // Step 6: Complete onboarding
  const finishOnboarding = useCallback(async () => {
    // Register background sync
    await registerBackgroundSync();

    // Mark onboarding complete
    completeOnboarding();

    // Navigate to main app
    router.replace('/(main)');
  }, [completeOnboarding, router]);

  // Reset onboarding state
  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  return {
    state,
    setLanguageChoice,
    validateAccessCode,
    downloadConfig,
    configureDevice,
    finishOnboarding,
    reset,
  };
}
