
import { BadRequestException } from '@nestjs/common';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { InvestmentTransactionsService } from './investment-transactions.service.js';

describe('InvestmentTransactionsService', () => {
  const repository = {
    findOne: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
  };

  const investments = {
    findOne: vi.fn(),
    findAll: vi.fn(),
  };

  const service = new InvestmentTransactionsService(
    repository as any,
    investments as any,
  );

  beforeEach(() => vi.clearAllMocks());

  it('rejects payment recording on a cancelled investment', async () => {
    investments.findOne.mockResolvedValue({
      id: 1,
      amount: '20.00',
      status: 'cancelled',
      investor: { userId: 8 },
    });

    await expect(
      service.create(
        {
          investment_id: 1,
          amount: 20,
          payment_method: 'Cash',
          transaction_date: '2026-12-31T00:00:00.000Z',
        },
        8,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
