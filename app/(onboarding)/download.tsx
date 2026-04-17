import { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/stores/authStore';

const STEPS = [
  { key: 'connecting', icon: 'server-outline' as const },
  { key: 'downloadingConfig', icon: 'download-outline' as const },
  { key: 'downloadingFields', icon: 'list-outline' as const },
  { key: 'downloadingMetadata', icon: 'information-circle-outline' as const },
  { key: 'initializingDb', icon: 'folder-outline' as const },
];

export default function DownloadScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [currentStep, setCurrentStep] = useState(0);
  const [progressValue, setProgressValue] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const hasStarted = useRef(false);

  const pendingAccessCode = useAuthStore((state) => state.pendingAccessCode);
  const setEnterprise = useAuthStore((state) => state.setEnterprise);

  const updateProgress = useCallback((step: number) => {
    setCurrentStep(step);
    const newProgress = ((step + 1) / STEPS.length) * 100;
    setProgressValue(Math.round(newProgress));

    Animated.timing(progressAnim, {
      toValue: newProgress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [progressAnim]);

  const downloadConfig = useCallback(async () => {
    if (!pendingAccessCode) {
      setError(t('onboarding.authenticate.invalidCode'));
      return;
    }

    try {
      // Step 0: Connecting
      updateProgress(0);
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Step 1: Downloading config - validate access code and get enterprise info
      updateProgress(1);
      const validationResult = await apiClient.validateAccessCode(pendingAccessCode);

      if (!validationResult.valid || !validationResult.enterprise) {
        throw new Error(validationResult.error || 'Invalid access code');
      }

      // Step 2: Downloading fields
      updateProgress(2);
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Step 3: Downloading metadata
      updateProgress(3);
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Step 4: Initializing database
      updateProgress(4);

      // Store enterprise config
      const enterprise = validationResult.enterprise;
      const config = validationResult.config;

      // Normalize purposes to ensure nameFr/nameEn for mobile (server may send labelFr/labelEn)
      const purposesConfig = (config?.purposes || []).map((p: { id: string; nameFr?: string; nameEn?: string; labelFr?: string; labelEn?: string; name?: string }) => ({
        id: p.id,
        name: p.name ?? p.labelFr ?? p.nameFr ?? p.labelEn ?? p.nameEn ?? '',
        nameFr: p.nameFr ?? p.labelFr ?? p.name ?? '',
        nameEn: p.nameEn ?? p.labelEn ?? p.name ?? '',
      }));

      setEnterprise(enterprise.id, {
        id: enterprise.id,
        name: enterprise.name,
        logoUrl: enterprise.logoUrl,
        primaryColor: enterprise.primaryColor,
        customFieldsConfig: config?.customFields || [],
        locationsConfig: config?.locations || [],
        purposesConfig,
        enabledFieldsConfig: config?.enabledFieldsConfig ?? {
          phone: true,
          purpose: true,
          floor: true,
          personVisited: true,
          company: true,
        },
        timeZone: config?.timeZone || 'Africa/Kinshasa',
        dateFormat: config?.dateFormat || 'DD/MM/YYYY',
        languagePreference: config?.languagePreference || 'fr',
      });

      // Keep the access code - it will be needed for device registration
      // It will be cleared after successful device registration

      // Small delay before navigation
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Navigate to configure screen
      router.push('/(onboarding)/configure');
    } catch (err: any) {
      console.error('Download error:', err);
      setError(err.message || t('onboarding.download.error'));
    }
  }, [pendingAccessCode, updateProgress, setEnterprise, t]);

  useEffect(() => {
    if (!hasStarted.current) {
      hasStarted.current = true;
      downloadConfig();
    }
  }, [downloadConfig]);

  const handleRetry = useCallback(() => {
    setError(null);
    setCurrentStep(0);
    setProgressValue(0);
    progressAnim.setValue(0);
    hasStarted.current = false;
    downloadConfig();
  }, [downloadConfig, progressAnim]);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  // Show error state
  if (error) {
    return (
      <View style={[styles.container, styles.errorContainer, { paddingTop: insets.top + spacing[8] }]}>
        <Ionicons name="alert-circle" size={64} color={colors.error} />
        <Text style={styles.errorTitle}>{t('onboarding.download.error')}</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <View style={styles.errorButtons}>
          <Pressable onPress={handleGoBack} style={styles.errorButton}>
            <Text style={styles.errorButtonText}>{t('common.back')}</Text>
          </Pressable>
          <Pressable onPress={handleRetry} style={[styles.errorButton, styles.errorButtonPrimary]}>
            <Text style={[styles.errorButtonText, styles.errorButtonTextPrimary]}>{t('common.retry')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing[8] }]}>
      <Text style={styles.title}>{t('onboarding.download.title')}</Text>
      <Text style={styles.subtitle}>{t('onboarding.download.subtitle')}</Text>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
        <Text style={styles.progressText}>{progressValue}%</Text>
      </View>

      {/* Steps checklist */}
      <View style={styles.steps}>
        {STEPS.map((step, index) => {
          const isComplete = index < currentStep;
          const isCurrent = index === currentStep;

          return (
            <View key={step.key} style={styles.step}>
              <View
                style={[
                  styles.stepIcon,
                  isComplete && styles.stepIconComplete,
                  isCurrent && styles.stepIconCurrent,
                ]}
              >
                {isComplete ? (
                  <Ionicons name="checkmark" size={16} color={colors.white} />
                ) : (
                  <Ionicons
                    name={step.icon}
                    size={16}
                    color={isCurrent ? colors.primary : colors.textTertiary}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.stepText,
                  isComplete && styles.stepTextComplete,
                  isCurrent && styles.stepTextCurrent,
                ]}
              >
                {t(`onboarding.download.${step.key}`)}
              </Text>
            </View>
          );
        })}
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
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
  },
  errorTitle: {
    ...typography.h3,
    color: colors.text,
    textAlign: 'center',
  },
  errorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing[4],
  },
  errorButtons: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[4],
  },
  errorButton: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[6],
    borderRadius: borderRadius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.gray100,
  },
  errorButtonPrimary: {
    backgroundColor: colors.primary,
  },
  errorButtonText: {
    ...typography.label,
    color: colors.text,
  },
  errorButtonTextPrimary: {
    color: colors.white,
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
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[8],
  },
  progressTrack: {
    flex: 1,
    height: 8,
    backgroundColor: colors.gray200,
    borderRadius: 4,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
    borderCurve: 'continuous',
  },
  progressText: {
    ...typography.label,
    color: colors.textSecondary,
    width: 40,
    textAlign: 'right',
  },
  steps: {
    gap: spacing[4],
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  stepIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconComplete: {
    backgroundColor: colors.success,
  },
  stepIconCurrent: {
    backgroundColor: colors.primary + '20',
  },
  stepText: {
    ...typography.body,
    color: colors.textTertiary,
  },
  stepTextComplete: {
    color: colors.textSecondary,
  },
  stepTextCurrent: {
    color: colors.text,
    fontWeight: '500',
  },
});
