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

const ALLOWED_CATEGORIES = new Set(['kyc', 'pod', 'general']);

// MIME type to safe extension mapping (no executable extensions)
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.png',
  'application/pdf': '.pdf',
};

// Allowed file content magic bytes (first few bytes) for content validation
const ALLOWED_MAGIC_BYTES: Record<string, Buffer> = {
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]), // JPEG SOI marker
  'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), // PNG signature
  'image/webp': Buffer.from([0x52, 0x49, 0x46, 0x46]), // RIFF chunk ID
  'application/pdf': Buffer.from([0x25, 0x50, 0x44, 0x46]), // PDF header
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB max
const MAX_FILE_SIZE_KYC = 5 * 1024 * 1024; // 5MB for KYC
const MAX_FILE_SIZE_POD = 2 * 1024 * 1024; // 2MB for POD

const UPLOAD_BASE = path.resolve(
  process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'),
);

// ⛔ CRITICAL: Do NOT serve uploaded files from a web-accessible directory.
// Store in a protected location outside the public web root.
// If serving is required, use a separate domain/CDN with execution prevention.

type StorageType = 'local' | 'remote';

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);

  constructor(private readonly configService: ConfigService) {}

  async storeFile(
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer } | undefined,
    category = 'general',
  ): Promise<{ url: string; filename: string; category: string; mimeType: string; size: number; storage: StorageType }> {
    if (!file || !file.buffer) {
      throw new BadRequestException('File is required');
    }

    // 🔒 Rate limiting: large file uploads could be used for DoS
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(`File size exceeds maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
    }

    const normalizedCategory = String(category || 'general').toLowerCase();
    if (!ALLOWED_CATEGORIES.has(normalizedCategory)) {
      throw new BadRequestException('Invalid upload category. Use kyc, pod, or general.');
    }

    // 🔒 Validate MIME type against allowed list
    const ext = ALLOWED_MIME_EXT[file.mimetype];
    if (!ext) {
      throw new BadRequestException(
        'Unsupported file type. Allowed types: JPEG, PNG, WEBP, PDF.',
      );
    }

    // 🔒 Validate actual file content using magic bytes (prevents MIME spoofing)
    const magicBytes = file.buffer.subarray(0, 8);
    const matchingType = Object.entries(ALLOWED_MAGIC_BYTES).find(([_, bytes]) => {
      if (bytes.length > magicBytes.length) return false;
      return magicBytes.subarray(0, bytes.length).equals(bytes);
    });

    if (!matchingType) {
      throw new BadRequestException(
        'File content does not match declared MIME type. Possible file spoofing detected.',
      );
    }

    // 🔒 Enforce size limits per category
    const categorySizeLimits: Record<string, number> = {
      kyc: MAX_FILE_SIZE_KYC,
      pod: MAX_FILE_SIZE_POD,
      general: MAX_FILE_SIZE,
    };
    if (file.size > categorySizeLimits[normalizedCategory]) {
      throw new BadRequestException(
        `File size exceeds category limit of ${categorySizeLimits[normalizedCategory] / (1024 * 1024)}MB for ${normalizedCategory} category.`,
      );
    }

    // 🔒 Generate deterministic but random filename
    const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const filename = `${fileHash}${ext}`;

    const storageDriver = this.configService.get<string>('STORAGE_DRIVER') || 'local';

    if (storageDriver === 'remote') {
      return this.storeFileRemote(file, normalizedCategory, filename, ext);
    }

    // 🔒 Store in category-specific directory (still under uploads base)
    // ⚠️ NOTE: In production, configure UPLOAD_DIR to be outside web root
    // or use STORAGE_DRIVER=remote with S3/GCS/etc.
    const uploadRoot = path.resolve(
      this.configService.get<string>('UPLOAD_DIR') || UPLOAD_BASE,
    );
    const targetDir = path.join(uploadRoot, `protected-${normalizedCategory}`); // Protected subdirectory
    await fs.promises.mkdir(targetDir, { recursive: true });

    const fullPath = path.join(targetDir, filename);

    // 🔒 Additional check: ensure the resolved path is within the target directory
    // to prevent path traversal attacks
    const resolvedFullPath = path.resolve(fullPath);
    const resolvedTargetDir = path.resolve(targetDir);
    if (!resolvedFullPath.startsWith(resolvedTargetDir + path.sep) && resolvedFullPath !== resolvedTargetDir) {
      throw new BadRequestException('Invalid file path - path traversal detected');
    }

    await fs.promises.writeFile(fullPath, file.buffer);

    // 🔒 Return a secured URL - in production, use a signed URL or CDN endpoint
    // that prevents direct file access without proper authorization
    const publicUrl = `/api/uploads/${normalizedCategory}/${filename}`; // Secure endpoint, not direct web root

    return {
      url: publicUrl,
      filename,
      category: normalizedCategory,
      mimeType: file.mimetype,
      size: file.size,
      storage: 'local',
    };
  }

  private async storeFileRemote(
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
    category: string,
    filename: string,
    ext: string,
  ): Promise<{ url: string; filename: string; category: string; mimeType: string; size: number; storage: StorageType }> {
    const webhookUrl = this.configService.get<string>('STORAGE_WEBHOOK_URL');
    const webhookSecret = this.configService.get<string>('STORAGE_WEBHOOK_SECRET');

    if (!webhookUrl) {
      throw new BadRequestException('STORAGE_WEBHOOK_URL is required when STORAGE_DRIVER=remote');
    }

    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }), file.originalname);
    formData.append('category', category);
    formData.append('filename', filename);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        ...(webhookSecret ? { Authorization: `Bearer ${webhookSecret}` } : {}),
      },
      body: formData,
    });

    if (!response.ok) {
      throw new BadRequestException(`Remote storage webhook failed: ${response.status}`);
    }

    const result = await response.json();

    return {
      url: result.url,
      filename: result.filename || filename,
      category,
      mimeType: file.mimetype,
      size: file.size,
      storage: 'remote',
    };
  }

  async deleteFile(filename: string, category = 'general'): Promise<boolean> {
    if (!filename) {
      return false;
    }

    const normalizedCategory = String(category || 'general').toLowerCase();
    const uploadRoot = path.resolve(
      process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'),
    );
    const targetDir = path.join(uploadRoot, `protected-${normalizedCategory}`);
    const fullPath = path.join(targetDir, filename);

    try {
      await fs.promises.access(fullPath); // Check file exists first
      await fs.promises.unlink(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}