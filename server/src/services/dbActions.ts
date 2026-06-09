import sql from '../db';
import { ResumeDataSchema, ResumeSchema, PRIVATE_ROUTES } from '@portfoliofy/shared';
import { z } from 'zod';
import type { Resume, UserProfile } from '@portfoliofy/shared';

const FORBIDDEN_USERNAMES = PRIVATE_ROUTES;

export async function getResume(userId: string): Promise<Resume | undefined> {
  try {
    const [row] = await sql`
      SELECT status, file, file_content as "fileContent", resume_data as "resumeData"
      FROM resumes
      WHERE user_id = ${userId}
    `;

    if (!row) return undefined;

    if (typeof row.resumeData === 'string') {
      try { row.resumeData = JSON.parse(row.resumeData); } catch {}
    }
    if (typeof row.file === 'string') {
      try { row.file = JSON.parse(row.file); } catch {}
    }

    return row as Resume;
  } catch (error) {
    console.error('Error retrieving resume:', error);
    throw new Error('Failed to retrieve resume');
  }
}

export async function storeResume(userId: string, resumeData: Resume): Promise<void> {
  try {
    const validated = ResumeSchema.parse(resumeData);
    const fileJson = validated.file ? JSON.stringify(validated.file) : null;
    const resumeDataJson = validated.resumeData ? JSON.stringify(validated.resumeData) : null;

    await sql`
      INSERT INTO resumes (user_id, status, file, file_content, resume_data)
      VALUES (
        ${userId},
        ${validated.status},
        ${fileJson}::jsonb,
        ${validated.fileContent || null},
        ${resumeDataJson}::jsonb
      )
      ON CONFLICT (user_id) DO UPDATE SET
        status = EXCLUDED.status,
        file = EXCLUDED.file,
        file_content = EXCLUDED.file_content,
        resume_data = EXCLUDED.resume_data,
        updated_at = NOW()
    `;
  } catch (error) {
    if (error instanceof z.ZodError) throw error;
    console.error('Error storing resume:', error);
    throw new Error('Failed to store resume');
  }
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const [row] = await sql`
      SELECT
        id, username, email, name, image,
        custom_image      AS "customImage",
        custom_domain     AS "customDomain",
        created_at        AS "createdAt",
        status_emoji      AS "statusEmoji",
        status_text       AS "statusText",
        status_updated_at AS "statusUpdatedAt"
      FROM users
      WHERE id = ${userId}
    `;
    return row ? (row as unknown as UserProfile) : null;
  } catch {
    return null;
  }
}

export async function getUserById(id: string): Promise<{ id: string } | null> {
  try {
    const [row] = await sql`SELECT id FROM users WHERE id = ${id}`;
    return row ? { id: row.id } : null;
  } catch {
    return null;
  }
}

export async function createUsernameLookup({
  userId,
  username,
  email,
  name,
  image,
}: {
  userId: string;
  username: string;
  email: string | null;
  name: string | null;
  image: string | null;
}): Promise<boolean> {
  if (FORBIDDEN_USERNAMES.includes(username.toLowerCase())) return false;

  try {
    await sql`
      INSERT INTO users (id, username, email, name, image)
      VALUES (${userId}, ${username}, ${email}, ${name}, ${image})
    `;
    return true;
  } catch (error: any) {
    if (error.code === '23505') return false;
    console.error('User creation failed:', error);
    return false;
  }
}

export async function getUsernameById(userId: string): Promise<string | null> {
  try {
    const [row] = await sql`SELECT username FROM users WHERE id = ${userId}`;
    return row?.username ?? null;
  } catch {
    return null;
  }
}

export async function getUserIdByUsername(username: string): Promise<string | null> {
  try {
    const [row] = await sql`SELECT id FROM users WHERE username = ${username}`;
    return row?.id ?? null;
  } catch {
    return null;
  }
}

export async function checkUsernameAvailability(username: string): Promise<{ available: boolean }> {
  if (FORBIDDEN_USERNAMES.includes(username.toLowerCase())) return { available: false };
  const userId = await getUserIdByUsername(username);
  return { available: !userId };
}

export async function updateUsername(userId: string, newUsername: string): Promise<boolean> {
  if (FORBIDDEN_USERNAMES.includes(newUsername.toLowerCase())) return false;

  try {
    const result = await sql`
      UPDATE users SET username = ${newUsername} WHERE id = ${userId}
    `;
    return result.count > 0;
  } catch (error: any) {
    if (error.code === '23505') return false;
    console.error('Username update failed:', error);
    return false;
  }
}

