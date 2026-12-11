import database from '../database/index.js';
import { find, list, remove, save } from '../database/offlineRepository.js';

const TABLES = {
  BEEHIVES: 'beehives',
  ACTIVITIES: 'activities',
  FOODS: 'foods',
  DISEASES: 'diseases',
  PRODUCTION_HONEY: 'production_honey',
  TEMPERATURE_HUMIDITY: 'temperature_humidity',
};

const response = data => ({ data, status: 200, success: true });
const create = (table, data) => save(database, table, data).then(response);
const update = async (table, id, data) => {
  const existing = await find(database, table, id);
  if (!existing) throw new Error('Registro não encontrado');
  return response(await save(database, table, { ...existing, ...data, id }));
};
const removeById = async (table, id) => {
  if (!(await remove(database, table, id))) throw new Error('Registro não encontrado');
  return response({ success: true });
};
const getByBeehive = (table, id) => list(database, table, id).then(response);
const getById = async (table, id) => {
  const value = await find(database, table, id);
  if (!value) throw new Error('Registro não encontrado');
  return response(value);
};

export const offlineGetBeehives = async () => response(await list(database, TABLES.BEEHIVES));
export const offlineGetBeehive = id => getById(TABLES.BEEHIVES, id);
export const offlineCreateBeehive = data => create(TABLES.BEEHIVES, data);
export const offlineUpdateBeehive = (id, data) => update(TABLES.BEEHIVES, id, data);
export const offlineDeleteBeehive = async id => {
  await Promise.all(Object.values(TABLES).filter(table => table !== TABLES.BEEHIVES)
    .map(async table => {
      const linked = await list(database, table, id);
      await Promise.all(linked.map(item => remove(database, table, item.id)));
    }));
  return removeById(TABLES.BEEHIVES, id);
};

const entityApi = (table, label) => ({
  get: id => getByBeehive(table, id),
  create: data => create(table, data),
  update: (data, id) => update(table, id, data),
  delete: id => removeById(table, id),
  label,
});

const activity = entityApi(TABLES.ACTIVITIES, 'Atividade');
const food = entityApi(TABLES.FOODS, 'Alimentação');
const disease = entityApi(TABLES.DISEASES, 'Doença');
const production = entityApi(TABLES.PRODUCTION_HONEY, 'Produção de mel');
const temperature = entityApi(TABLES.TEMPERATURE_HUMIDITY, 'Medição');

export const offlineGetActivity = activity.get;
export const offlineCreateActivity = activity.create;
export const offlineUpdateActivity = activity.update;
export const offlineDeleteActivity = activity.delete;
export const offlineGetFood = food.get;
export const offlineCreateFood = food.create;
export const offlineUpdateFood = food.update;
export const offlineDeleteFood = food.delete;
export const offlineGetDisease = disease.get;
export const offlineCreateDisease = disease.create;
export const offlineUpdateDisease = disease.update;
export const offlineDeleteDisease = disease.delete;
export const offlineGetProductionHoney = production.get;
export const offlineCreateProductionHoney = production.create;
export const offlineUpdateProductionHoney = production.update;
export const offlineDeleteProductionHoney = production.delete;
export const offlineGetTemperatureHumidity = temperature.get;
export const offlineCreateTemperatureHumidity = temperature.create;
export const offlineUpdateTemperatureHumidity = temperature.update;
export const offlineDeleteTemperatureHumidity = temperature.delete;

// Offline authentication must use the account cached after a successful online login.
// This function intentionally does not manufacture a user or accept arbitrary credentials.
export const offlineLogin = async () => {
  throw new Error('Entre online uma vez antes de usar o modo offline.');
};
