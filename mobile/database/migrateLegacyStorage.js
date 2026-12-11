import AsyncStorage from '@react-native-async-storage/async-storage';
import database from './index.js';
import { save } from './offlineRepository.js';
import { queueOfflineRegistration } from '../utils/offlineRegistration.js';

const MIGRATION_KEY = '@watermelon_migration_v1';
const TABLE_BY_PREFIX = {
  activities: 'activities', foods: 'foods', diseases: 'diseases',
  productionHoney: 'production_honey', productionHoneys: 'production_honey', production_honey: 'production_honey',
  temperatureHumidities: 'temperature_humidity', temperature_humidity: 'temperature_humidity',
};

export async function migrateLegacyStorage() {
  await migratePendingUsers();
  if (await AsyncStorage.getItem(MIGRATION_KEY)) return;

  const keys = await AsyncStorage.getAllKeys();
  const exactKeys = new Map([
    ['offline_beehives', 'beehives'], ['local_beehives', 'beehives'],
    ['offline_activities', 'activities'], ['offline_foods', 'foods'],
    ['offline_diseases', 'diseases'], ['offline_production_honey', 'production_honey'],
    ['offline_temperature_humidity', 'temperature_humidity'],
  ]);

  for (const key of keys) {
    let table = exactKeys.get(key);
    let parentId;
    let isSingle = false;
    if (!table) {
      const match = /^(?:local_|offline_)?(activities|foods|diseases|productionHoney|production_honey|temperatureHumidities|temperature_humidity)_(.+)$/.exec(key);
      if (match) {
        table = TABLE_BY_PREFIX[match[1]];
        parentId = match[2];
      }
    }
    if (!table) {
      const match = /^(beehive|beehives|activities|foods|diseases|productionHoneys|temperatureHumidities)_(.+)$/.exec(key);
      if (match) {
        table = match[1] === 'beehive' || match[1] === 'beehives' ? 'beehives' : TABLE_BY_PREFIX[match[1]];
        parentId = match[2];
        isSingle = match[1] === 'beehive';
      }
    }
    if (!table) continue;

    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) continue;
      const decoded = JSON.parse(raw);
      const values = isSingle ? [decoded] : Array.isArray(decoded) ? decoded : [];
      for (const value of values) {
        if (value && typeof value === 'object') {
          await save(database, table, value, value.beehiveId ?? parentId, false);
        }
      }
    } catch (error) {
      console.warn(`[Storage migration] Could not migrate ${key}:`, error);
    }
  }

  const operations = await AsyncStorage.getItem('pendingOperations');
  if (operations) {
    try {
      const parsed = JSON.parse(operations);
      await database.write(async () => {
        const collection = database.get('pending_operations');
        for (const operation of Array.isArray(parsed) ? parsed : []) {
          await collection.create(record => {
            record.payload = JSON.stringify(operation);
            record.syncState = 'pending';
            record.beehiveId = '';
          });
        }
      });
    } catch (error) {
      console.warn('[Storage migration] Could not migrate pending operations:', error);
    }
  }

  await AsyncStorage.setItem(MIGRATION_KEY, 'complete');
}

async function migratePendingUsers() {
  const raw = await AsyncStorage.getItem('pending_users');
  if (!raw) return;

  try {
    const users = JSON.parse(raw);
    if (!Array.isArray(users)) throw new Error('Formato de cadastro pendente inválido');
    for (const user of users) {
      if (user?.email && user?.password) await queueOfflineRegistration(user);
    }
    await AsyncStorage.removeItem('pending_users');
  } catch (error) {
    console.warn('[Storage migration] Could not migrate pending users:', error);
  }
}
