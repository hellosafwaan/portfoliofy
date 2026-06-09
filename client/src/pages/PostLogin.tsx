import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUserActions } from '@/hooks/useUserActions';

export function PostLogin() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { usernameQuery } = useUserActions();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/', { replace: true });
      return;
    }
    if (usernameQuery.isLoading) return;

    if (usernameQuery.data?.username) {
      navigate(`/${usernameQuery.data.username}`, { replace: true });
    } else {
      navigate('/claim', { replace: true });
    }
  }, [authLoading, user, usernameQuery.isLoading, usernameQuery.data, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-700" />
    </div>
  );
}
