import { memo, useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps {
  label?: string;
  placeholder?: string;
  value?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  containerStyle?: ViewStyle;
}

const Select = memo(function Select({
  label,
  placeholder = 'Select...',
  value,
  options,
  onChange,
  error,
  disabled = false,
  containerStyle,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const selectedOption = options.find((opt) => opt.value === value);

  const handleSelect = useCallback(
    (option: SelectOption) => {
      onChange(option.value);
      setIsOpen(false);
    },
    [onChange]
  );

  const renderOption = useCallback(
    ({ item }: { item: SelectOption }) => (
      <Pressable
        onPress={() => handleSelect(item)}
        style={({ pressed }) => [
          styles.option,
          pressed && styles.optionPressed,
          item.value === value && styles.optionSelected,
        ]}
      >
        <Text
          style={[
            styles.optionText,
            item.value === value && styles.optionTextSelected,
          ]}
        >
          {item.label}
        </Text>
        {item.value === value && (
          <Ionicons name="checkmark" size={20} color={colors.primary} />
        )}
      </Pressable>
    ),
    [value, handleSelect]
  );

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}

      <Pressable
        onPress={() => !disabled && setIsOpen(true)}
        style={[
          styles.trigger,
          error && styles.triggerError,
          disabled && styles.triggerDisabled,
        ]}
      >
        <Text
          style={[
            styles.triggerText,
            !selectedOption && styles.triggerPlaceholder,
          ]}
        >
          {selectedOption?.label ?? placeholder}
        </Text>
        <Ionicons
          name="chevron-down"
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>

      {error && <Text style={styles.error}>{error}</Text>}

      <Modal
        visible={isOpen}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setIsOpen(false)}
      >
        <View style={[styles.modal, { paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{label ?? 'Select'}</Text>
            <Pressable onPress={() => setIsOpen(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>

          <FlatList
            data={options}
            renderItem={renderOption}
            keyExtractor={(item) => item.value}
            contentContainerStyle={styles.optionList}
          />
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: spacing[1.5],
  },
  label: {
    ...typography.label,
    color: colors.text,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.white,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minHeight: 48,
  },
  triggerError: {
    borderColor: colors.error,
  },
  triggerDisabled: {
    backgroundColor: colors.gray100,
    opacity: 0.7,
  },
  triggerText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  triggerPlaceholder: {
    color: colors.textTertiary,
  },
  error: {
    ...typography.caption,
    color: colors.error,
  },
  modal: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h5,
    color: colors.text,
  },
  optionList: {
    paddingVertical: spacing[2],
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
  },
  optionPressed: {
    backgroundColor: colors.gray50,
  },
  optionSelected: {
    backgroundColor: colors.gray100,
  },
  optionText: {
    ...typography.body,
    color: colors.text,
  },
  optionTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export { Select };
