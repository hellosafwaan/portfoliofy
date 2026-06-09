import { Router } from 'express';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { requireAuth } from '../middleware/auth';
import { config } from '../config';
import type { SessionUser } from './auth';

const s3 = new S3Client({
  region: config.S3_UPLOAD_REGION,
  credentials: {
    accessKeyId: config.S3_UPLOAD_KEY,
    secretAccessKey: config.S3_UPLOAD_SECRET,
  },
});

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.post('/s3-presign', requireAuth, async (req, res, next) => {
  try {
    const { filename, contentType } = req.body as {
      filename: string;
      contentType: string;
    };

    if (!filename || !contentType) {
      res.status(400).json({ error: 'filename and contentType are required' });
      return;
    }

    const userId = (req.user as SessionUser).id;
    const key = `uploads/${userId}/${Date.now()}-${filename}`;

    const command = new PutObjectCommand({
      Bucket: config.S3_BUCKET,
      Key: key,
      ContentType: contentType,
    });

    const url = await getSignedUrl(s3, command, { expiresIn: 120 });
    const fileUrl = config.CDN_URL ? `${config.CDN_URL}/${key}` : url;

    res.json({ url, key, bucket: config.S3_BUCKET, fileUrl });
  } catch (err) {
    next(err);
  }
});

export default router;
