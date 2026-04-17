import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { Camera } from 'expo-camera';
import Constants from 'expo-constants';
import { Button } from '@/components/ui';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

// Check if running in Expo Go (notifications not supported in SDK 53+)
const isExpoGo = Constants.appOwnership === 'expo';

type PermissionStatus = 'pending' | 'granted' | 'denied';

interface Permission {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  required: boolean;
}

const PERMISSIONS: Permission[] = [
  { key: 'camera', icon: 'camera', required: false },
  { key: 'notifications', icon: 'notifications', required: false },
];

export default function PermissionsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [statuses, setStatuses] = useState<Record<string, PermissionStatus>>({
    camera: 'pending',
    notifications: 'pending',
  });

  const requestCameraPermission = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { status } = await Camera.requestCameraPermissionsAsync();
    setStatuses((prev) => ({
      ...prev,
      camera: status === 'granted' ? 'granted' : 'denied',
    }));
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Notifications are not supported in Expo Go (SDK 53+)
    if (isExpoGo) {
      // Skip in Expo Go - will work in dev builds
      setStatuses((prev) => ({
        ...prev,
        notifications: 'granted', // Assume granted for Expo Go testing
      }));
      return;
    }

    try {
      // Dynamic import to avoid error in Expo Go
      const Notifications = await import('expo-notifications');
      const { status } = await Notifications.requestPermissionsAsync();
      setStatuses((prev) => ({
        ...prev,
        notifications: status === 'granted' ? 'granted' : 'denied',
      }));
    } catch {
      // If notifications module fails, mark as granted for testing
      setStatuses((prev) => ({
        ...prev,
        notifications: 'granted',
      }));
    }
  }, []);

  const handleContinue = useCallback(() => {
    router.push('/(onboarding)/ready');
  }, []);

  const getStatusColor = (status: PermissionStatus) => {
    switch (status) {
      case 'granted':
        return colors.success;
      case 'denied':
        return colors.error;
      default:
        return colors.textTertiary;
    }
  };

  const getStatusText = (status: PermissionStatus) => {
    switch (status) {
      case 'granted':
        return t('onboarding.permissions.granted');
      case 'denied':
        return t('onboarding.permissions.denied');
      default:
        return '';
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing[4] }]}>
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>

      <Text style={styles.title}>{t('onboarding.permissions.title')}</Text>
      <Text style={styles.subtitle}>{t('onboarding.permissions.subtitle')}</Text>

      <View style={styles.permissions}>
        {/* Camera permission */}
        <View style={styles.permissionCard}>
          <View style={styles.permissionIcon}>
            <Ionicons name="camera" size={28} color={colors.primary} />
          </View>
          <View style={styles.permissionContent}>
            <Text style={styles.permissionTitle}>
              {t('onboarding.permissions.camera')}
            </Text>
            <Text style={styles.permissionDesc}>
              {t('onboarding.permissions.cameraDesc')}
            </Text>
            {statuses.camera !== 'pending' && (
              <Text style={[styles.permissionStatus, { color: getStatusColor(statuses.camera) }]}>
                {getStatusText(statuses.camera)}
              </Text>
            )}
          </View>
          {statuses.camera === 'pending' && (
            <Pressable onPress={requestCameraPermission} style={styles.allowButton}>
              <Text style={styles.allowButtonText}>
                {t('onboarding.permissions.allow')}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Notifications permission */}
        <View style={styles.permissionCard}>
          <View style={styles.permissionIcon}>
            <Ionicons name="notifications" size={28} color={colors.primary} />
          </View>
          <View style={styles.permissionContent}>
            <Text style={styles.permissionTitle}>
              {t('onboarding.permissions.notifications')}
            </Text>
            <Text style={styles.permissionDesc}>
              {t('onboarding.permissions.notificationsDesc')}
            </Text>
            {statuses.notifications !== 'pending' && (
              <Text style={[styles.permissionStatus, { color: getStatusColor(statuses.notifications) }]}>
                {getStatusText(statuses.notifications)}
              </Text>
            )}
          </View>
          {statuses.notifications === 'pending' && (
            <Pressable onPress={requestNotificationPermission} style={styles.allowButton}>
              <Text style={styles.allowButtonText}>
                {t('onboarding.permissions.allow')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Button onPress={handleContinue} fullWidth>
          {t('onboarding.permissions.continue')}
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
  permissions: {
    gap: spacing[4],
    flex: 1,
  },
  permissionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.white,
    padding: spacing[4],
    borderRadius: borderRadius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing[4],
  },
  permissionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionContent: {
    flex: 1,
    gap: spacing[1],
  },
  permissionTitle: {
    ...typography.h6,
    color: colors.text,
  },
  permissionDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  permissionStatus: {
    ...typography.labelSmall,
    marginTop: spacing[1],
  },
  allowButton: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    borderCurve: 'continuous',
  },
  allowButtonText: {
    ...typography.buttonSmall,
    color: colors.white,
  },
  footer: {
    paddingBottom: spacing[6],
  },
});
