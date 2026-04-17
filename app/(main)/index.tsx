import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { v4 as uuidv4 } from 'uuid';
import { Button, Input, ComboBox, Badge } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useSyncStore } from '@/stores/syncStore';
import { useVisitorStore } from '@/stores/visitorStore';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function HomeScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { enterpriseConfig, deviceInfo, enterpriseId, deviceName, deviceLocation } = useAuthStore();
  const { setPendingCount } = useSyncStore();
  const addVisitor = useVisitorStore((state) => state.addVisitor);
  const visitors = useVisitorStore((state) => state.visitors);

  // Calculate pending count with useMemo
  const pendingCount = useMemo(() =>
    visitors.filter(v => !v.synced && !v.deleted).length,
    [visitors]
  );

  // Form state
  const [visitorName, setVisitorName] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [floor, setFloor] = useState('');
  const [personVisited, setPersonVisited] = useState('');
  const [company, setCompany] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update sync store pending count
  useEffect(() => {
    setPendingCount(pendingCount);
  }, [pendingCount, setPendingCount]);

  // Get purposes from config, normalize format (server may send labelFr/labelEn)
  const purposes = useMemo(() => {
    const raw = enterpriseConfig?.purposesConfig ?? [
      { id: 'meeting', labelFr: 'Réunion', labelEn: 'Meeting' },
      { id: 'delivery', labelFr: 'Livraison', labelEn: 'Delivery' },
      { id: 'maintenance', labelFr: 'Maintenance', labelEn: 'Maintenance' },
      { id: 'visit', labelFr: 'Visite personnelle', labelEn: 'Personal Visit' },
      { id: 'interview', labelFr: 'Entretien', labelEn: 'Interview' },
      { id: 'other', labelFr: 'Autre', labelEn: 'Other' },
    ];
    return raw.map((p: { id: string; nameFr?: string; nameEn?: string; labelFr?: string; labelEn?: string; name?: string }) => ({
      id: p.id,
      nameFr: p.nameFr ?? p.labelFr ?? p.name ?? '',
      nameEn: p.nameEn ?? p.labelEn ?? p.name ?? '',
    }));
  }, [enterpriseConfig?.purposesConfig]);

  const enabledFields = enterpriseConfig?.enabledFieldsConfig ?? {
    phone: true,
    purpose: true,
    floor: true,
    personVisited: true,
    company: true,
  };

  const handleSubmit = useCallback(async () => {
    if (!visitorName) return;
    if (enabledFields.phone && !phone) return;
    if (enabledFields.purpose && !purpose) return;
    if (!enterpriseId) {
      console.error('No enterprise ID configured');
      return;
    }

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const now = new Date();
      const localId = uuidv4();
      const entryTime = now.toISOString(); // Full ISO datetime for server
      const entryDate = now.toISOString().split('T')[0];

      // Save to visitor store (AsyncStorage-backed)
      addVisitor({
        localId,
        enterpriseId,
        visitorName,
        phone: enabledFields.phone ? phone : '',
        purpose: enabledFields.purpose ? purpose : '',
        floor: enabledFields.floor !== false && floor ? parseInt(floor, 10) : undefined,
        personVisited: enabledFields.personVisited !== false ? personVisited || undefined : undefined,
        company: enabledFields.company !== false ? company || undefined : undefined,
        entryTime,
        entryDate,
        deviceName: deviceName ?? deviceInfo?.name ?? 'Unknown',
        deviceLocation: deviceLocation ?? deviceInfo?.location ?? 'Unknown',
        customData: {},
        synced: false,
        deleted: false,
      });

      // Success feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Reset form
      setVisitorName('');
      setPhone('');
      setPurpose('');
      setFloor('');
      setPersonVisited('');
      setCompany('');
    } catch (error) {
      console.error('Failed to save visitor:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  }, [visitorName, phone, purpose, floor, personVisited, company, enterpriseId, deviceInfo, deviceName, deviceLocation, addVisitor, enabledFields]);

  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('home.greeting.morning');
    if (hour < 18) return t('home.greeting.afternoon');
    return t('home.greeting.evening');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing[4] },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.location}>
              <Ionicons name="location" size={14} color={colors.textSecondary} />
              {' '}{deviceLocation ?? deviceInfo?.location ?? 'Réception'}
            </Text>
          </View>
          <Badge variant={pendingCount > 0 ? 'warning' : 'success'}>
            {pendingCount > 0
              ? t('home.syncStatus.pending', { count: pendingCount })
              : t('home.syncStatus.synced')}
          </Badge>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Input
            label={t('home.form.visitorName')}
            placeholder={t('home.form.visitorNamePlaceholder')}
            value={visitorName}
            onChangeText={setVisitorName}
            autoCorrect={false}
            leftIcon={<Ionicons name="person" size={20} color={colors.textSecondary} />}
          />

          {enabledFields.phone && (
            <Input
              label={t('home.form.phone')}
              placeholder={t('home.form.phonePlaceholder')}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              leftIcon={<Ionicons name="call" size={20} color={colors.textSecondary} />}
            />
          )}

          {enabledFields.purpose && (
            <ComboBox
              label={t('home.form.purpose')}
              placeholder={t('home.form.purposePlaceholder')}
              value={purpose}
              options={purposes.map((p) => ({
                label: p.nameFr || p.nameEn || p.id,
                value: p.id,
              }))}
              onChange={setPurpose}
              allowCustom
              customPlaceholder={t('home.form.purposeCustomPlaceholder')}
            />
          )}

          {enabledFields.floor !== false && (
            <Input
              label={t('home.form.floor')}
              placeholder={t('home.form.floorPlaceholder')}
              value={floor}
              onChangeText={setFloor}
              keyboardType="number-pad"
              leftIcon={<Ionicons name="business" size={20} color={colors.textSecondary} />}
            />
          )}

          {enabledFields.personVisited !== false && (
            <Input
              label={t('home.form.personVisited')}
              placeholder={t('home.form.personVisitedPlaceholder')}
              value={personVisited}
              onChangeText={setPersonVisited}
              autoCorrect={false}
              leftIcon={<Ionicons name="people" size={20} color={colors.textSecondary} />}
            />
          )}

          {enabledFields.company !== false && (
            <Input
              label={t('home.form.company')}
              placeholder={t('home.form.companyPlaceholder')}
              value={company}
              onChangeText={setCompany}
              autoCorrect={false}
              leftIcon={<Ionicons name="briefcase" size={20} color={colors.textSecondary} />}
            />
          )}
        </View>

        {/* Submit button */}
        <Button
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={
            !visitorName ||
            (enabledFields.phone && !phone) ||
            (enabledFields.purpose && !purpose)
          }
          fullWidth
          size="lg"
        >
          {t('home.form.submit')}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    gap: spacing[6],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: {
    ...typography.h4,
    color: colors.text,
  },
  location: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  form: {
    gap: spacing[4],
  },
});
