import {
  schemaMigrations,
  createTable,
  addColumns,
} from '@nozbe/watermelondb/Schema/migrations';

// Migrations for WatermelonDB schema changes
// Each migration should be added as a new object in the migrations array
// with a toVersion matching the new schema version

export const migrations = schemaMigrations({
  migrations: [
    // Version 1 is the initial schema, no migrations needed
    // Future migrations will be added here as the schema evolves
    //
    // Example migration for version 2:
    // {
    //   toVersion: 2,
    //   steps: [
    //     addColumns({
    //       table: 'visitors',
    //       columns: [
    //         { name: 'badge_number', type: 'string', isOptional: true },
    //       ],
    //     }),
    //   ],
    // },
  ],
});

export default migrations;
