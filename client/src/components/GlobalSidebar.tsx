import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth, useLogout } from '@/hooks/useAuth';
import { useUserActions } from '@/hooks/useUserActions';
import { AuthDialog } from './AuthDialog';
import { ExploreSidebar } from './ExploreSidebar';
import { toast } from 'sonner';

export function GlobalSidebar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const logout = useLogout();
  const { usernameQuery, resumeQuery } = useUserActions();
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [isExploreMode, setIsExploreMode] = useState(false);

  useEffect(() => {
    const handleToggle = () => setIsExploreMode((prev) => !prev);
    window.addEventListener('toggleExploreMode', handleToggle);
    return () => window.removeEventListener('toggleExploreMode', handleToggle as EventListener);
  }, []);

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setAuthDialogOpen(true);
  };

  const displayName =
    resumeQuery.data?.resume?.resumeData?.header?.name || user?.name;

  if (isExploreMode) {
    return <ExploreSidebar onClose={() => setIsExploreMode(false)} />;
  }

  return (
    <>
      <div className="flex h-full w-[260px] flex-col border-r border-border-strong bg-surface-1 px-4 py-6">
        <div className="mt-2 flex-1">
          <div
            onClick={() => setIsExploreMode(true)}
            className="flex h-10 cursor-pointer items-center justify-between rounded-full bg-surface-2 px-4 transition-all hover:bg-surface-3"
          >
            <span className="text-[14px] text-content-muted">Explore</span>
            <span className="font-sans text-[12px] not-italic tracking-[0.2em] text-content-muted dark:text-content-muted">⌘⇧E</span>
          </div>
        </div>

        <div className="mt-auto flex flex-col pb-4">
          {user ? (
            <div className="flex flex-col gap-4 pl-1">
              <div className="mb-3 pl-4">
                <div className="text-[14px] text-content-primary">{displayName}</div>
                <div className="mt-1 text-[13px] text-content-muted">
                  Not you?{' '}
                  <button
                    onClick={logout}
                    className="text-[#b3b3b3] hover:underline"
                  >
                    Logout
                  </button>
                </div>
              </div>

              {usernameQuery.data?.username && (
                <Link
                  to={`/${usernameQuery.data.username}`}
                  className="group flex w-fit items-center gap-3"
                >
                  <div
                    className={`h-1 w-1 rounded-full ${pathname === `/${usernameQuery.data.username}` ? 'bg-action-primary' : 'bg-transparent'}`}
                  />
                  <span className="text-[14px] text-content-secondary underline-offset-4 group-hover:underline">
                    Profile
                  </span>
                </Link>
              )}

              <Link to="/" className="group flex w-fit items-center gap-3">
                <div
                  className={`h-1 w-1 rounded-full ${pathname === '/' || pathname === '/about' ? 'bg-action-primary' : 'bg-transparent'}`}
                />
                <span className="text-[14px] text-content-secondary underline-offset-4 group-hover:underline">
                  About
                </span>
              </Link>

              {usernameQuery.data?.username && (
                <div className="mt-2 pt-6">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `portfoliofy.me/${usernameQuery.data.username}`,
                      );
                      toast.success('Copied to clipboard');
                    }}
                    className="pl-4 text-left text-[14px] text-content-muted transition-colors hover:text-content-secondary dark:hover:text-gray-300"
                  >
                    portfoliofy.me/{usernameQuery.data.username}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Link to="/" className="group flex w-fit items-center gap-3">
                <div
                  className={`h-1 w-1 rounded-full ${pathname === '/' || pathname === '/about' ? 'bg-action-primary' : 'bg-transparent'}`}
                />
                <span className="text-[14px] text-content-secondary underline-offset-4 group-hover:underline">
                  About
                </span>
              </Link>
              <div className="pt-1">
                <button
                  onClick={() => openAuth('login')}
                  className="group flex w-fit items-center gap-3 text-left"
                >
                  <div className="h-1 w-1 rounded-full bg-transparent" />
                  <span className="text-[14px] text-content-secondary underline-offset-4 group-hover:underline">
                    Login
                  </span>
                </button>
              </div>
              <div className="pl-2 pt-3">
                <button
                  onClick={() => openAuth('signup')}
                  className="h-[32px] w-[130px] rounded-[8px] border border-border-strong bg-surface-1 text-[14px] font-medium text-content-primary transition-all active:bg-surface-2"
                >
                  Create a profile
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <AuthDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen} mode={authMode} />
    </>
  );
}
