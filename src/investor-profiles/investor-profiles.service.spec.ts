
import { ForbiddenException } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';

import { InvestorProfilesService } from './investor-profiles.service.js';

describe('InvestorProfilesService', () => {

  const repository = {
    findOneBy: vi.fn(),
    findOne: vi.fn().mockResolvedValue({ id: 1, userId: 2 }),
    existsBy: async () => false,
    create: (data: any) => data,
    save: async (data: any) => data,
  };

  const service = new InvestorProfilesService(
    repository as any,
  );

  it('rejects access to another investor profile', async () => {
    await expect(service.findOne(1, 3, false)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows admin to see a profile', async () => {
    const result = await service.findOne(1, 0, true);
    expect(result.id).toBe(1);
  });

});
