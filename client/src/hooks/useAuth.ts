import { useQuery, useQueryClient } from '@tanstack/react-query';

export interface AuthUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

async function fetchMe(): Promise<AuthUser | null> {
  const res = await fetch('/auth/me', { credentials: 'include' });
  if (res.status === 401) return null;
  const data = await res.json();
  return data.user ?? null;
}

export function useAuth() {
  const { data: user, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: fetchMe,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return { user: user ?? null, isLoading };
}

export function useLogout() {
  const queryClient = useQueryClient();
  return async () => {
    await fetch('/auth/logout', { method: 'POST', credentials: 'include' });
    queryClient.setQueryData(['auth', 'me'], null);
    queryClient.clear();
    window.location.href = '/';
  };
}
