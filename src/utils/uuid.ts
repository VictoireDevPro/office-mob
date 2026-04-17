import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a new UUID v4
 */
export function generateUUID(): string {
  return uuidv4();
}

/**
 * Generate a device identifier (persistent UUID for this device)
 */
export function generateDeviceIdentifier(): string {
  return uuidv4();
}

/**
 * Generate a local ID for visitor entries (used before sync)
 */
export function generateLocalId(): string {
  return `local_${uuidv4()}`;
}

/**
 * Check if an ID is a local ID (not yet synced to server)
 */
export function isLocalId(id: string): boolean {
  return id.startsWith('local_');
}

/**
 * Extract the UUID from a local ID
 */
export function getUUIDFromLocalId(localId: string): string {
  return localId.replace('local_', '');
}
