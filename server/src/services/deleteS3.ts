import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { config } from '../config';

const s3Client = new S3Client({
  region: config.S3_UPLOAD_REGION,
  credentials: {
    accessKeyId: config.S3_UPLOAD_KEY,
    secretAccessKey: config.S3_UPLOAD_SECRET,
  },
});

export async function deleteS3File({ bucket, key }: { bucket: string; key: string }): Promise<void> {
  await s3Client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
