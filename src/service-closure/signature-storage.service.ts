import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service.js';

const KEY = /^(\d+)\/([a-f0-9]{64})\.png$/;

@Injectable()
export class SignatureStorageService {
  constructor(private readonly config: AppConfigService) {}

  async save(servicioId: number, bytes: Buffer): Promise<{ key: string; hash: string }> {
    const hash = createHash('sha256').update(bytes).digest('hex');
    const key = `${servicioId}/${hash}.png`;
    const path = this.resolveKey(key);
    await mkdir(dirname(path), { recursive: true });
    try {
      await writeFile(path, bytes, { flag: 'wx' });
    } catch (error) {
      if (!this.isAlreadyStored(error)) {
        throw error;
      }
    }
    return { key, hash };
  }

  async read(key: string): Promise<Buffer> {
    try {
      return await readFile(this.resolveKey(key));
    } catch {
      throw new NotFoundException('La evidencia de la firma no está disponible');
    }
  }

  hashFromKey(key: string): string {
    const hash = KEY.exec(key)?.[2];
    if (!hash) {
      throw new BadRequestException('La referencia de la firma no es válida');
    }
    return hash;
  }

  private resolveKey(key: string): string {
    if (!KEY.test(key)) {
      throw new BadRequestException('La referencia de la firma no es válida');
    }
    const root = resolve(this.config.signatureStorageDir);
    const path = resolve(root, key);
    if (path !== root && !path.startsWith(`${root}${sep}`)) {
      throw new BadRequestException('La referencia de la firma no es válida');
    }
    return path;
  }

  private isAlreadyStored(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'EEXIST'
    );
  }
}