export async function deleteUser(opts: { userId?: string; username?: string }): Promise<boolean> {
  try {
    let result;
    if (opts.userId) {
      result = await sql`DELETE FROM users WHERE id = ${opts.userId}`;
    } else if (opts.username) {
      result = await sql`DELETE FROM users WHERE username = ${opts.username}`;
    } else {
      return false;
    }
    return result.count > 0;
  } catch (error) {
    console.error('User deletion failed:', error);
    return false;
  }
}

export async function setCustomDomain(userId: string, domain: string): Promise<boolean> {
  try {
    await sql`UPDATE users SET custom_domain = ${domain} WHERE id = ${userId}`;
    return true;
  } catch (error) {
    console.error('Failed to set custom domain:', error);
    return false;
  }
}

export async function removeCustomDomain(userId: string): Promise<boolean> {
  try {
    await sql`UPDATE users SET custom_domain = NULL WHERE id = ${userId}`;
    return true;
  } catch (error) {
    console.error('Failed to remove custom domain:', error);
    return false;
  }
}

export async function getCustomDomainByUserId(userId: string): Promise<string | null> {
  try {
    const [row] = await sql`SELECT custom_domain FROM users WHERE id = ${userId}`;
    return row?.customDomain ?? null;
  } catch {
    return null;
  }
}

export async function getUserIdByCustomDomain(domain: string): Promise<string | null> {
  try {
    const [row] = await sql`SELECT id FROM users WHERE custom_domain = ${domain}`;
    return row?.id ?? null;
  } catch {
    return null;
  }
}

export async function getExploreUsers(opts: {
  search?: string;
  sort?: string;
  cursor?: string;
}): Promise<{ users: any[]; nextCursor: string | null }> {
  const { search = '', sort = 'activity', cursor } = opts;
  const searchTerm = `%${search}%`;
  const limit = 20;

  let orderBy = sql`u.status_updated_at DESC`;
  let cursorCondition = sql``;
  let extraFilter = sql`AND u.status_text IS NOT NULL`;

  if (sort === 'new') {
    orderBy = sql`u.created_at DESC`;
    extraFilter = sql``;
    if (cursor) cursorCondition = sql`AND u.created_at < ${cursor}`;
  } else if (sort === 'a-z') {
    orderBy = sql`LOWER(((r.resume_data#>>'{}')::jsonb)->'header'->>'name') ASC`;
    extraFilter = sql``;
    if (cursor) {
      cursorCondition = sql`AND LOWER(((r.resume_data#>>'{}')::jsonb)->'header'->>'name') > ${cursor}`;
    }
  } else if (cursor) {
    cursorCondition = sql`AND u.status_updated_at < ${cursor}`;
  }

  try {
    const rows = await sql`
      SELECT
        u.username,
        u.name,
        u.image,
        u.custom_image,
        ((r.resume_data#>>'{}')::jsonb)->'header'->>'name' as name,
        ((r.resume_data#>>'{}')::jsonb)->'header'->>'shortAbout' as short_about,
        u.status_emoji,
        u.status_text,
        u.status_updated_at,
        r.updated_at,
        u.created_at
      FROM users u
      JOIN resumes r ON r.user_id = u.id
      WHERE r.status = 'live'
        AND (
          u.username ILIKE ${searchTerm}
          OR u.name ILIKE ${searchTerm}
          OR ((r.resume_data#>>'{}')::jsonb)->'header'->>'shortAbout' ILIKE ${searchTerm}
        )
        ${extraFilter}
        ${cursorCondition}
      ORDER BY ${orderBy}
      LIMIT ${limit + 1}
    `;

    const hasNextPage = rows.length > limit;
    const results = hasNextPage ? rows.slice(0, -1) : rows;

    let nextCursor: string | null = null;
    if (hasNextPage) {
      const last = results[results.length - 1];
      if (sort === 'new') {
        nextCursor = last.createdAt;
      } else if (sort === 'a-z') {
        nextCursor = last.name?.toLowerCase() ?? null;
      } else {
        nextCursor = last.statusUpdatedAt;
      }
    }

    return { users: results, nextCursor };
  } catch (error) {
    console.error('Error fetching explore users:', error);
    return { users: [], nextCursor: null };
  }
}
