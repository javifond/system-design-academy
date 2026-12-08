import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  LarkPayAdapter,
  WrenDeclinedError,
  WrenPayAdapter,
  type ChargeRequest,
  type LarkPayClient,
  type RefundRequest,
  type WrenPayApi,
} from './payment-adapter.solution';
import type { PaymentGateway as StarterGateway } from './payment-adapter.starter';

const request: ChargeRequest = {
  orderId: 'order-42',
  amount: { minor: 1250, currency: 'EUR' },
  idempotencyKey: 'key-1',
};

/** A retried refund must not pay out twice, so it carries its own key, as a charge does. */
const refund: RefundRequest = {
  paymentId: 'pay_1',
  amount: { minor: 500, currency: 'GBP' },
  idempotencyKey: 'refund-key-1',
};

type LarkPayment = Awaited<ReturnType<LarkPayClient['createPayment']>>;
type WrenOutcome = Awaited<ReturnType<WrenPayApi['submitPayment']>>;

function fakeLark(payment: LarkPayment) {
  const calls: { method: string; args: unknown[] }[] = [];
  const client: LarkPayClient = {
    createPayment: (params) => {
      calls.push({ method: 'createPayment', args: [params] });
      return Promise.resolve(payment);
    },
    refundPayment: (id, params) => {
      calls.push({ method: 'refundPayment', args: [id, params] });
      return Promise.resolve({ id: 'refund-1' });
    },
  };
  return { client, calls };
}

function fakeWren(result: WrenOutcome | Error) {
  const calls: { method: string; args: unknown[] }[] = [];
  const api: WrenPayApi = {
    submitPayment: (body, options) => {
      calls.push({ method: 'submitPayment', args: [body, options] });
      return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
    },
    refund: (transactionId, body, options) => {
      calls.push({ method: 'refund', args: [transactionId, body, options] });
      return Promise.resolve();
    },
  };
  return { api, calls };
}

describe('both adapters', () => {
  test('fit the starter’s PaymentGateway, so checkout code can hold either', () => {
    const gateways: StarterGateway[] = [
      new LarkPayAdapter(fakeLark({ id: 'p', state: 'paid' }).client),
      new WrenPayAdapter(fakeWren({ transactionId: 't', outcome: 'AUTHORISED' }).api),
    ];
    expect(gateways).toHaveLength(2);
  });
});

describe('LarkPayAdapter', () => {
  test('sends minor units, a lower-case currency, the order and the idempotency key', async () => {
    const { client, calls } = fakeLark({ id: 'pay_1', state: 'paid' });
    await expect(new LarkPayAdapter(client).charge(request)).resolves.toEqual({
      status: 'succeeded',
      paymentId: 'pay_1',
    });
    expect(calls).toEqual([
      {
        method: 'createPayment',
        args: [{ amount: 1250, currency: 'eur', reference: 'order-42', idempotencyKey: 'key-1' }],
      },
    ]);
  });

  test('maps authentication and declines to results', async () => {
    const action = fakeLark({
      id: 'pay_2',
      state: 'pending_authentication',
      authenticationUrl: 'https://lark.example/3ds',
    });
    await expect(new LarkPayAdapter(action.client).charge(request)).resolves.toEqual({
      status: 'requires_action',
      paymentId: 'pay_2',
      actionUrl: 'https://lark.example/3ds',
    });
    const declined = fakeLark({ id: 'pay_3', state: 'failed', failureCode: 'insufficient_funds' });
    await expect(new LarkPayAdapter(declined.client).charge(request)).resolves.toEqual({
      status: 'declined',
      reason: 'insufficient_funds',
    });
    const unexplained = fakeLark({ id: 'pay_4', state: 'failed' });
    await expect(new LarkPayAdapter(unexplained.client).charge(request)).resolves.toEqual({
      status: 'declined',
      reason: 'unknown',
    });
  });

  test('refuses an authentication result without a link instead of inventing one', async () => {
    const broken = fakeLark({ id: 'pay_5', state: 'pending_authentication' });
    await expect(new LarkPayAdapter(broken.client).charge(request)).rejects.toThrow(
      /authentication/,
    );
  });

  test('refunds in minor units, with the refund’s own idempotency key', async () => {
    const { client, calls } = fakeLark({ id: 'p', state: 'paid' });
    await new LarkPayAdapter(client).refund(refund);
    expect(calls).toEqual([
      {
        method: 'refundPayment',
        args: ['pay_1', { amount: 500, idempotencyKey: 'refund-key-1' }],
      },
    ]);
  });
});

