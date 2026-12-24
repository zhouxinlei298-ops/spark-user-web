import { httpClient } from '@sparkzxl/ui-components';

export interface PublicRegistrationPolicy {
  enabled: boolean;
  deliveryAvailable: boolean;
  mode: 'DISABLED' | 'SELF_SERVICE' | 'INVITE_ONLY' | 'APPROVAL_REQUIRED';
  methods: string[];
  termsVersion: string;
  passwordPolicy: {
    minLength: number;
    requireMixedCase: boolean;
  };
}

export interface AuthPageAppearance {
  version: number;
  schemaVersion: string;
  resolvedPage: string;
  tokens: Record<string, string | number>;
  content?: Record<string, Record<string, string>>;
  layout: {
    variant: string;
    background: {
      kind: string;
      preset: string;
      assetUrl?: string | null;
      darkAssetUrl?: string | null;
    };
  };
  slots: Record<
    string,
    Array<{
      component: string;
      variant: string;
      props?: Record<string, unknown>;
    }>
  >;
}

export interface PublicTenantLoginPolicy {
  registrationEnabled: boolean;
  passwordResetEnabled: boolean;
  rememberMeEnabled: boolean;
  rememberMeMaxAgeSeconds?: number;
  enabledLoginMethods: string[];
  passwordPolicy?: {
    minLength: number;
    requireMixedCase: boolean;
  };
  appearance?: AuthPageAppearance;
}

export function getPublicRegistrationPolicy(tenant: string) {
  return httpClient.getNoAuth<PublicRegistrationPolicy>({
    url: `/${encodeURIComponent(tenant)}/registration/policy`,
  });
}

export function getPublicTenantLoginPolicy(tenant: string) {
  return httpClient.getNoAuth<PublicTenantLoginPolicy>({
    url: `/${encodeURIComponent(tenant)}/auth/login/policy`,
  });
}
