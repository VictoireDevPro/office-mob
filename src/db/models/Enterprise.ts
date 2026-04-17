import { Model } from '@nozbe/watermelondb';
import { field, date, json, readonly } from '@nozbe/watermelondb/decorators';

// Types for JSON fields
export interface CustomFieldConfig {
  id: string;
  name: string;
  labelFr: string;
  labelEn: string;
  type: 'text' | 'number' | 'select' | 'date' | 'phone' | 'email';
  required: boolean;
  options?: string[];
  placeholder?: string;
  order: number;
}

export interface LocationConfig {
  id: string;
  name: string;
  nameFr?: string;
  nameEn?: string;
}

export interface PurposeConfig {
  id: string;
  name?: string;
  nameFr?: string;
  nameEn?: string;
  labelFr?: string;
  labelEn?: string;
}

// JSON sanitizers
const sanitizeArray = (raw: unknown): unknown[] => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export default class Enterprise extends Model {
  static table = 'enterprises';

  @field('server_id') serverId!: string;
  @field('name') name!: string;
  @field('logo_url') logoUrl?: string;
  @field('primary_color') primaryColor?: string;

  @json('custom_fields_config', sanitizeArray)
  customFieldsConfig!: CustomFieldConfig[];

  @json('locations_config', sanitizeArray)
  locationsConfig!: LocationConfig[];

  @json('purposes_config', sanitizeArray)
  purposesConfig!: PurposeConfig[];

  @field('time_zone') timeZone!: string;
  @field('date_format') dateFormat!: string;
  @field('language_preference') languagePreference!: string;

  @readonly @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  // Helper to get localized location name
  getLocationName(locationId: string, locale: 'fr' | 'en'): string {
    const location = this.locationsConfig.find((l) => l.id === locationId);
    if (!location) return locationId;

    if (locale === 'en' && location.nameEn) return location.nameEn;
    if (locale === 'fr' && location.nameFr) return location.nameFr;
    return location.name;
  }

  // Helper to get localized purpose name (supports both nameFr/nameEn and labelFr/labelEn)
  getPurposeName(purposeId: string, locale: 'fr' | 'en'): string {
    const purpose = this.purposesConfig.find((p) => p.id === purposeId);
    if (!purpose) return purposeId;

    const nameFr = (purpose as any).nameFr ?? (purpose as any).labelFr ?? (purpose as any).name ?? '';
    const nameEn = (purpose as any).nameEn ?? (purpose as any).labelEn ?? (purpose as any).name ?? '';
    return locale === 'en' ? nameEn || nameFr : nameFr || nameEn;
  }

  // Helper to get localized field label
  getFieldLabel(fieldId: string, locale: 'fr' | 'en'): string {
    const field = this.customFieldsConfig.find((f) => f.id === fieldId);
    if (!field) return fieldId;

    return locale === 'en' ? field.labelEn : field.labelFr;
  }
}
