import { ConvexHttpClient } from 'convex/browser';

// Types for API requests/responses
export interface RegisterDeviceParams {
  enterpriseId: string;
  deviceIdentifier: string;
  deviceName: string;
  deviceLocation: string;
  deviceType: 'phone' | 'tablet';
  accessCode: string;
}

export interface RegisterDeviceResponse {
  deviceId: string;
  authToken: string;
}

export interface ValidateAccessCodeResponse {
  valid: boolean;
  error?: string;
  enterprise?: {
    id: string;
    name: string;
    logoUrl?: string;
    primaryColor?: string;
  };
  config?: {
    customFields: CustomFieldConfig[];
    locations: LocationConfig[];
    purposes: PurposeConfig[];
    enabledFieldsConfig?: {
      phone: boolean;
      purpose: boolean;
      floor?: boolean;
      personVisited?: boolean;
      company?: boolean;
    };
    theme?: any;
    timeZone?: string;
    dateFormat?: string;
    languagePreference?: string;
  };
}

export interface EnterpriseConfigResponse {
  id: string;
  name: string;
  logoUrl?: string;
  primaryColor?: string;
  customFields: CustomFieldConfig[];
  locations: LocationConfig[];
  purposes: PurposeConfig[];
  enabledFieldsConfig?: {
    phone: boolean;
    purpose: boolean;
    floor?: boolean;
    personVisited?: boolean;
    company?: boolean;
  };
  timeZone: string;
  dateFormat: string;
  languagePreference: string;
}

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
  color?: string;
  active?: boolean;
}

export interface BatchCreateVisitorParams {
  enterpriseId: string;
  deviceId: string;
  visitors: VisitorCreatePayload[];
}

export interface VisitorCreatePayload {
  localId: string;
  visitorName: string;
  phone: string;
  purpose: string;
  floor?: number;
  personVisited?: string;
  company?: string;
  entryTime: string;
  entryDate: string;
  deviceName: string;
  deviceLocation: string;
  customData?: Record<string, unknown>;
}

export interface BatchCreateResponse {
  successful: Array<{ localId: string; serverId: string }>;
  failed: Array<{ localId: string; error: string }>;
}

export interface HeartbeatParams {
  deviceId: string;
  pendingEntriesCount: number;
  lastSyncAt?: number;
}

const CONVEX_URL = process.env.EXPO_PUBLIC_CONVEX_URL;

if (!CONVEX_URL) {
  console.warn('EXPO_PUBLIC_CONVEX_URL not set, API calls will fail');
}

/**
 * Mobile API client for communicating with Convex backend.
 * Handles authentication, visitor sync, and device management.
 */
class MobileApiClient {
  private client: ConvexHttpClient | null = null;

  private getClient(): ConvexHttpClient {
    if (!this.client) {
      if (!CONVEX_URL) {
        throw new Error('EXPO_PUBLIC_CONVEX_URL environment variable not set');
      }
      this.client = new ConvexHttpClient(CONVEX_URL);
    }
    return this.client;
  }

  /**
   * Set authentication token for subsequent requests
   */
  setAuth(token: string) {
    this.getClient().setAuth(token);
  }

  /**
   * Clear authentication
   */
  clearAuth() {
    this.client?.clearAuth();
  }

  /**
   * Validate an access code and get enterprise configuration
   */
  async validateAccessCode(code: string): Promise<ValidateAccessCodeResponse> {
    try {
      const result = await this.getClient().mutation(
        'accessCodes:validate' as any,
        { code }
      );
      return result as ValidateAccessCodeResponse;
    } catch (error) {
      console.error('Failed to validate access code:', error);
      throw error;
    }
  }

  /**
   * Get enterprise configuration by access code
   */
  async getEnterpriseConfig(code: string): Promise<EnterpriseConfigResponse> {
    try {
      const result = await this.getClient().query(
        'accessCodes:getByCode' as any,
        { code }
      );
      return result as EnterpriseConfigResponse;
    } catch (error) {
      console.error('Failed to get enterprise config:', error);
      throw error;
    }
  }

  /**
   * Register a new device for an enterprise
   */
  async registerDevice(
    params: RegisterDeviceParams
  ): Promise<RegisterDeviceResponse> {
    try {
      const result = await this.getClient().mutation(
        'devices:register' as any,
        params
      );
      return result as RegisterDeviceResponse;
    } catch (error) {
      console.error('Failed to register device:', error);
      throw error;
    }
  }

  /**
   * Batch create visitors (sync pending entries)
   * Note: Device auth is handled server-side via deviceId verification,
   * not JWT tokens, so we don't call setAuth() here.
   */
  async batchCreateVisitors(
    params: BatchCreateVisitorParams
  ): Promise<BatchCreateResponse> {
    // Don't use setAuth - device auth is verified by deviceId on server
    this.clearAuth();

    try {
      const result = await this.getClient().mutation(
        'visitors:batchCreate' as any,
        params
      );
      return result as BatchCreateResponse;
    } catch (error) {
      console.error('Failed to batch create visitors:', error);
      throw error;
    }
  }

  /**
   * Create a single visitor entry
   * Note: Device auth is verified server-side via deviceId.
   */
  async createVisitor(
    params: VisitorCreatePayload & { enterpriseId: string; deviceId: string }
  ): Promise<{ serverId: string }> {
    // Don't use setAuth - device auth is verified by deviceId on server
    this.clearAuth();

    try {
      const result = await this.getClient().mutation(
        'visitors:create' as any,
        params
      );
      return result as { serverId: string };
    } catch (error) {
      console.error('Failed to create visitor:', error);
      throw error;
    }
  }

  /**
   * Get enterprise config for a registered device (for config sync)
   * Allows refreshing config (fields, purposes, enabledFields) without re-onboarding
   */
  async getConfigForDevice(
    enterpriseId: string,
    deviceId: string
  ): Promise<EnterpriseConfigResponse> {
    this.clearAuth();

    try {
      const result = await this.getClient().query(
        'devices:getConfigForDevice' as any,
        { enterpriseId, deviceId }
      );
      return result as EnterpriseConfigResponse;
    } catch (error) {
      console.error('Failed to fetch config for device:', error);
      throw error;
    }
  }

  /**
   * Send device heartbeat to update status
   * Note: Device auth is verified server-side via deviceId.
   */
  async heartbeat(params: HeartbeatParams): Promise<void> {
    // Don't use setAuth - device auth is verified by deviceId on server
    this.clearAuth();

    try {
      await this.getClient().mutation('devices:heartbeat' as any, {
        id: params.deviceId,
        pendingEntriesCount: params.pendingEntriesCount,
        lastSyncAt: params.lastSyncAt,
      });
    } catch (error) {
      console.error('Failed to send heartbeat:', error);
      // Don't throw - heartbeat failures should not break the app
    }
  }
}

export const apiClient = new MobileApiClient();
