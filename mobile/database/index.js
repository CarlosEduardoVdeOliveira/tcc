import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import schema from './schema.js';
import models from './models.js';

const adapter = new SQLiteAdapter({ schema, dbName: 'apiario', jsi: true, onSetUpError: error => console.error('Falha ao iniciar WatermelonDB', error) });
const database = new Database({ adapter, modelClasses: models });

export default database;
