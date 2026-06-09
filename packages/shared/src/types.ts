import { z } from 'zod';
import { ResumeDataSchema } from './resume';

const FileSchema = z.object({
  name: z.string(),
  url: z.string().nullish(),
  size: z.number(),
  bucket: z.string(),
  key: z.string(),
});

export const ResumeSchema = z.object({
  status: z.enum(['live', 'draft']).default('draft'),
  file: FileSchema.nullish(),
  fileContent: z.string().nullish(),
  resumeData: ResumeDataSchema.nullish(),
});

export type ResumeData = z.infer<typeof ResumeDataSchema>;
export type Resume = z.infer<typeof ResumeSchema>;

export interface UserProfile {
  id: string;
  username: string;
  email: string | null;
  name: string | null;
  image: string | null;
  customImage: string | null;
  customDomain: string | null;
  createdAt: string;
  statusEmoji?: string | null;
  statusText?: string | null;
  statusUpdatedAt?: string | null;
}

export interface ExploreUser {
  username: string;
  name: string | null;
  image: string | null;
  customImage: string | null;
  shortAbout: string | null;
  statusEmoji: string | null;
  statusText: string | null;
  statusUpdatedAt: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface PortfolioData {
  resume: Resume | null;
  userProfile: UserProfile | null;
  isOwner: boolean;
}

export const PRIVATE_ROUTES = ['preview', 'api', 'upload', 'pdf', 'claim'];
