import { appSchema, tableSchema } from '@nozbe/watermelondb';

const dataTable = name => tableSchema({
  name,
  columns: [
    { name: 'payload', type: 'string' },
    { name: 'sync_state', type: 'string', isIndexed: true },
    { name: 'beehive_id', type: 'string', isIndexed: true },
  ],
});

export default appSchema({
  version: 1,
  tables: [
    dataTable('beehives'),
    dataTable('activities'),
    dataTable('foods'),
    dataTable('diseases'),
    dataTable('production_honey'),
    dataTable('temperature_humidity'),
    dataTable('pending_operations'),
  ],
});
