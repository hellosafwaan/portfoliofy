import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useS3Upload } from './useS3Upload';
import { ResumeDataSchema } from '@portfoliofy/shared';
import type { Resume, ResumeData } from '@portfoliofy/shared';

type PublishStatus = 'live' | 'draft';

const fetchResume = async (): Promise<{ resume: Resume | null }> => {
  const res = await fetch('/api/resume', { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to fetch resume');
  return res.json();
};

const fetchUsername = async (): Promise<{ username: string | null }> => {
  const res = await fetch('/api/username', { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to fetch username');
  return res.json();
};

const checkUsernameAvailability = async (username: string): Promise<{ available: boolean }> => {
  const res = await fetch(`/api/check-username?username=${encodeURIComponent(username)}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Failed to check username');
  return res.json();
};

const updateResume = async (resume: Resume): Promise<void> => {
  const res = await fetch('/api/resume', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(resume),
  });
  if (!res.ok) throw new Error('Failed to save resume');
};

const updateUsername = async (username: string): Promise<void> => {
  const res = await fetch('/api/username', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  if (!res.ok) throw new Error('Username already taken or invalid');
};

export function useUserActions() {
  const queryClient = useQueryClient();
  const { uploadToS3 } = useS3Upload();

  const resumeQuery = useQuery({ queryKey: ['resume'], queryFn: fetchResume });
  const usernameQuery = useQuery({ queryKey: ['username'], queryFn: fetchUsername });

  const uploadResumeMutation = useMutation({
    mutationFn: async (file: File) => {
      const result = await uploadToS3(file);
      const newResume: Resume = {
        file: { name: file.name, url: result.fileUrl, size: file.size, bucket: result.bucket, key: result.key },
        resumeData: null,
        status: 'draft',
      };
      await updateResume(newResume);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resume'] }),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (status: PublishStatus) => {
      const resume = resumeQuery.data?.resume;
      if (!resume) return;
      await updateResume({ ...resume, status });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resume'] }),
  });

  const updateUsernameMutation = useMutation({
    mutationFn: updateUsername,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['username'] }),
    throwOnError: false,
  });

  const checkUsernameMutation = useMutation({
    mutationFn: checkUsernameAvailability,
  });

  const saveResumeDataMutation = useMutation({
    mutationFn: async (resumeData: ResumeData) => {
      ResumeDataSchema.parse(resumeData);
      const resume = resumeQuery.data?.resume;
      if (!resume) throw new Error('No resume found');
      await updateResume({ ...resume, resumeData });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resume'] }),
  });

  return {
    resumeQuery,
    usernameQuery,
    uploadResumeMutation,
    toggleStatusMutation,
    updateUsernameMutation,
    checkUsernameMutation,
    saveResumeDataMutation,
  };
}
