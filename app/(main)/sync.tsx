import { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import * as Network from 'expo-network';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
} from '@/components/ui';
import { useSyncStore } from '@/stores/syncStore';
import { useVisitorStore, visitorStoreHelpers } from '@/stores/visitorStore';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/services/api/client';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatRelativeTime } from '@/utils/formatters';

export default function SyncScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [isOnline, setIsOnline] = useState(true);
  const [syncLogs, setSyncLogs] = useState<Array<{
    type: string;
    status: string;
    count: number;
    time: Date;
  }>>([]);

  const { deviceId, enterpriseId, setEnterprise } = useAuthStore();
  const markMultipleSynced = useVisitorStore((state) => state.markMultipleSynced);
  const visitors = useVisitorStore((state) => state.visitors);

  // Calculate pending count with useMemo
  const pendingCount = useMemo(() =>
    visitors.filter(v => !v.synced && !v.deleted).length,
    [visitors]
  );

  const {
    isSyncing,
    setIsSyncing,
    lastSyncAt,
    setLastSyncAt,
    autoSyncEnabled: autoSync,
    setAutoSyncEnabled: setAutoSync,
    setPendingCount,
  } = useSyncStore();

  // Check network status
  useEffect(() => {
    Network.getNetworkStateAsync().then((state) => {
      setIsOnline(state.isConnected ?? false);
    });
  }, []);

  // Update sync store pending count when visitor store changes
  useEffect(() => {
    setPendingCount(pendingCount);
  }, [pendingCount, setPendingCount]);

  const handleSync = useCallback(async () => {
    if (!deviceId || !enterpriseId) {
      console.error('Device not configured');
      return;
    }

    setIsSyncing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // 1. Refresh enterprise config from server (fields, purposes, enabledFields, etc.)
      try {
        const config = await apiClient.getConfigForDevice(enterpriseId, deviceId);
        const purposesConfig = (config.purposes || []).map(
          (p: { id: string; nameFr?: string; nameEn?: string; labelFr?: string; labelEn?: string; name?: string }) => ({
            id: p.id,
            name: p.name ?? p.labelFr ?? p.nameFr ?? p.labelEn ?? p.nameEn ?? '',
            nameFr: p.nameFr ?? p.labelFr ?? p.name ?? '',
            nameEn: p.nameEn ?? p.labelEn ?? p.name ?? '',
          })
        );
        setEnterprise(enterpriseId, {
          id: config.id,
          name: config.name,
          logoUrl: config.logoUrl,
          primaryColor: config.primaryColor,
          customFieldsConfig: config.customFields || [],
          locationsConfig: config.locations || [],
          purposesConfig,
          enabledFieldsConfig: config.enabledFieldsConfig ?? {
            phone: true,
            purpose: true,
            floor: true,
            personVisited: true,
            company: true,
          },
          timeZone: config.timeZone || 'Africa/Kinshasa',
          dateFormat: config.dateFormat || 'DD/MM/YYYY',
          languagePreference: config.languagePreference || 'fr',
        });
      } catch (configError) {
        console.warn('Config refresh failed (continuing with visitor sync):', configError);
      }

      // 2. Get pending visitors from store
      const pending = await visitorStoreHelpers.getPendingVisitors();

      if (pending.length === 0) {
        setLastSyncAt(Date.now());
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Toast.show({
          type: 'success',
          text1: t('sync.toastSuccess'),
          text2: t('sync.toastNoPending'),
        });
        setIsSyncing(false);
        return;
      }

      // Convert to API format
      const visitors = pending.map(v => visitorStoreHelpers.toQueuedVisitor(v));

      // Send to Convex
      const result = await apiClient.batchCreateVisitors({
        enterpriseId,
        deviceId,
        visitors: visitors.map(v => ({
          localId: v.localId,
          visitorName: v.visitorName,
          phone: v.phone,
          purpose: v.purpose,
          floor: v.floor,
          personVisited: v.personVisited,
          company: v.company,
          entryTime: v.entryTime,
          entryDate: v.entryDate,
          deviceName: v.deviceName,
          deviceLocation: v.deviceLocation,
          customData: v.customData,
        })),
      });

      // Mark successful entries as synced
      if (result.successful.length > 0) {
        markMultipleSynced(result.successful);
      }

      setLastSyncAt(Date.now());

      // Add to sync logs
      setSyncLogs(prev => [{
        type: 'manual',
        status: result.failed.length === 0 ? 'success' : 'partial',
        count: result.successful.length,
        time: new Date(),
      }, ...prev.slice(0, 4)]);

      // Send heartbeat
      try {
        await apiClient.heartbeat({
          deviceId,
          pendingEntriesCount: pendingCount - result.successful.length,
          lastSyncAt: Date.now(),
        });
      } catch (e) {
        console.error('Heartbeat failed:', e);
      }

      Haptics.notificationAsync(
        result.failed.length === 0
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning
      );
      if (result.failed.length === 0) {
        Toast.show({
          type: 'success',
          text1: t('sync.toastSuccess'),
          text2: t('sync.toastEntries', { count: result.successful.length }),
        });
      }
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncLogs(prev => [{
        type: 'manual',
        status: 'failed',
        count: 0,
        time: new Date(),
      }, ...prev.slice(0, 4)]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSyncing(false);
    }
  }, [deviceId, enterpriseId, setEnterprise, setIsSyncing, setLastSyncAt, markMultipleSynced, pendingCount, t]);

  const toggleAutoSync = useCallback((value: boolean) => {
    setAutoSync(value);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing[4] },
      ]}
    >
      {/* Status card */}
      <Card>
        <CardHeader>
          <View style={styles.statusHeader}>
            <View
              style={[
                styles.statusIcon,
                pendingCount > 0 && styles.statusIconWarning,
              ]}
            >
              <Ionicons
                name={pendingCount > 0 ? 'cloud-upload' : 'cloud-done'}
                size={24}
                color={pendingCount > 0 ? colors.warning : colors.success}
              />
            </View>
            <View style={styles.statusInfo}>
              <CardTitle>
                {pendingCount > 0
                  ? t('sync.status.pending')
                  : t('sync.status.synced')}
              </CardTitle>
              <Text style={styles.lastSync}>
                {t('sync.lastSync')}: {lastSyncAt ? formatRelativeTime(new Date(lastSyncAt)) : t('sync.never')}
              </Text>
            </View>
            <Badge variant={isOnline ? 'success' : 'error'}>
              {isOnline ? t('sync.network.online') : t('sync.network.offline')}
            </Badge>
          </View>
        </CardHeader>
        <CardContent>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{pendingCount}</Text>
              <Text style={styles.statLabel}>{t('sync.pendingEntries.title')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>{t('sync.stats.errors')}</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* Sync button */}
      <Button
        onPress={handleSync}
        loading={isSyncing}
        disabled={!isOnline || isSyncing}
        fullWidth
        size="lg"
      >
        {isSyncing ? t('sync.status.syncing') : t('sync.actions.syncNow')}
      </Button>

      {/* Auto sync setting */}
      <Card>
        <CardContent style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>{t('sync.actions.autoSync')}</Text>
            <Text style={styles.settingDesc}>
              {autoSync
                ? t('sync.actions.autoSyncOn')
                : t('sync.actions.autoSyncOff')}
            </Text>
          </View>
          <Switch
            value={autoSync}
            onValueChange={toggleAutoSync}
            trackColor={{ false: colors.gray300, true: colors.primary + '60' }}
            thumbColor={autoSync ? colors.primary : colors.gray400}
          />
        </CardContent>
      </Card>

      {/* Sync history */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('sync.history.title')}</Text>
        <Card>
          <CardContent style={styles.historyList}>
            {syncLogs.length > 0 ? (
              syncLogs.map((log, index) => (
                <View key={index} style={styles.historyItem}>
                  <View style={styles.historyIcon}>
                    <Ionicons
                      name={
                        log.status === 'success' ? 'checkmark-circle' : 'alert-circle'
                      }
                      size={20}
                      color={
                        log.status === 'success' ? colors.success : colors.error
                      }
                    />
                  </View>
                  <View style={styles.historyContent}>
                    <Text style={styles.historyTitle}>
                      {t(`sync.history.${log.type}`)} • {t(`sync.history.${log.status}`)}
                    </Text>
                    <Text style={styles.historyMeta}>
                      {t('sync.history.entries', { count: log.count })} •{' '}
                      {formatRelativeTime(log.time)}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.noHistory}>{t('sync.never')}</Text>
            )}
          </CardContent>
        </Card>
      </View>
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
    gap: spacing[4],
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.success + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconWarning: {
    backgroundColor: colors.warning + '20',
  },
  statusInfo: {
    flex: 1,
  },
  lastSync: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing[0.5],
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: colors.text,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    ...typography.body,
    fontWeight: '500',
    color: colors.text,
  },
  settingDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  section: {
    gap: spacing[2],
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    paddingHorizontal: spacing[1],
  },
  historyList: {
    gap: spacing[3],
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
  historyIcon: {
    paddingTop: spacing[0.5],
  },
  historyContent: {
    flex: 1,
    gap: spacing[0.5],
  },
  historyTitle: {
    ...typography.body,
    color: colors.text,
  },
  historyMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  noHistory: {
    ...typography.body,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingVertical: spacing[4],
  },
});
