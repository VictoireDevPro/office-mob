import { useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { Button, Card, CardContent } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const FEATURES = [
  { key: 'offline', icon: 'cloud-offline' as const },
  { key: 'sync', icon: 'sync' as const },
  { key: 'history', icon: 'time' as const },
];

export default function ReadyScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { enterpriseConfig, deviceInfo, completeOnboarding } = useAuthStore();

  // Animations using React Native Animated
  const checkScale = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.spring(checkScale, {
      toValue: 1,
      damping: 10,
      stiffness: 100,
      useNativeDriver: true,
    }).start();
    Animated.timing(contentOpacity, {
      toValue: 1,
      duration: 400,
      delay: 300,
      useNativeDriver: true,
    }).start();
  }, [checkScale, contentOpacity]);

  const handleStart = useCallback(() => {
    completeOnboarding();
    router.replace('/(main)');
  }, [completeOnboarding]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing[8] }]}>
      {/* Success animation */}
      <Animated.View style={[styles.checkContainer, { transform: [{ scale: checkScale }] }]}>
        <View style={styles.checkCircle}>
          <Ionicons name="checkmark" size={64} color={colors.white} />
        </View>
      </Animated.View>

      <Animated.View style={[styles.content, { opacity: contentOpacity }]}>
        <Text style={styles.title}>{t('onboarding.ready.title')}</Text>
        <Text style={styles.subtitle}>{t('onboarding.ready.subtitle')}</Text>

        {/* Summary card */}
        <Card style={styles.summaryCard}>
          <CardContent style={styles.summaryContent}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('onboarding.ready.enterpriseName')}
              </Text>
              <Text style={styles.summaryValue}>
                {enterpriseConfig?.name ?? t('settings.enterprise.notConfigured')}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('onboarding.ready.deviceName')}
              </Text>
              <Text style={styles.summaryValue}>
                {deviceInfo?.name ?? t('settings.device.notConfigured')}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('onboarding.ready.deviceLocation')}
              </Text>
              <Text style={styles.summaryValue}>
                {deviceInfo?.location ?? t('settings.device.notConfigured')}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('onboarding.ready.status')}
              </Text>
              <View style={styles.statusBadge}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>{t('common.online')}</Text>
              </View>
            </View>
          </CardContent>
        </Card>

        {/* Features */}
        <View style={styles.features}>
          {FEATURES.map((feature) => (
            <View key={feature.key} style={styles.feature}>
              <View style={styles.featureIcon}>
                <Ionicons name={feature.icon} size={20} color={colors.primary} />
              </View>
              <Text style={styles.featureText}>
                {t(`onboarding.ready.features.${feature.key}`)}
              </Text>
            </View>
          ))}
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Button onPress={handleStart} fullWidth size="lg">
          {t('onboarding.ready.start')}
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
  checkContainer: {
    alignItems: 'center',
    marginBottom: spacing[8],
  },
  checkCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing[8],
  },
  summaryCard: {
    marginBottom: spacing[6],
  },
  summaryContent: {
    gap: spacing[3],
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  summaryValue: {
    ...typography.body,
    color: colors.text,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  statusText: {
    ...typography.bodySmall,
    color: colors.success,
    fontWeight: '500',
  },
  features: {
    gap: spacing[3],
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    ...typography.body,
    color: colors.text,
  },
  footer: {
    paddingBottom: spacing[6],
  },
});
