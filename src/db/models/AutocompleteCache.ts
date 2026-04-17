import { Model } from '@nozbe/watermelondb';
import { field, date, writer } from '@nozbe/watermelondb/decorators';

export type AutocompleteField =
  | 'visitor_name'
  | 'company'
  | 'person_visited'
  | 'phone';

export default class AutocompleteCache extends Model {
  static table = 'autocomplete_cache';

  @field('field') field!: AutocompleteField;
  @field('value') value!: string;
  @field('frequency') frequency!: number;
  @date('last_used_at') lastUsedAt!: Date;

  // Increment usage count and update timestamp
  @writer async recordUsage() {
    await this.update((entry) => {
      entry.frequency = entry.frequency + 1;
      entry.lastUsedAt = new Date();
    });
  }
}
