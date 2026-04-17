import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { Button, Input } from '@/components/ui';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatAccessCode, isValidAccessCode } from '@/utils/validators';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/stores/authStore';

type AuthMethod = 'qr' | 'code';

export default function AuthenticateScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [method, setMethod] = useState<AuthMethod>('code');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const setPendingAccessCode = useAuthStore((state) => state.setPendingAccessCode);

  const handleCodeChange = useCallback((text: string) => {
    setError('');
    setCode(formatAccessCode(text));
  }, []);

  const handleValidate = useCallback(async (accessCode?: string) => {
    const codeToValidate = accessCode || code;

    if (!isValidAccessCode(codeToValidate)) {
      setError(t('onboarding.authenticate.invalidCode'));
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Call Convex API to validate access code
      const result = await apiClient.validateAccessCode(codeToValidate);

      if (!result.valid) {
        // Map error messages
        const errorKey = result.error?.includes('expired')
          ? 'expiredCode'
          : result.error?.includes('revoked') || result.error?.includes('used')
          ? 'usedCode'
          : 'invalidCode';
        setError(t(`onboarding.authenticate.${errorKey}`));
        return;
      }

      // Store the access code for the download screen
      setPendingAccessCode(codeToValidate);

      // Navigate to download screen
      router.push('/(onboarding)/download');
    } catch (err: any) {
      console.error('Validation error:', err);
      setError(t('onboarding.authenticate.networkError'));
    } finally {
      setIsLoading(false);
    }
  }, [code, t, setPendingAccessCode]);

  const handleBarCodeScanned = useCallback((result: BarcodeScanningResult) => {
    if (scanned) return;

    const { data } = result;
    console.log('QR Code scanned:', data);

    setScanned(true);

    // Extract code from QR data (could be URL or direct code)
    let extractedCode = data;
    if (data.includes('code=')) {
      const match = data.match(/code=([A-Z0-9-]+)/i);
      if (match) extractedCode = match[1];
    }

    const formattedCode = formatAccessCode(extractedCode);
    setCode(formattedCode);
    setMethod('code'); // Switch to code view to show the scanned code

    // Auto-validate if valid
    if (isValidAccessCode(formattedCode)) {
      handleValidate(formattedCode);
    } else {
      // Show an alert if the code format is invalid
      Alert.alert(
        t('onboarding.authenticate.invalidCode'),
        `Code scanned: ${extractedCode}`
      );
      // Reset scanned state so user can try again
      setTimeout(() => setScanned(false), 2000);
    }
  }, [scanned, handleValidate, t]);

  const handleSwitchToQR = useCallback(async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setError(t('onboarding.authenticate.cameraPermissionDenied'));
        return;
      }
    }
    setScanned(false);
    setMethod('qr');
  }, [permission, requestPermission, t]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing[4] }]}>
      {/* Header with back button */}
      <Pressable onPress={() => router.back()} style={styles.backButton}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>

      <Text style={styles.title}>{t('onboarding.authenticate.title')}</Text>
      <Text style={styles.subtitle}>{t('onboarding.authenticate.subtitle')}</Text>

      {/* Method tabs */}
      <View style={styles.tabs}>
        <Pressable
          onPress={handleSwitchToQR}
          style={[styles.tab, method === 'qr' && styles.tabActive]}
        >
          <Ionicons
            name="qr-code"
            size={20}
            color={method === 'qr' ? colors.primary : colors.textSecondary}
          />
          <Text style={[styles.tabText, method === 'qr' && styles.tabTextActive]}>
            {t('onboarding.authenticate.scanQR')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMethod('code')}
          style={[styles.tab, method === 'code' && styles.tabActive]}
        >
          <Ionicons
            name="keypad"
            size={20}
            color={method === 'code' ? colors.primary : colors.textSecondary}
          />
          <Text style={[styles.tabText, method === 'code' && styles.tabTextActive]}>
            {t('onboarding.authenticate.enterCode')}
          </Text>
        </Pressable>
      </View>

      {/* Content based on method */}
      {method === 'qr' ? (
        <View style={styles.qrContainer}>
          {permission?.granted ? (
            <View style={styles.cameraWrapper}>
              <CameraView
                style={styles.camera}
                facing="back"
                barcodeScannerSettings={{
                  barcodeTypes: ['qr'],
                }}
                onBarcodeScanned={handleBarCodeScanned}
              />
              <View style={styles.cameraOverlay}>
                <View style={styles.scanFrame} />
              </View>
              <Text style={styles.scanHint}>
                {scanned
                  ? t('common.loading')
                  : t('onboarding.authenticate.pointAtQR')}
              </Text>
            </View>
          ) : (
            <View style={styles.qrPlaceholder}>
              <Ionicons name="camera" size={64} color={colors.textSecondary} />
              <Text style={styles.qrPlaceholderText}>
                {t('onboarding.authenticate.cameraPermissionNeeded')}
              </Text>
              <Button onPress={requestPermission} variant="outline">
                {t('onboarding.authenticate.grantPermission')}
              </Button>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.codeContainer}>
          <Input
            label={t('onboarding.authenticate.enterCode')}
            placeholder={t('onboarding.authenticate.codePlaceholder')}
            value={code}
            onChangeText={handleCodeChange}
            autoCapitalize="characters"
            autoCorrect={false}
            error={error}
          />

          <Button
            onPress={() => handleValidate()}
            loading={isLoading}
            disabled={code.length < 14}
            fullWidth
          >
            {t('onboarding.authenticate.validate')}
          </Button>
        </View>
      )}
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
    marginBottom: spacing[6],
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing[2],
    marginBottom: spacing[6],
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: borderRadius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.gray100,
  },
  tabActive: {
    backgroundColor: colors.primary + '15',
  },
  tabText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
  },
  qrContainer: {
    flex: 1,
  },
  cameraWrapper: {
    flex: 1,
    borderRadius: borderRadius.xl,
    borderCurve: 'continuous',
    overflow: 'hidden',
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: colors.white,
    borderRadius: borderRadius.xl,
    backgroundColor: 'transparent',
  },
  scanHint: {
    ...typography.body,
    color: colors.white,
    textAlign: 'center',
    padding: spacing[4],
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  qrPlaceholder: {
    flex: 1,
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.xl,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    padding: spacing[6],
  },
  qrPlaceholderText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  codeContainer: {
    gap: spacing[6],
  },
});
