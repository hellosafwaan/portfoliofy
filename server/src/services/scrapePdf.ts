import { pdfToText } from 'pdf-ts';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { config } from '../config';

const s3Client = new S3Client({
  region: config.S3_UPLOAD_REGION,
  credentials: {
    accessKeyId: config.S3_UPLOAD_KEY,
    secretAccessKey: config.S3_UPLOAD_SECRET,
  },
});

export async function scrapePdfContent(pdfUrl: string): Promise<string> {
  const url = new URL(pdfUrl);
  const bucket = url.hostname.split('.')[0];
  const key = decodeURIComponent(url.pathname.slice(1));

  const response = await s3Client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const arrayBuffer = await response.Body?.transformToByteArray();

  if (!arrayBuffer) throw new Error('Failed to read PDF content');

  const buffer = Buffer.from(arrayBuffer);
  return pdfToText(buffer);
}
