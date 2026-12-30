
import { ConflictException } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';

import { InvestmentReturnsService } from './investment-returns.service.js';

describe('InvestmentReturnsService', () => {
  const repository = {
    findOneBy: vi.fn(async ({ id }: { id: number }) => ({ id, status: 'paid' })),
    create: (value: unknown) => value,
    save: async (value: unknown) => value,
  };

  const investments = {
    findOne: vi.fn(),
  };

  const service = new InvestmentReturnsService(
    repository as any,
    investments as any,
  );

  it('prevents changing an already paid return', async () => {
    await expect(service.update(7, { status: 'pending' })).rejects.toBeInstanceOf(ConflictException);
  });
});
