import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

class StoredRecord extends Model {
  @field('payload') payload;
  @field('sync_state') syncState;
  @field('beehive_id') beehiveId;
}

export class Beehive extends StoredRecord { static table = 'beehives'; }
export class Activity extends StoredRecord { static table = 'activities'; }
export class Food extends StoredRecord { static table = 'foods'; }
export class Disease extends StoredRecord { static table = 'diseases'; }
export class ProductionHoney extends StoredRecord { static table = 'production_honey'; }
export class TemperatureHumidity extends StoredRecord { static table = 'temperature_humidity'; }
export class PendingOperation extends StoredRecord { static table = 'pending_operations'; }

export default [Beehive, Activity, Food, Disease, ProductionHoney, TemperatureHumidity, PendingOperation];
