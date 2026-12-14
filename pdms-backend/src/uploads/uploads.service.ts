import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface UploadedMemoryFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface UploadResult {
  url: string;
  filename: string;
  category: string;
  mimeType: string;
  size: number;
  storage: 'local' | 'remote';
}

const ALLOWED_CATEGORIES = new Set(['kyc', 'pod', 'general']);
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);

  constructor(private readonly configService: ConfigService) {}

  async storeFile(
    file: UploadedMemoryFile | undefined,
    category = 'general',
  ): Promise<UploadResult> {
    if (!file || !file.buffer) {
      throw new BadRequestException('File is required');
    }

    const normalizedCategory = String(category || 'general').toLowerCase();
    if (!ALLOWED_CATEGORIES.has(normalizedCategory)) {
      throw new BadRequestException('Invalid upload category. Use kyc, pod, or general.');
    }

    const ext = ALLOWED_MIME_EXT[file.mimetype];
    if (!ext) {
      throw new BadRequestException(
        'Unsupported file type. Allowed types: JPEG, PNG, WEBP, PDF.',
      );
    }

    const filename = `${crypto.randomUUID()}${ext}`;
    const driver = (this.configService.get<string>('STORAGE_DRIVER', 'local') || 'local').toLowerCase();
    const remoteWebhook = this.configService.get<string>('STORAGE_WEBHOOK_URL');

    if (driver === 'remote') {
      if (!remoteWebhook) {
        throw new BadRequestException('Remote object storage endpoint is not configured');
      }
      const res = await fetch(remoteWebhook, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.configService.get<string>('STORAGE_WEBHOOK_SECRET')
            ? { Authorization: `Bearer ${this.configService.get<string>('STORAGE_WEBHOOK_SECRET')}` }
            : {}),
        },
        body: JSON.stringify({
          category: normalizedCategory,
          filename,
          mimeType: file.mimetype,
          dataBase64: file.buffer.toString('base64'),
        }),
      });
      if (!res.ok) {
        throw new BadRequestException(`Remote storage upload failed (${res.status})`);
      }
      const json = (await res.json().catch(() => ({}))) as any;
      const publicBase = this.configService.get<string>('STORAGE_PUBLIC_BASE_URL', '');
      const remoteUrl =
        json.url ||
        (publicBase
          ? `${publicBase.replace(/\/$/, '')}/${normalizedCategory}/${filename}`
          : `/uploads/${normalizedCategory}/${filename}`);

      return {
        url: remoteUrl,
        filename,
        category: normalizedCategory,
        mimeType: file.mimetype,
        size: file.size,
        storage: 'remote',
      };
    }

    if (this.configService.get<string>('NODE_ENV') === 'production' && !this.configService.get<string>('UPLOAD_DIR')) {
      this.logger.warn(
        'Using ephemeral ./uploads local disk in production; configure persistent UPLOAD_DIR or STORAGE_DRIVER=remote.',
      );
    }

    const uploadRoot = path.resolve(
      this.configService.get<string>('UPLOAD_DIR') || path.join(process.cwd(), 'uploads'),
    );
    const targetDir = path.join(uploadRoot, normalizedCategory);
    await fs.promises.mkdir(targetDir, { recursive: true });

    const fullPath = path.join(targetDir, filename);
    await fs.promises.writeFile(fullPath, file.buffer);

    return {
      url: `/uploads/${normalizedCategory}/${filename}`,
      filename,
      category: normalizedCategory,
      mimeType: file.mimetype,
      size: file.size,
      storage: 'local',
    };
  }
}
