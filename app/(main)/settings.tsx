import { useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Card, CardContent, Badge } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useVisitorStore } from '@/stores/visitorStore';
import { changeLanguage, getCurrentLanguage } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
}

function SettingRow({ icon, title, value, onPress, destructive }: SettingRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && onPress && styles.rowPressed,
      ]}
    >
      <View
        style={[
          styles.rowIcon,
          destructive && styles.rowIconDestructive,
        ]}
      >
        <Ionicons
          name={icon}
          size={20}
          color={destructive ? colors.error : colors.primary}
        />
      </View>
      <Text
        style={[styles.rowTitle, destructive && styles.rowTitleDestructive]}
      >
        {title}
      </Text>
      {value && <Text style={styles.rowValue}>{value}</Text>}
      {onPress && (
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      )}
    </Pressable>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export default function SettingsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { enterpriseConfig, deviceInfo, deviceName, deviceLocation, reset } = useAuthStore();
  const visitors = useVisitorStore((state) => state.visitors);
  const clearAllVisitors = useVisitorStore((state) => state.clearAll);

  // Calculate pending (unsynced) count
  const pendingCount = useMemo(() =>
    visitors.filter(v => !v.synced && !v.deleted).length,
    [visitors]
  );

  const currentLanguage = getCurrentLanguage();

  const handleLanguageChange = useCallback(() => {
    const newLang = currentLanguage === 'fr' ? 'en' : 'fr';
    changeLanguage(newLang);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [currentLanguage]);

  const handleReconfigure = useCallback(() => {
    // Check for unsynced entries first
    if (pendingCount > 0) {
      Alert.alert(
        t('settings.danger.unsyncedWarning'),
        t('settings.danger.unsyncedMessage', { count: pendingCount }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('settings.danger.continueAnyway'),
            style: 'destructive',
            onPress: () => {
              // Clear all visitor data and reset
              clearAllVisitors();
              reset();
              router.replace('/(onboarding)/language');
            },
          },
        ]
      );
      return;
    }

    // No unsynced entries, proceed with normal confirmation
    Alert.alert(
      t('settings.danger.reconfigureConfirm'),
      t('settings.danger.reconfigureWarning'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.confirm'),
          style: 'destructive',
          onPress: () => {
            // Clear all visitor data and reset
            clearAllVisitors();
            reset();
            router.replace('/(onboarding)/language');
          },
        },
      ]
    );
  }, [t, reset, pendingCount, clearAllVisitors]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing[4] },
      ]}
    >
      {/* Enterprise section */}
      <SectionTitle>{t('settings.sections.enterprise')}</SectionTitle>
      <Card>
        <CardContent style={styles.cardContent}>
          <SettingRow
            icon="business"
            title={t('settings.enterprise.name')}
            value={enterpriseConfig?.name ?? t('settings.enterprise.notConfigured')}
          />
        </CardContent>
      </Card>

      {/* Device section */}
      <SectionTitle>{t('settings.sections.device')}</SectionTitle>
      <Card>
        <CardContent style={styles.cardContent}>
          <SettingRow
            icon="phone-portrait"
            title={t('settings.device.name')}
            value={deviceName ?? deviceInfo?.name ?? t('settings.device.notConfigured')}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="location"
            title={t('settings.device.location')}
            value={deviceLocation ?? deviceInfo?.location ?? t('settings.device.notConfigured')}
          />
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <Ionicons name="wifi" size={20} color={colors.primary} />
            </View>
            <Text style={styles.rowTitle}>{t('settings.device.status')}</Text>
            <Badge variant="success">{t('common.online')}</Badge>
          </View>
        </CardContent>
      </Card>

      {/* Preferences section */}
      <SectionTitle>{t('settings.sections.preferences')}</SectionTitle>
      <Card>
        <CardContent style={styles.cardContent}>
          <SettingRow
            icon="language"
            title={t('settings.preferences.language')}
            value={currentLanguage === 'fr' ? 'Français' : 'English'}
            onPress={handleLanguageChange}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="moon"
            title={t('settings.preferences.theme')}
            value={t('settings.preferences.themeSystem')}
            onPress={() => {}}
          />
        </CardContent>
      </Card>

      {/* About section */}
      <SectionTitle>{t('settings.sections.about')}</SectionTitle>
      <Card>
        <CardContent style={styles.cardContent}>
          <SettingRow
            icon="information-circle"
            title={t('settings.about.version')}
            value={Constants.expoConfig?.version ?? '1.0.0'}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="document-text"
            title={t('settings.about.terms')}
            onPress={() => {}}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="shield-checkmark"
            title={t('settings.about.privacy')}
            onPress={() => {}}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="help-circle"
            title={t('settings.about.help')}
            onPress={() => {}}
          />
        </CardContent>
      </Card>

      {/* Danger zone */}
      <SectionTitle>{t('settings.sections.danger')}</SectionTitle>
      <Card>
        <CardContent style={styles.cardContent}>
          <SettingRow
            icon="refresh"
            title={t('settings.danger.reconfigure')}
            onPress={handleReconfigure}
            destructive
          />
        </CardContent>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
  },
  content: {
    padding: spacing[4],
    gap: spacing[2],
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    paddingHorizontal: spacing[1],
    marginTop: spacing[2],
  },
  cardContent: {
    padding: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    gap: spacing[3],
  },
  rowPressed: {
    backgroundColor: colors.gray50,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDestructive: {
    backgroundColor: colors.error + '15',
  },
  rowTitle: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  rowTitleDestructive: {
    color: colors.error,
  },
  rowValue: {
    ...typography.body,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing[4] + 36 + spacing[3],
  },
});
