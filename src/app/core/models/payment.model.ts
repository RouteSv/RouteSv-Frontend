export type PaymentStatus = 'pending' | 'completed' | 'failed';

/** Cómo se cobró: DEMO es el pago simulado (modo mock). */
export type PaymentMethod = 'DEMO' | 'PAYPAL_SANDBOX' | 'PAYPAL';

export interface PaymentConfig {
  mode: 'mock' | 'sandbox' | 'live';
  clientId: string | null;
  currency: 'USD';
}

export interface BusUnitQRData {
  busId: string;
  routeCode: string; // Ej: "42B"
  unitNumber: string; // Ej: "MB-14"
  driverName?: string;
  fare: number;
}

export interface PaymentTransaction {
  id: string;
  orderId: string; // ID retornado por PayPal
  userId: string;
  busUnit: BusUnitQRData;
  amount: number;
  currency: 'USD';
  status: PaymentStatus;
  method?: PaymentMethod;
  createdAt: string;
  capturedAt?: string | null;
  ticket: DigitalTicket | null;
}

export interface DigitalTicket {
  ticketNumber: string;
  transactionId: string;
  routeCode: string;
  unitNumber: string;
  amount: number;
  issuedAt: string;
  validUntil: string;
  status: 'ACTIVE' | 'USED' | 'EXPIRED';
  qr: string | null;
}

export interface PassValidationResult {
  valid: boolean;
  reason: string | null;
  message: string;
  pass: {
    id: string;
    status: 'ACTIVE' | 'USED' | 'EXPIRED';
    usedAt: string | null;
    expiresAt: string;
  } | null;
}
