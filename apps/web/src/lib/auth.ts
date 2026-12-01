import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, setCsrf } from './api';
import type { Me } from './types';

export function useMe() {
  return useQuery<Me | null>({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await api<Me>('/auth/me');
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 60_000,
  });
}

/** مدیر ارشد سامانه همهٔ اختیارات مدیر دانشگاه را هم دارد. */
export const isAdmin = (roles: readonly string[] | undefined) => !!roles && (roles.includes('university_admin') || roles.includes('super_admin'));

export function useLogout() {
  const qc = useQueryClient();
  return async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setCsrf(null);
    qc.clear();
    localStorage.removeItem('actingTenantId');
    window.location.assign('/login');
  };
}
