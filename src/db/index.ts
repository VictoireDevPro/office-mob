import { Platform } from 'react-native';
import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schema } from './schema';
import { migrations } from './migrations';
import { Enterprise, Visitor, SyncLog, AutocompleteCache } from './models';

// Create the SQLite adapter
const adapter = new SQLiteAdapter({
  schema,
  migrations,
  // Use JSI for better performance on native platforms
  jsi: Platform.OS !== 'web',
  // Enable WAL mode for better concurrent access
  onSetUpError: (error) => {
    console.error('Database setup error:', error);
    // In production, you might want to report this to your error tracking service
  },
});

// Create and export the database instance
export const database = new Database({
  adapter,
  modelClasses: [Enterprise, Visitor, SyncLog, AutocompleteCache],
});

// Collection helpers for typed access
export const enterprisesCollection = database.get<Enterprise>('enterprises');
export const visitorsCollection = database.get<Visitor>('visitors');
export const syncLogsCollection = database.get<SyncLog>('sync_logs');
export const autocompleteCacheCollection =
  database.get<AutocompleteCache>('autocomplete_cache');

// Export types and models
export { Enterprise, Visitor, SyncLog, AutocompleteCache };
export type {
  CustomFieldConfig,
  LocationConfig,
  PurposeConfig,
  SyncType,
  SyncStatus,
  SyncErrorDetail,
  AutocompleteField,
} from './models';
