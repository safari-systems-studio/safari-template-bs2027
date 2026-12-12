import payload from './payload.json';

/** build/preview 时由外壳写入；Astro 组件只读这一处 */
export interface SitePayload {
  company: Record<string, any>;
  destinations: { data: Record<string, any> }[];
  journeys: { data: Record<string, any> }[];
  values: Record<string, any>;
}

export const site: SitePayload = payload as SitePayload;

export function getCompany(): Record<string, any> {
  return site.company ?? {};
}

export function getDestinations(): { data: Record<string, any> }[] {
  return site.destinations ?? [];
}

export function getJourneys(): { data: Record<string, any> }[] {
  return site.journeys ?? [];
}

export function value(key: string, fallback = ''): string {
  const v = site.values?.[key];
  return v === undefined || v === null ? fallback : String(v);
}
