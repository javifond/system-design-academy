// ---- What checkout depends on. Amounts are integers in minor units (cents, pence). ----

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

// ---- The providers' client libraries, as they ship. Both are made up; you cannot change them. ----

/** Lark Pay: minor units, lower-case currency codes, a decline is a `failed` payment. */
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

/** Wren Pay: decimal strings such as "12.50", throws on a decline, key sent as `requestId`. */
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

// ---- Your code ----
// Write LarkPayAdapter and WrenPayAdapter. Each implements PaymentGateway and wraps one client,
// for example: export class LarkPayAdapter implements PaymentGateway { constructor(private readonly lark: LarkPayClient) {} … }
