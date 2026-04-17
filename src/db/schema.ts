import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    // Enterprise configuration (single record per device)
    tableSchema({
      name: 'enterprises',
      columns: [
        { name: 'server_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'logo_url', type: 'string', isOptional: true },
        { name: 'primary_color', type: 'string', isOptional: true },
        // JSON stringified configs
        { name: 'custom_fields_config', type: 'string' },
        { name: 'locations_config', type: 'string' },
        { name: 'purposes_config', type: 'string' },
        // Settings
        { name: 'time_zone', type: 'string' },
        { name: 'date_format', type: 'string' },
        { name: 'language_preference', type: 'string' },
        // Timestamps
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Visitor entries
    tableSchema({
      name: 'visitors',
      columns: [
        // Identifiers
        { name: 'local_id', type: 'string', isIndexed: true },
        { name: 'server_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'enterprise_id', type: 'string', isIndexed: true },
        // Visitor info
        { name: 'visitor_name', type: 'string' },
        { name: 'phone', type: 'string', isIndexed: true },
        { name: 'purpose', type: 'string', isIndexed: true },
        { name: 'floor', type: 'number', isOptional: true },
        { name: 'person_visited', type: 'string', isOptional: true },
        { name: 'company', type: 'string', isOptional: true },
        // Entry details
        { name: 'entry_time', type: 'string' },
        { name: 'entry_date', type: 'string', isIndexed: true },
        // Device info (snapshot at time of entry)
        { name: 'device_name', type: 'string' },
        { name: 'device_location', type: 'string', isIndexed: true },
        // Custom data (JSON stringified)
        { name: 'custom_data', type: 'string', isOptional: true },
        // Sync status
        { name: 'synced', type: 'boolean', isIndexed: true },
        { name: 'synced_at', type: 'number', isOptional: true },
        // Soft delete
        { name: 'deleted', type: 'boolean', isIndexed: true },
        { name: 'deleted_at', type: 'number', isOptional: true },
        // Timestamps
        { name: 'created_at', type: 'number', isIndexed: true },
        { name: 'updated_at', type: 'number' },
      ],
    }),

    // Sync logs
    tableSchema({
      name: 'sync_logs',
      columns: [
        { name: 'type', type: 'string' }, // 'auto' | 'manual'
        { name: 'status', type: 'string' }, // 'success' | 'partial' | 'failed'
        { name: 'uploaded_count', type: 'number' },
        { name: 'error_count', type: 'number' },
        { name: 'error_details', type: 'string', isOptional: true }, // JSON array
        { name: 'duration_ms', type: 'number' },
        { name: 'created_at', type: 'number', isIndexed: true },
      ],
    }),

    // Autocomplete cache for recent entries
    tableSchema({
      name: 'autocomplete_cache',
      columns: [
        { name: 'field', type: 'string', isIndexed: true }, // 'visitor_name', 'company', etc.
        { name: 'value', type: 'string' },
        { name: 'frequency', type: 'number' },
        { name: 'last_used_at', type: 'number' },
      ],
    }),
  ],
});

export default schema;
