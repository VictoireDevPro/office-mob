import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Device from 'expo-device';
import { Button, Input, Select } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { getOrCreateDeviceIdentifier } from '@/services/api/auth';
import { apiClient } from '@/services/api/client';

export default function ConfigureScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const enterpriseId = useAuthStore((state) => state.enterpriseId);
  const enterpriseConfig = useAuthStore((state) => state.enterpriseConfig);
  const pendingAccessCode = useAuthStore((state) => state.pendingAccessCode);
  const setDeviceInfo = useAuthStore((state) => state.setDeviceInfo);
  const setDevice = useAuthStore((state) => state.setDevice);
  const setPendingAccessCode = useAuthStore((state) => state.setPendingAccessCode);
  const setDeviceNameStore = useAuthStore((state) => state.setDeviceName);
  const setDeviceLocationStore = useAuthStore((state) => state.setDeviceLocation);

  const [deviceName, setDeviceName] = useState('');
  const [deviceLocation, setDeviceLocation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get locations from enterprise config or use defaults
  const locations = enterpriseConfig?.locationsConfig ?? [
    { id: '1', name: 'Entrée principale' },
    { id: '2', name: 'Réception' },
    { id: '3', name: 'Parking' },
  ];

  // Get location name from id
  const getLocationName = (locationId: string): string => {
    const location = locations.find((loc) => loc.id === locationId);
    return location?.name || locationId;
  };

  const handleFinish = useCallback(async () => {
    if (!deviceLocation || !enterpriseId || !pendingAccessCode) {
      Alert.alert(t('common.error'), 'Missing required data');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Get or create persistent device identifier
      const identifier = await getOrCreateDeviceIdentifier();
      const finalDeviceName = deviceName || `Device-${identifier.slice(0, 8)}`;
      const locationName = getLocationName(deviceLocation);

      // Detect device type
      const isTablet = Device.deviceType === Device.DeviceType.TABLET;
      const deviceType = isTablet ? 'tablet' : 'phone';

      // Register device with backend
      const result = await apiClient.registerDevice({
        enterpriseId,
        deviceIdentifier: identifier,
        deviceName: finalDeviceName,
        deviceLocation: locationName,
        deviceType,
        accessCode: pendingAccessCode,
      });

      // Save device credentials
      setDevice(result.deviceId, identifier, result.authToken);

      // Save device info
      setDeviceInfo({
        id: result.deviceId,
        identifier,
        name: finalDeviceName,
        location: locationName,
        type: deviceType,
      });

      // Also save device name and location separately for easy access
      setDeviceNameStore(finalDeviceName);
      setDeviceLocationStore(locationName);

      // Clear the pending access code now that registration is complete
      setPendingAccessCode(null);

      router.push('/(onboarding)/permissions');
    } catch (err: any) {
      console.error('Device registration error:', err);
      const rawMessage = err?.message || err?.toString?.() || '';
      let userMessage: string;
      const deviceLimitMatch = rawMessage.match(/Device limit reached \((\d+)\)/i);
      if (deviceLimitMatch) {
        const limit = deviceLimitMatch[1];
        userMessage = t('errors.deviceLimitReached', { limit });
      } else if (rawMessage.includes('already registered')) {
        userMessage = t('onboarding.configure.deviceAlreadyRegistered');
      } else {
        userMessage = rawMessage || t('errors.networkError');
      }
      setError(userMessage);
      Alert.alert(t('common.error'), userMessage);
    } finally {
      setIsLoading(false);
    }
  }, [deviceName, deviceLocation, enterpriseId, pendingAccessCode, setDeviceInfo, setDevice, setPendingAccessCode, t]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing[4] }]}>
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>

      <Text style={styles.title}>{t('onboarding.configure.title')}</Text>
      <Text style={styles.subtitle}>{t('onboarding.configure.subtitle')}</Text>

      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={20} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.form}>
        <Input
          label={t('onboarding.configure.deviceName')}
          placeholder={t('onboarding.configure.deviceNamePlaceholder')}
          value={deviceName}
          onChangeText={setDeviceName}
          autoCorrect={false}
        />

        <Select
          label={t('onboarding.configure.deviceLocation')}
          placeholder={t('onboarding.configure.deviceLocationPlaceholder')}
          value={deviceLocation}
          options={locations.map((loc) => ({
            label: loc.name,
            value: loc.id,
          }))}
          onChange={setDeviceLocation}
          error={!deviceLocation ? '' : undefined}
        />
      </View>

      <View style={styles.footer}>
        <Button
          onPress={handleFinish}
          loading={isLoading}
          disabled={!deviceLocation}
          fullWidth
        >
          {t('onboarding.configure.finish')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing[6],
  },
  backButton: {
    marginBottom: spacing[4],
  },
  title: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing[2],
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing[8],
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    padding: spacing[4],
    backgroundColor: colors.error + '15',
    borderRadius: 8,
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.error + '40',
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    flex: 1,
  },
  form: {
    gap: spacing[6],
    flex: 1,
  },
  footer: {
    paddingBottom: spacing[6],
  },
});
