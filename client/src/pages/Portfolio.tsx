import { useParams, Link, Navigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '@/hooks/useAuth';
import { stripHtml } from '@/lib/utils';
import type { PortfolioData } from '@portfoliofy/shared';
import { LiveResumeWrapper } from './portfolio/LiveResumeWrapper';
import { PrintResumeWrapper } from './portfolio/PrintResumeWrapper';
import { EditProfileDialog } from './portfolio/editing/EditProfileDialog';
import { Button } from '@/components/ui/button';

function OwnerSetupState({ username }: { username: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-12">
      <div className="w-full max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-semibold text-content-primary">
          Welcome to Portfoliofy! 👋
        </h1>
        <p className="text-sm text-content-muted">
          Your profile is ready at{' '}
          <span className="font-medium text-content-primary">
            portfoliofy.me/{username}
          </span>
          . Click the{' '}
          <span className="font-medium text-content-primary">pencil button</span>{' '}
          at the bottom-left to start building your portfolio.
        </p>
        <div className="pt-2">
          <Link to={`/${username}`}>
            <Button className="bg-action-primary text-action-foreground hover:bg-action-primary/90">
              Go to my profile
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? '';

async function fetchPortfolio(username: string): Promise<PortfolioData> {
  const res = await fetch(`/api/portfolio/${username}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to fetch portfolio');
  return res.json();
}

function UsernameAvailable({ username }: { username: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-white to-gray-50 px-4 py-8 md:py-12">
      <div className="w-full max-w-4xl space-y-6 text-center md:space-y-8">
        <div className="space-y-3 md:space-y-4">
          <div className="inline-block">
            <div className="rounded-lg bg-green-100 px-3 py-1.5 text-xs font-medium text-green-800 md:px-4 md:py-2 md:text-sm">
              Available
            </div>
          </div>
          <h1 className="break-all text-xl font-bold sm:text-2xl md:text-3xl lg:text-4xl">
            <span className="text-gray-500">portfoliofy.me/</span>
            <span className="text-gray-900">{username}</span>
          </h1>
          <p className="px-4 text-base text-gray-600 sm:text-lg md:text-xl">
            This username is available! Claim it now and create your professional portfolio.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-2 md:grid-cols-3 md:gap-4 md:py-8">
          {[
            { icon: '⚡', title: 'Quick Setup', desc: 'Upload your resume and go live in minutes' },
            { icon: '🎨', title: 'Beautiful Design', desc: 'Professional portfolio that stands out' },
            { icon: '🔗', title: 'Your Domain', desc: `portfoliofy.me/${username}` },
          ].map((f) => (
            <div key={f.title} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md md:p-6">
              <div className="mb-2 text-2xl md:text-3xl">{f.icon}</div>
              <h3 className="mb-1 text-sm font-semibold md:text-base">{f.title}</h3>
              <p className="break-all text-xs text-gray-600 md:text-sm">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-stretch justify-center gap-3 px-4 sm:flex-row sm:items-center md:gap-4">
          <Link to="/claim" className="w-full sm:w-auto">
            <Button size="lg" className="w-full bg-design-black px-6 py-5 text-base text-white hover:bg-design-black/95 sm:w-auto md:px-8 md:py-6 md:text-lg">
              Claim Handle Now
            </Button>
          </Link>
        </div>

        <div className="pt-4 md:pt-8">
          <Link to="/" className="text-xs text-gray-600 underline hover:text-gray-900 md:text-sm">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Portfolio() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['portfolio', username],
    queryFn: () => fetchPortfolio(username!),
    enabled: !!username,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-700" />
      </div>
    );
  }

  if (!data?.userProfile) {
    return <UsernameAvailable username={username ?? ''} />;
  }

  const { resume, userProfile, isOwner } = data;

  if (!resume?.resumeData || resume.status !== 'live') {
    if (isOwner) {
      return <OwnerSetupState username={username!} />;
    }
    return <Navigate to={`/?idNotFound=${userProfile.id}`} replace />;
  }

  const { resumeData } = resume;
  const name = resumeData.header.name;
  const plainSummary = stripHtml(resumeData.summary);
  const profilePicture = userProfile.customImage ?? userProfile.image ?? undefined;

  const typography = resumeData.design?.typography ?? 'sans';
  const theme = resumeData.design?.theme ?? 'default';
  const fontClass = typography === 'serif' ? 'font-serif' : typography === 'mono' ? 'font-mono' : 'font-sans';
  const themeClass = `theme-${theme}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    image: profilePicture,
    jobTitle: resumeData.header.shortAbout,
    description: plainSummary,
    email: resumeData.contacts?.find((c: any) => c.platform.toLowerCase() === 'email')?.link,
    url: `https://portfoliofy.me/${username}`,
    skills: resumeData.header.skills,
  };

  return (
    <>
      <Helmet>
        <title>{name}</title>
        <meta name="description" content={plainSummary} />
        <meta property="og:title" content={name} />
        <meta property="og:description" content={plainSummary} />
        <meta property="og:image" content={`${SERVER_URL}/og/${username}`} />
        <meta property="og:type" content="profile" />
      </Helmet>

      <div className={`flex min-h-screen flex-col bg-theme-bg ${fontClass} ${themeClass}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <div className="flex flex-1 flex-col print:hidden">
          {isOwner && resumeData && (
            <EditProfileDialog
              resume={resumeData}
              username={username!}
              picture={profilePicture}
              onSaved={() => queryClient.invalidateQueries({ queryKey: ['portfolio', username] })}
            />
          )}

          <LiveResumeWrapper
            initialResume={resumeData}
            profilePicture={profilePicture}
            isOwner={isOwner}
            userProfile={userProfile}
          />
          {/* <div className="mb-4 mt-8 text-center print:hidden">
            <Link to={`/?ref=${username}`} className="text-sm text-theme-secondary">
              Made by{' '}
              <span className="text-theme-primary underline underline-offset-2 transition-colors hover:text-theme-accent">
                Portfoliofy
              </span>
            </Link>
          </div> */}
        </div>

        <PrintResumeWrapper resume={resumeData} />
      </div>
    </>
  );
}