describe('WrenPayAdapter', () => {
  test('sends an exact decimal string and the key as requestId', async () => {
    const { api, calls } = fakeWren({ transactionId: 'tx_1', outcome: 'AUTHORISED' });
    await expect(new WrenPayAdapter(api).charge(request)).resolves.toEqual({
      status: 'succeeded',
      paymentId: 'tx_1',
    });
    expect(calls).toEqual([
      {
        method: 'submitPayment',
        args: [
          { value: '12.50', currencyCode: 'EUR', merchantReference: 'order-42' },
          { requestId: 'key-1' },
        ],
      },
    ]);
  });

  test('converts small and large amounts without floating-point error', async () => {
    for (const [minor, value] of [
      [5, '0.05'],
      [10, '0.10'],
      [100, '1.00'],
      [1999, '19.99'],
      [123_456_789, '1234567.89'],
      [Number.MAX_SAFE_INTEGER, '90071992547409.91'],
      [9_007_199_254_740_900, '90071992547409.00'],
    ] as const) {
      const { api, calls } = fakeWren({ transactionId: 't', outcome: 'AUTHORISED' });
      await new WrenPayAdapter(api).charge({ ...request, amount: { minor, currency: 'USD' } });
      expect(calls[0]?.args[0]).toMatchObject({ value });
    }
  });

  test('the reference solution converts with integer operations only, as its comment says', () => {
    // Learners read this code: "integer arithmetic" must not hide a floating-point division.
    const source = readFileSync(new URL('./payment-adapter.solution.ts', import.meta.url), 'utf8');
    const body = /\/\*\*[^\n]*\*\/\nfunction toDecimalString[\s\S]*?\n\}/.exec(source)?.[0] ?? '';
    expect(body).toMatch(/integer arithmetic/);
    expect(body).not.toMatch(/Math\.(floor|round|trunc)/);
    expect(body).toMatch(/\(amount\.minor - cents\) \/ 100/);
  });

  test('rejects amounts that are not whole, non-negative minor units before calling the provider', async () => {
    for (const minor of [12.5, -1, Number.NaN]) {
      const { api, calls } = fakeWren({ transactionId: 't', outcome: 'AUTHORISED' });
      await expect(
        new WrenPayAdapter(api).charge({ ...request, amount: { minor, currency: 'EUR' } }),
      ).rejects.toThrow(RangeError);
      expect(calls).toEqual([]);
    }
  });

  test('maps a challenge to requires_action and a decline error to a declined result', async () => {
    const challenge = fakeWren({
      transactionId: 'tx_2',
      outcome: 'CHALLENGE',
      challengeUrl: 'https://wren.example/c',
    });
    await expect(new WrenPayAdapter(challenge.api).charge(request)).resolves.toEqual({
      status: 'requires_action',
      paymentId: 'tx_2',
      actionUrl: 'https://wren.example/c',
    });
    const declined = fakeWren(new WrenDeclinedError('do_not_honour'));
    await expect(new WrenPayAdapter(declined.api).charge(request)).resolves.toEqual({
      status: 'declined',
      reason: 'do_not_honour',
    });
  });

  test('lets other errors through so the caller can retry with the same key', async () => {
    const network = new TypeError('fetch failed');
    const { api } = fakeWren(network);
    await expect(new WrenPayAdapter(api).charge(request)).rejects.toBe(network);
  });

  test('refunds with a decimal string and the refund’s key as requestId', async () => {
    const { api, calls } = fakeWren({ transactionId: 't', outcome: 'AUTHORISED' });
    await new WrenPayAdapter(api).refund({ ...refund, paymentId: 'tx_1' });
    expect(calls).toEqual([
      {
        method: 'refund',
        args: ['tx_1', { value: '5.00', currencyCode: 'GBP' }, { requestId: 'refund-key-1' }],
      },
    ]);
  });
});
