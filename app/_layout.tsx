// Polyfill for crypto.getRandomValues (needed by uuid package)
// This MUST be the first import in the app
import 'react-native-get-random-values';

import { useEffect, useRef } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from 'react-native-toast-message';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { useAuthStore } from '@/stores/authStore';
import '@/i18n';

// Keep splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // IMPORTANT: Check hydration FIRST before reading any persisted values
  const hasHydrated = useAuthStore((state) => state._hasHydrated);
  const isOnboarded = useAuthStore((state) => state.isOnboarded);
  const enterpriseId = useAuthStore((state) => state.enterpriseId);
  const enterpriseConfig = useAuthStore((state) => state.enterpriseConfig);
  const deviceId = useAuthStore((state) => state.deviceId);
  const reset = useAuthStore((state) => state.reset);
  const hasResetRef = useRef(false);

  // Check if configuration is valid (has all required data)
  const isConfigValid = Boolean(
    enterpriseId &&
    enterpriseConfig?.name &&
    deviceId
  );

  useEffect(() => {
    // Only proceed once hydration is complete
    if (hasHydrated) {
      // If marked as onboarded but config is invalid, reset to onboarding
      if (isOnboarded && !isConfigValid && !hasResetRef.current) {
        console.log('Invalid config detected, resetting to onboarding');
        hasResetRef.current = true;
        reset();
        // Navigate to start of onboarding after reset
        router.replace('/(onboarding)/language');
      }
      SplashScreen.hideAsync();
    }
  }, [hasHydrated, isOnboarded, isConfigValid, reset]);

  // Show nothing while waiting for hydration (splash screen is still visible)
  if (!hasHydrated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  // Show onboarding if not properly configured
  const shouldShowOnboarding = !isOnboarded || !isConfigValid;

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        {shouldShowOnboarding ? (
          <Stack.Screen name="(onboarding)" />
        ) : (
          <Stack.Screen name="(main)" />
        )}
      </Stack>
      <Toast />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});
