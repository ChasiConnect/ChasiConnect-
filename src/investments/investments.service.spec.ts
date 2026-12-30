
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { InvestmentsService } from './investments.service.js';

describe('InvestmentsService', () => {
  const repository = {
    findOne: vi.fn(),
    find: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
  };

  const profiles = {
    findOneBy: vi.fn(),
  };

  const projects = {
    findOne: vi.fn(),
    findMine: vi.fn(),
  };

  const manager = {
    findOne: vi.fn(),
    getRepository: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
  };
  const dataSource = {
    transaction: vi.fn((work: (tx: typeof manager) => unknown) => work(manager)),
  };

  const service = new InvestmentsService(
    repository as any,
    profiles as any,
    projects as any,
    dataSource as any,
  );

  beforeEach(() => vi.clearAllMocks());

  it('rejects investment into an unapproved project', async () => {
    profiles.findOneBy.mockResolvedValue({ id: 10 });
    manager.findOne.mockResolvedValue({ id: 5, status: 'pending' });

    await expect(
      service.create({ project_id: 5, amount: 100 }, 2),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('denies another investor access', async () => {
    repository.findOne.mockResolvedValue({ id: 1, investor: { userId: 10 } });

    await expect(
      service.findOne(1, 2, false),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
