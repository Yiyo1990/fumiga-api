import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

const INT32_MIN = -2_147_483_648;
const INT32_MAX = 2_147_483_647;

export function advisoryInt(value: number, label: string): number {
  if (!Number.isInteger(value) || value < INT32_MIN || value > INT32_MAX) {
    throw new BadRequestException(
      `${label} está fuera del rango de un entero de 32 bits`,
    );
  }
  return value;
}

export function lockAdvisoryPair(
  tx: Prisma.TransactionClient,
  first: number,
  second: number,
  labels: { first: string; second: string },
): Promise<number> {
  const left = advisoryInt(first, labels.first);
  const right = advisoryInt(second, labels.second);
  return tx.$executeRaw`
    SELECT pg_advisory_xact_lock(
      CAST(${left} AS integer),
      CAST(${right} AS integer)
    )
  `;
}
