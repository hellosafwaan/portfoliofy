export interface S3UploadResult {
  url: string;
  key: string;
  bucket: string;
  fileUrl: string;
}

export function useS3Upload() {
  const uploadToS3 = async (file: File): Promise<S3UploadResult> => {
    const presignRes = await fetch('/api/s3-presign', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, contentType: file.type }),
    });

    if (!presignRes.ok) {
      throw new Error('Failed to get upload URL');
    }

    const { url, key, bucket, fileUrl } = await presignRes.json();

    const uploadRes = await fetch(url, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
    });

    if (!uploadRes.ok) {
      throw new Error('Failed to upload file to S3');
    }

    return { url, key, bucket, fileUrl };
  };

  return { uploadToS3 };
}
