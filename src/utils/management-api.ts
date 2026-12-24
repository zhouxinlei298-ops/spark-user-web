const ADMIN_API_PREFIX = '/admin/';
const SELF_SERVICE_PREFIX = '/me/';
const MANAGEMENT_BFF_PREFIX = '/bff';

/**
 * Rewrites Administration API paths to the management BFF route and
 * self-service paths (A-24, `/me/**`) to the BFF self-service route.
 *
 * Public OAuth interaction and tenant registration URLs intentionally remain
 * unchanged; they are owned by the authorization server, not the management BFF.
 */
export function toManagementApiUrl(url: string): string {
  if (url.startsWith(SELF_SERVICE_PREFIX)) {
    return `${MANAGEMENT_BFF_PREFIX}${url}`;
  }
  if (!url.startsWith(ADMIN_API_PREFIX)) {
    return url;
  }
  return `${MANAGEMENT_BFF_PREFIX}${url}`;
}

export function isManagementBffRoute(url: string): boolean {
  return url === '/bff' || url.startsWith('/bff/');
}
