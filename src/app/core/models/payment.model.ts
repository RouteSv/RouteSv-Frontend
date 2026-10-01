export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'cancelled';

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
  createdAt: string;
}

export interface DigitalTicket {
  ticketNumber: string;
  transactionId: string;
  routeCode: string;
  unitNumber: string;
  amount: number;
  issuedAt: string;
  validUntil: string;
}
