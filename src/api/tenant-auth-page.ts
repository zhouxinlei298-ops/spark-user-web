import { httpClient } from '@sparkzxl/ui-components';
import type { AuthPageAppearance } from '@/api/public-auth';

export type AuthPageLayout = 'CENTERED' | 'SPLIT' | 'MINIMAL' | 'COMPACT' | 'SHOWCASE' | 'PORTAL_FORM';
export type AuthPageBackgroundPreset = 'CALM_BLUE' | 'AURORA' | 'GRAPHITE' | 'SUNRISE' | 'MIDNIGHT' | 'PORTAL_BLUE';

export interface AuthPageSlotItem {
  component: string;
  variant: string;
  props?: Record<string, string>;
  locked?: boolean;
}

export interface AuthPageTokens {
  primaryColor: string;
  accentColor: string;
  surfaceAlpha: number;
  radius: 'SMALL' | 'MEDIUM' | 'LARGE';
  density: 'COMFORTABLE' | 'COMPACT';
  typography: 'SYSTEM' | 'MODERN';
  [key: string]: string | number;
}

export interface AuthPageLayoutConfig {
  variant: AuthPageLayout;
  background: { kind: 'PRESET' | 'ASSET'; preset: AuthPageBackgroundPreset; assetId?: number };
}

export interface AuthPageContent {
  'zh-CN': Record<string, string>;
  'en-US': Record<string, string>;
}

export interface AuthPageOverride {
  tokens?: Partial<AuthPageTokens>;
  layout?: AuthPageLayoutConfig;
  content?: Record<string, Record<string, string>>;
  slots?: Record<string, AuthPageSlotItem[]>;
}

export interface AuthPageDraft {
  schemaVersion: string;
  base: {
    displayName: string;
    logoAssetId?: number;
    tokens: AuthPageTokens;
    layout: AuthPageLayoutConfig;
    content: AuthPageContent;
    slots: Record<string, AuthPageSlotItem[]>;
  };
  pages?: Record<string, AuthPageOverride>;
}

export interface AuthPageCapability {
  schemaVersion: string;
  schema: {
    type: 'object';
    additionalProperties: false;
    required?: string[];
    properties: Record<string, unknown>;
  };
  defaults: AuthPageDraft;
  layouts: AuthPageLayout[];
  backgrounds: AuthPageBackgroundPreset[];
  limits: Record<string, number>;
  components: Array<{
    slot: string;
    component: string;
    variants: string[];
    tenantConfigurable: boolean;
    locked: boolean;
    allowedProps?: string[];
  }>;
}

export interface TenantAuthPageProfile {
  schemaVersion: string;
  status: 'DRAFT' | 'PUBLISHED' | 'DISABLED';
  draft: AuthPageDraft;
  publishedVersion?: number | null;
  version?: number | null;
}

export interface TenantAuthPageRevision {
  version: number;
  schemaVersion: string;
  snapshot: AuthPageDraft;
  publishedBy?: number | null;
  publishedAt?: string;
}

export function getAuthPageCapabilities() {
  return httpClient.get<AuthPageCapability>({ url: '/admin/tenant/auth-page-schema' });
}

export function getTenantAuthPageProfile() {
  return httpClient.get<TenantAuthPageProfile>({ url: '/admin/tenant/auth-page-profile' });
}

export function previewTenantAuthPage(page: string) {
  return httpClient.get<AuthPageAppearance>({
    url: `/admin/tenant/auth-page-profile/preview/${encodeURIComponent(page)}`,
  });
}

export function saveTenantAuthPageDraft(data: AuthPageDraft) {
  return httpClient.put<TenantAuthPageProfile>({ url: '/admin/tenant/auth-page-profile', data });
}

export function publishTenantAuthPage() {
  return httpClient.post<TenantAuthPageRevision>({ url: '/admin/tenant/auth-page-profile/publish' });
}

export function resetTenantAuthPage() {
  return httpClient.post<TenantAuthPageRevision>({ url: '/admin/tenant/auth-page-profile/reset' });
}

export function uploadTenantAuthPageAsset(type: 'LOGO' | 'BACKGROUND', file: File) {
  const data = new FormData();
  data.append('type', type);
  data.append('file', file);
  return httpClient.post<{ assetId: number }>({
    url: '/admin/tenant/auth-page-assets',
    data,
  });
}

export function getTenantAuthPageRevisions() {
  return httpClient.get<TenantAuthPageRevision[]>({ url: '/admin/tenant/auth-page-profile/revisions' });
}

export function rollbackTenantAuthPage(version: number) {
  return httpClient.post<TenantAuthPageProfile>({
    url: `/admin/tenant/auth-page-profile/revisions/${version}/rollback`,
  });
}
