// ---- What checkout depends on (unchanged from the starter) ----

export type Currency = 'EUR' | 'GBP' | 'USD';

export interface Money {
  minor: number;
  currency: Currency;
}

export interface ChargeRequest {
  orderId: string;
  amount: Money;
  /** The same key on every retry of one payment attempt. */
  idempotencyKey: string;
}

export interface RefundRequest {
  paymentId: string;
  amount: Money;
  /** The same key on every retry of one refund, so a retry cannot pay the money back twice. */
  idempotencyKey: string;
}

export type ChargeResult =
  | { status: 'succeeded'; paymentId: string }
  | { status: 'requires_action'; paymentId: string; actionUrl: string }
  | { status: 'declined'; reason: string };

export interface PaymentGateway {
  charge(request: ChargeRequest): Promise<ChargeResult>;
  refund(request: RefundRequest): Promise<void>;
}

// ---- The providers' client libraries (unchanged from the starter) ----

export interface LarkPayClient {
  createPayment(params: {
    amount: number;
    currency: string;
    reference: string;
    idempotencyKey: string;
  }): Promise<{
    id: string;
    state: 'paid' | 'failed' | 'pending_authentication';
    failureCode?: string;
    authenticationUrl?: string;
  }>;
  refundPayment(
    id: string,
    params: { amount: number; idempotencyKey: string },
  ): Promise<{ id: string }>;
}

export interface WrenPayApi {
  submitPayment(
    body: { value: string; currencyCode: string; merchantReference: string },
    options: { requestId: string },
  ): Promise<{ transactionId: string; outcome: 'AUTHORISED' | 'CHALLENGE'; challengeUrl?: string }>;
  refund(
    transactionId: string,
    body: { value: string; currencyCode: string },
    options: { requestId: string },
  ): Promise<void>;
}

export class WrenDeclinedError extends Error {
  constructor(readonly code: string) {
    super(`Wren Pay declined the payment: ${code}`);
    this.name = 'WrenDeclinedError';
  }
}

// ---- Reference solution ----

/** Whole, non-negative minor units only: anything else is a bug upstream, so fail before calling out. */
function assertMinorUnits(amount: Money): void {
  if (!Number.isSafeInteger(amount.minor) || amount.minor < 0) {
    throw new RangeError(`Amount must be whole minor units, got ${String(amount.minor)}`);
  }
}

/** 1250 → "12.50", with integer arithmetic. Every currency in `Currency` has two decimal places. */
function toDecimalString(amount: Money): string {
  assertMinorUnits(amount);
  const cents = amount.minor % 100;
  // A multiple of 100 divided by 100 is exact for every safe integer.
  const units = (amount.minor - cents) / 100;
  return `${String(units)}.${String(cents).padStart(2, '0')}`;
}

export class LarkPayAdapter implements PaymentGateway {
  constructor(private readonly lark: LarkPayClient) {}

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    assertMinorUnits(request.amount);
    const payment = await this.lark.createPayment({
      amount: request.amount.minor,
      currency: request.amount.currency.toLowerCase(),
      reference: request.orderId,
      idempotencyKey: request.idempotencyKey,
    });
    switch (payment.state) {
      case 'paid':
        return { status: 'succeeded', paymentId: payment.id };
      case 'pending_authentication':
        if (!payment.authenticationUrl) {
          throw new Error(`Lark Pay asked for authentication on ${payment.id} without a link`);
        }
        return {
          status: 'requires_action',
          paymentId: payment.id,
          actionUrl: payment.authenticationUrl,
        };
      case 'failed':
        return { status: 'declined', reason: payment.failureCode ?? 'unknown' };
    }
  }

  async refund(request: RefundRequest): Promise<void> {
    assertMinorUnits(request.amount);
    await this.lark.refundPayment(request.paymentId, {
      amount: request.amount.minor,
      idempotencyKey: request.idempotencyKey,
    });
  }
}

export class WrenPayAdapter implements PaymentGateway {
  constructor(private readonly wren: WrenPayApi) {}

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    const body = {
      value: toDecimalString(request.amount),
      currencyCode: request.amount.currency,
      merchantReference: request.orderId,
    };
    try {
      const result = await this.wren.submitPayment(body, { requestId: request.idempotencyKey });
      if (result.outcome === 'AUTHORISED') {
        return { status: 'succeeded', paymentId: result.transactionId };
      }
      if (!result.challengeUrl) {
        throw new Error(`Wren Pay sent a challenge on ${result.transactionId} without a link`);
      }
      return {
        status: 'requires_action',
        paymentId: result.transactionId,
        actionUrl: result.challengeUrl,
      };
    } catch (error) {
      // A decline is an answer, not a failure. Anything else (network, timeout, outage) may be
      // temporary: rethrow it, so the caller can retry with the same idempotency key.
      if (error instanceof WrenDeclinedError) return { status: 'declined', reason: error.code };
      throw error;
    }
  }

  async refund(request: RefundRequest): Promise<void> {
    await this.wren.refund(
      request.paymentId,
      { value: toDecimalString(request.amount), currencyCode: request.amount.currency },
      { requestId: request.idempotencyKey },
    );
  }
}
