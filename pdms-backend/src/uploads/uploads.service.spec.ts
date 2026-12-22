import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UploadsService } from './uploads.service';

describe('UploadsService', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'noro-uploads-'));
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  });

  const makeConfig = (values: Record<string, string | undefined>) =>
    ({
      get: jest.fn((key: string, defaultVal?: string) =>
        values[key] !== undefined ? values[key] : defaultVal,
      ),
    }) as unknown as ConfigService;

  it('rejects missing file, invalid category, and unsupported mime type', async () => {
    const service = new UploadsService(makeConfig({ UPLOAD_DIR: tempDir }));

    await expect(service.storeFile(undefined, 'kyc')).rejects.toThrow(BadRequestException);

    const sampleFile = {
      originalname: 'test.jpg',
      mimetype: 'image/jpeg',
      size: 10,
      buffer: Buffer.from('abc'),
    };
    await expect(service.storeFile(sampleFile, 'invalid-cat')).rejects.toThrow(BadRequestException);

    await expect(
      service.storeFile(
        {
          originalname: 'script.sh',
          mimetype: 'application/x-sh',
          size: 12,
          buffer: Buffer.from('#!/bin/sh'),
        },
        'general',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('stores allowed files locally under category directory and returns upload metadata', async () => {
    const service = new UploadsService(
      makeConfig({ STORAGE_DRIVER: 'local', UPLOAD_DIR: tempDir }),
    );

    const res = await service.storeFile(
      {
        originalname: 'aadhaar.pdf',
        mimetype: 'application/pdf',
        size: 16,
        buffer: Buffer.from('%PDF-1.4 testpdf'),
      },
      'kyc',
    );

    expect(res.storage).toBe('local');
    expect(res.category).toBe('kyc');
    expect(res.mimeType).toBe('application/pdf');
    expect(res.url).toMatch(/^\/api\/uploads\/kyc\/.+\.pdf$/);

    const diskPath = path.join(tempDir, 'protected-kyc', res.filename);
    expect(fs.existsSync(diskPath)).toBe(true);
  });

  it('validates remote webhook configuration and delegates when STORAGE_DRIVER=remote', async () => {
    const missingWebhook = new UploadsService(makeConfig({ STORAGE_DRIVER: 'remote' }));
    await expect(
      missingWebhook.storeFile(
        {
          originalname: 'pod.png',
          mimetype: 'image/png',
          size: 8,
          buffer: Buffer.from('pngbytes'),
        },
        'pod',
      ),
    ).rejects.toThrow(BadRequestException);

    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ url: 'https://cdn.noro.in/pod/custom.png' }),
    } as any);

    const remoteService = new UploadsService(
      makeConfig({
        STORAGE_DRIVER: 'remote',
        STORAGE_WEBHOOK_URL: 'https://storage.internal/upload',
        STORAGE_WEBHOOK_SECRET: 'secret-token',
      }),
    );

    const res = await remoteService.storeFile(
      {
        originalname: 'pod.png',
        mimetype: 'image/png',
        size: 8,
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      },
      'pod',
    );

    expect(res.storage).toBe('remote');
    expect(res.url).toBe('https://cdn.noro.in/pod/custom.png');
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://storage.internal/upload',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer secret-token',
        }),
      }),
    );
  });
});
