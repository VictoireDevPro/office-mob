import * as SecureStore from 'expo-secure-store';
import { v4 as uuidv4 } from 'uuid';

const AUTH_TOKEN_KEY = 'auth_token';
const DEVICE_ID_KEY = 'device_id';
const DEVICE_IDENTIFIER_KEY = 'device_identifier';
const ENTERPRISE_ID_KEY = 'enterprise_id';

/**
 * Get the stored authentication token
 */
export async function getAuthToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get auth token:', error);
    return null;
  }
}

/**
 * Store the authentication token securely
 */
export async function setAuthToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to store auth token:', error);
    throw error;
  }
}

/**
 * Remove the stored authentication token
 */
export async function clearAuthToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to clear auth token:', error);
  }
}

/**
 * Get the stored device ID
 */
export async function getDeviceId(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(DEVICE_ID_KEY);
  } catch (error) {
    console.error('Failed to get device ID:', error);
    return null;
  }
}

/**
 * Store the device ID securely
 */
export async function setDeviceId(deviceId: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(DEVICE_ID_KEY, deviceId);
  } catch (error) {
    console.error('Failed to store device ID:', error);
    throw error;
  }
}

/**
 * Get the stored enterprise ID
 */
export async function getEnterpriseId(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(ENTERPRISE_ID_KEY);
  } catch (error) {
    console.error('Failed to get enterprise ID:', error);
    return null;
  }
}

/**
 * Store the enterprise ID securely
 */
export async function setEnterpriseId(enterpriseId: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(ENTERPRISE_ID_KEY, enterpriseId);
  } catch (error) {
    console.error('Failed to store enterprise ID:', error);
    throw error;
  }
}

/**
 * Get the stored device identifier (persistent UUID for this physical device)
 * Not cleared on logout - identifies the device across sessions.
 */
export async function getDeviceIdentifier(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(DEVICE_IDENTIFIER_KEY);
  } catch (error) {
    console.error('Failed to get device identifier:', error);
    return null;
  }
}

/**
 * Store the device identifier securely
 */
export async function setDeviceIdentifier(identifier: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(DEVICE_IDENTIFIER_KEY, identifier);
  } catch (error) {
    console.error('Failed to store device identifier:', error);
    throw error;
  }
}

/**
 * Get or create a persistent device identifier.
 * Returns existing identifier if stored, otherwise generates and stores a new UUID.
 */
export async function getOrCreateDeviceIdentifier(): Promise<string> {
  const existing = await getDeviceIdentifier();
  if (existing) {
    return existing;
  }
  const identifier = uuidv4();
  await setDeviceIdentifier(identifier);
  return identifier;
}

/**
 * Clear all authentication data
 */
export async function clearAllAuthData(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(AUTH_TOKEN_KEY),
    SecureStore.deleteItemAsync(DEVICE_ID_KEY),
    SecureStore.deleteItemAsync(ENTERPRISE_ID_KEY),
  ]);
}

/**
 * Check if device is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const [token, deviceId] = await Promise.all([
    getAuthToken(),
    getDeviceId(),
  ]);
  return !!token && !!deviceId;
}
