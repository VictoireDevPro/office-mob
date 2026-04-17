export { apiClient } from './client';
export type {
  RegisterDeviceParams,
  RegisterDeviceResponse,
  ValidateAccessCodeResponse,
  EnterpriseConfigResponse,
  CustomFieldConfig,
  LocationConfig,
  PurposeConfig,
  BatchCreateVisitorParams,
  VisitorCreatePayload,
  BatchCreateResponse,
  HeartbeatParams,
} from './client';

export {
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  getDeviceId,
  setDeviceId,
  getEnterpriseId,
  setEnterpriseId,
  clearAllAuthData,
  isAuthenticated,
} from './auth';
