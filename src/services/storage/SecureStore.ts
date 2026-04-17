import * as SecureStore from 'expo-secure-store';

/**
 * Secure storage wrapper for sensitive data
 * Uses expo-secure-store for encrypted storage
 */

// Key constants
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  DEVICE_ID: 'device_id',
  ENTERPRISE_ID: 'enterprise_id',
  DEVICE_NAME: 'device_name',
  DEVICE_LOCATION: 'device_location',
  LANGUAGE: 'language',
  AUTO_SYNC_ENABLED: 'auto_sync_enabled',
  LAST_SYNC_AT: 'last_sync_at',
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * Get a value from secure storage
 */
export async function getSecureItem(key: StorageKey): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.error(`Failed to get secure item ${key}:`, error);
    return null;
  }
}

/**
 * Set a value in secure storage
 */
export async function setSecureItem(
  key: StorageKey,
  value: string
): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (error) {
    console.error(`Failed to set secure item ${key}:`, error);
    throw error;
  }
}

/**
 * Delete a value from secure storage
 */
export async function deleteSecureItem(key: StorageKey): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (error) {
    console.error(`Failed to delete secure item ${key}:`, error);
  }
}

/**
 * Get a boolean value from secure storage
 */
export async function getSecureBool(key: StorageKey): Promise<boolean> {
  const value = await getSecureItem(key);
  return value === 'true';
}

/**
 * Set a boolean value in secure storage
 */
export async function setSecureBool(
  key: StorageKey,
  value: boolean
): Promise<void> {
  await setSecureItem(key, value ? 'true' : 'false');
}

/**
 * Get a number value from secure storage
 */
export async function getSecureNumber(key: StorageKey): Promise<number | null> {
  const value = await getSecureItem(key);
  if (value === null) return null;
  const num = parseInt(value, 10);
  return isNaN(num) ? null : num;
}

/**
 * Set a number value in secure storage
 */
export async function setSecureNumber(
  key: StorageKey,
  value: number
): Promise<void> {
  await setSecureItem(key, value.toString());
}

/**
 * Clear all app storage (for logout/reset)
 */
export async function clearAllStorage(): Promise<void> {
  const keys = Object.values(STORAGE_KEYS);
  await Promise.all(keys.map((key) => deleteSecureItem(key)));
}

/**
 * Device configuration storage helpers
 */
export const deviceStorage = {
  async getDeviceId(): Promise<string | null> {
    return getSecureItem(STORAGE_KEYS.DEVICE_ID);
  },

  async setDeviceId(id: string): Promise<void> {
    return setSecureItem(STORAGE_KEYS.DEVICE_ID, id);
  },

  async getDeviceName(): Promise<string | null> {
    return getSecureItem(STORAGE_KEYS.DEVICE_NAME);
  },

  async setDeviceName(name: string): Promise<void> {
    return setSecureItem(STORAGE_KEYS.DEVICE_NAME, name);
  },

  async getDeviceLocation(): Promise<string | null> {
    return getSecureItem(STORAGE_KEYS.DEVICE_LOCATION);
  },

  async setDeviceLocation(location: string): Promise<void> {
    return setSecureItem(STORAGE_KEYS.DEVICE_LOCATION, location);
  },
};

/**
 * Sync settings storage helpers
 */
export const syncStorage = {
  async isAutoSyncEnabled(): Promise<boolean> {
    return getSecureBool(STORAGE_KEYS.AUTO_SYNC_ENABLED);
  },

  async setAutoSyncEnabled(enabled: boolean): Promise<void> {
    return setSecureBool(STORAGE_KEYS.AUTO_SYNC_ENABLED, enabled);
  },

  async getLastSyncAt(): Promise<number | null> {
    return getSecureNumber(STORAGE_KEYS.LAST_SYNC_AT);
  },

  async setLastSyncAt(timestamp: number): Promise<void> {
    return setSecureNumber(STORAGE_KEYS.LAST_SYNC_AT, timestamp);
  },
};
