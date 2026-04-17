import { memo, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  StyleSheet,
  ViewStyle,
  TextInput,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export interface ComboBoxOption {
  label: string;
  value: string;
}

export interface ComboBoxProps {
  label?: string;
  placeholder?: string;
  value?: string;
  options: ComboBoxOption[];
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  containerStyle?: ViewStyle;
  allowCustom?: boolean;
  customPlaceholder?: string;
  dividerText?: string;
}

const ComboBox = memo(function ComboBox({
  label,
  placeholder = 'Select or type...',
  value,
  options,
  onChange,
  error,
  disabled = false,
  containerStyle,
  allowCustom = true,
  customPlaceholder = 'Or enter custom value...',
  dividerText,
}: ComboBoxProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);

  // Default divider text with translation fallback
  const dividerLabel = dividerText ?? t('common.orChoose', 'ou choisir');

  // Find if value matches a predefined option
  const selectedOption = options.find((opt) => opt.value === value);

  // Display value is either the selected option's label or the raw value (custom)
  const displayValue = selectedOption?.label ?? value;

  const handleSelect = useCallback(
    (option: ComboBoxOption) => {
      onChange(option.value);
      setCustomValue('');
      setIsOpen(false);
    },
    [onChange]
  );

  const handleCustomSubmit = useCallback(() => {
    if (customValue.trim()) {
      onChange(customValue.trim());
      setCustomValue('');
      setIsOpen(false);
      Keyboard.dismiss();
    }
  }, [customValue, onChange]);

  const handleOpen = useCallback(() => {
    if (!disabled) {
      setIsOpen(true);
      // Pre-fill custom input with current value if it's custom
      if (value && !selectedOption) {
        setCustomValue(value);
      } else {
        setCustomValue('');
      }
    }
  }, [disabled, value, selectedOption]);

  const renderOption = useCallback(
    ({ item }: { item: ComboBoxOption }) => (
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
        onPress={handleOpen}
        style={[
          styles.trigger,
          error && styles.triggerError,
          disabled && styles.triggerDisabled,
        ]}
      >
        <Text
          style={[
            styles.triggerText,
            !displayValue && styles.triggerPlaceholder,
          ]}
          numberOfLines={1}
        >
          {displayValue || placeholder}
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

          {/* Custom input section */}
          {allowCustom && (
            <View style={styles.customInputContainer}>
              <TextInput
                ref={inputRef}
                style={styles.customInput}
                placeholder={customPlaceholder}
                placeholderTextColor={colors.textTertiary}
                value={customValue}
                onChangeText={setCustomValue}
                onSubmitEditing={handleCustomSubmit}
                returnKeyType="done"
                autoCorrect={false}
              />
              {customValue.trim() && (
                <Pressable
                  onPress={handleCustomSubmit}
                  style={styles.customSubmitButton}
                >
                  <Text style={styles.customSubmitText}>OK</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Divider */}
          {allowCustom && (
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{dividerLabel}</Text>
              <View style={styles.dividerLine} />
            </View>
          )}

          {/* Options list */}
          <FlatList
            data={options}
            renderItem={renderOption}
            keyExtractor={(item) => item.value}
            contentContainerStyle={styles.optionList}
            keyboardShouldPersistTaps="handled"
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
  customInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[2],
  },
  customInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.white,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2.5],
    minHeight: 44,
  },
  customSubmitButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2.5],
    borderRadius: borderRadius.md,
    borderCurve: 'continuous',
  },
  customSubmitText: {
    ...typography.label,
    color: colors.white,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    gap: spacing[3],
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    ...typography.caption,
    color: colors.textSecondary,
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

export { ComboBox };
