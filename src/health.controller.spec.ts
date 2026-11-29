import { ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from './prisma/prisma.service.js';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('responde ok cuando PostgreSQL acepta la consulta', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([1]) };
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();

    const result = await moduleRef.get(HealthController).health();

    expect(result).toEqual({ status: 'ok' });
  });

  it('responde 503 cuando PostgreSQL no está disponible', async () => {
    const prisma = { $queryRaw: vi.fn().mockRejectedValue(new Error('db')) };
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();

    await expect(moduleRef.get(HealthController).health()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
