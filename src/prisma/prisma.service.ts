import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

if (!process.env.DATABASE_URL && existsSync('.env')) {
  loadEnvFile('.env');
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super({
      datasources: {
        db: {
          url:
            process.env.DATABASE_URL ??
            'postgresql://postgres:postgres@localhost:5432/sifumiga?schema=public',
        },
      },
    });
  }

  async onModuleInit(): Promise<void> {
    if (process.env.VITEST) {
      return;
    }

    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
