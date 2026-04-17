import { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Input, Badge, Avatar, SkeletonListItem } from '@/components/ui';
import { useVisitorStore } from '@/stores/visitorStore';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatTime, formatGroupDate } from '@/utils/formatters';

// Interface for list item data
interface VisitorListData {
  id: string;
  visitorName: string;
  phone: string;
  purpose: string;
  entryTime: string;
  synced: boolean;
}

interface VisitorItemProps {
  id: string;
  name: string;
  phone: string;
  time: string;
  purpose: string;
  synced: boolean;
  onPress: (id: string) => void;
}

// Memoized list item with primitive props (following Vercel Skills)
function VisitorItem({
  id,
  name,
  phone,
  time,
  purpose,
  synced,
  onPress,
}: VisitorItemProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={() => onPress(id)}
      style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
    >
      <Avatar name={name} size="md" />
      <View style={styles.itemContent}>
        <Text style={styles.itemName}>{name}</Text>
        <Text style={styles.itemPhone}>{phone}</Text>
        <Text style={styles.itemMeta}>
          {formatTime(time)} • {t(`purposes.${purpose}`)}
        </Text>
      </View>
      <Badge variant={synced ? 'success' : 'warning'} size="sm">
        {synced ? t('history.visitor.synced') : t('history.visitor.pending')}
      </Badge>
    </Pressable>
  );
}

export default function HistoryScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  // Get raw visitors array from store (stable reference)
  const allVisitors = useVisitorStore((state) => state.visitors);

  // Transform and filter in useMemo to avoid infinite loops
  const visitors: VisitorListData[] = useMemo(() =>
    allVisitors
      .filter((v) => !v.deleted)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 100)
      .map((v) => ({
        id: v.id,
        visitorName: v.visitorName,
        phone: v.phone,
        purpose: v.purpose,
        entryTime: v.entryTime,
        synced: v.synced,
      })),
    [allVisitors]
  );

  const isLoading = false;

  // Filter visitors by search
  const filteredVisitors = useMemo(() => {
    if (!search) return visitors;
    const query = search.toLowerCase();
    return visitors.filter(
      (v) =>
        v.visitorName.toLowerCase().includes(query) ||
        v.phone.includes(query)
    );
  }, [visitors, search]);

  const handleVisitorPress = useCallback((id: string) => {
    // TODO: Open detail modal
    console.log('View visitor:', id);
  }, []);

  // Hoist callback to list root (following Vercel Skills)
  const renderItem = useCallback(
    ({ item }: { item: VisitorListData }) => (
      <VisitorItem
        id={item.id}
        name={item.visitorName}
        phone={item.phone}
        time={item.entryTime}
        purpose={item.purpose}
        synced={item.synced}
        onPress={handleVisitorPress}
      />
    ),
    [handleVisitorPress]
  );

  const keyExtractor = useCallback((item: VisitorListData) => item.id, []);

  const getItemType = useCallback(
    (item: VisitorListData) => (item.synced ? 'synced' : 'pending'),
    []
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonListItem key={i} />
        ))}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.searchContainer}>
        <Input
          placeholder={t('history.filters.search')}
          value={search}
          onChangeText={setSearch}
          leftIcon={<Ionicons name="search" size={20} color={colors.textSecondary} />}
          containerStyle={styles.searchInput}
        />
      </View>

      {/* Visitor list */}
      {filteredVisitors.length > 0 ? (
        <FlashList
          data={filteredVisitors}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          getItemType={getItemType}
          estimatedHeight={80}
          contentContainerStyle={{ paddingBottom: insets.bottom }}
        />
      ) : (
        <View style={styles.empty}>
          <Ionicons name="people-outline" size={64} color={colors.textTertiary} />
          <Text style={styles.emptyTitle}>
            {search
              ? t('history.empty.noResults', { query: search })
              : t('history.empty.noVisitors')}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    padding: spacing[4],
    paddingBottom: spacing[2],
  },
  searchInput: {
    flex: 1,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    gap: spacing[3],
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemPressed: {
    backgroundColor: colors.gray50,
  },
  itemContent: {
    flex: 1,
    gap: spacing[0.5],
  },
  itemName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  itemPhone: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  itemMeta: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[8],
    gap: spacing[4],
  },
  emptyTitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
