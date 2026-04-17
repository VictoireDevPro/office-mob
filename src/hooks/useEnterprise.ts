import { useState, useEffect, useCallback } from 'react';
import { Q } from '@nozbe/watermelondb';
import { database, enterprisesCollection, Enterprise } from '@/db';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, EnterpriseConfigResponse } from '@/services/api';

/**
 * Hook for managing enterprise configuration
 */
export function useEnterprise() {
  const [enterprise, setEnterprise] = useState<Enterprise | null>(null);
  const [loading, setLoading] = useState(true);
  const enterpriseId = useAuthStore((s) => s.enterpriseId);

  // Fetch enterprise from local database
  const fetchEnterprise = useCallback(async () => {
    if (!enterpriseId) {
      setEnterprise(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const enterprises = await enterprisesCollection
        .query(Q.where('server_id', enterpriseId))
        .fetch();

      setEnterprise(enterprises[0] ?? null);
    } catch (error) {
      console.error('Failed to fetch enterprise:', error);
    } finally {
      setLoading(false);
    }
  }, [enterpriseId]);

  // Save enterprise config to local database
  const saveEnterpriseConfig = useCallback(
    async (config: EnterpriseConfigResponse): Promise<Enterprise | null> => {
      try {
        let savedEnterprise: Enterprise | null = null;

        await database.write(async () => {
          // Check if enterprise already exists
          const existing = await enterprisesCollection
            .query(Q.where('server_id', config.id))
            .fetch();

          if (existing.length > 0) {
            // Update existing
            savedEnterprise = await existing[0].update((ent) => {
              ent.name = config.name;
              ent.logoUrl = config.logoUrl;
              ent.primaryColor = config.primaryColor;
              ent.customFieldsConfig = config.customFields;
              ent.locationsConfig = config.locations;
              ent.purposesConfig = config.purposes;
              ent.timeZone = config.timeZone;
              ent.dateFormat = config.dateFormat;
              ent.languagePreference = config.languagePreference;
            });
          } else {
            // Create new
            savedEnterprise = await enterprisesCollection.create((ent) => {
              ent.serverId = config.id;
              ent.name = config.name;
              ent.logoUrl = config.logoUrl;
              ent.primaryColor = config.primaryColor;
              ent.customFieldsConfig = config.customFields;
              ent.locationsConfig = config.locations;
              ent.purposesConfig = config.purposes;
              ent.timeZone = config.timeZone;
              ent.dateFormat = config.dateFormat;
              ent.languagePreference = config.languagePreference;
            });
          }
        });

        setEnterprise(savedEnterprise);
        return savedEnterprise;
      } catch (error) {
        console.error('Failed to save enterprise config:', error);
        return null;
      }
    },
    []
  );

  // Refresh config from server
  const refreshFromServer = useCallback(
    async (accessCode: string): Promise<boolean> => {
      try {
        const config = await apiClient.getEnterpriseConfig(accessCode);
        await saveEnterpriseConfig(config);
        return true;
      } catch (error) {
        console.error('Failed to refresh enterprise config:', error);
        return false;
      }
    },
    [saveEnterpriseConfig]
  );

  // Initialize on mount
  useEffect(() => {
    fetchEnterprise();
  }, [fetchEnterprise]);

  // Subscribe to changes
  useEffect(() => {
    if (!enterpriseId) return;

    const subscription = enterprisesCollection
      .query(Q.where('server_id', enterpriseId))
      .observe()
      .subscribe((enterprises) => {
        setEnterprise(enterprises[0] ?? null);
      });

    return () => subscription.unsubscribe();
  }, [enterpriseId]);

  return {
    enterprise,
    loading,
    saveEnterpriseConfig,
    refreshFromServer,
    refresh: fetchEnterprise,
  };
}

/**
 * Hook for getting localized config values
 */
export function useEnterpriseConfig() {
  const { enterprise, loading } = useEnterprise();
  const language = useAuthStore((s) => s.language ?? 'fr');

  const getLocationName = useCallback(
    (locationId: string): string => {
      if (!enterprise) return locationId;
      return enterprise.getLocationName(
        locationId,
        language as 'fr' | 'en'
      );
    },
    [enterprise, language]
  );

  const getPurposeName = useCallback(
    (purposeId: string): string => {
      if (!enterprise) return purposeId;
      return enterprise.getPurposeName(purposeId, language as 'fr' | 'en');
    },
    [enterprise, language]
  );

  const getFieldLabel = useCallback(
    (fieldId: string): string => {
      if (!enterprise) return fieldId;
      return enterprise.getFieldLabel(fieldId, language as 'fr' | 'en');
    },
    [enterprise, language]
  );

  return {
    enterprise,
    loading,
    locations: enterprise?.locationsConfig ?? [],
    purposes: enterprise?.purposesConfig ?? [],
    customFields: enterprise?.customFieldsConfig ?? [],
    getLocationName,
    getPurposeName,
    getFieldLabel,
  };
}
