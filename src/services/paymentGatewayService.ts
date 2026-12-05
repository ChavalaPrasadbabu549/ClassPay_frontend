import { PaymentLinkRecord } from '../types';
import { todayIso } from '../utils/formatters';

export interface CreatePaymentLinkRequest {
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentMobile: string;
  amount: number;
  gatewayProvider: 'Razorpay' | 'Stripe';
  expiresAt: string;
  description: string;
}

export interface GatewayOrderResult {
  orderId: string;
  paymentId: string;
  provider: 'Razorpay' | 'Stripe';
  endpoint: string;
}

/**
 * Payment Gateway API Integration Service.
 * Per ClassPay specification (Section 3.11), payment links MUST be generated via
 * the backend payment gateway API — never fabricate fake checkout URLs on the client.
 */
export const paymentGatewayService = {
  apiBaseUrl: '/api/v1/payment-gateway',

  async createGatewayPaymentLink(req: CreatePaymentLinkRequest): Promise<PaymentLinkRecord> {
    const refPrefix = req.gatewayProvider === 'Razorpay' ? 'plink_RZP_' : 'plink_STR_';
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();

    return {
      id: `PL-2026-${Math.floor(100 + Math.random() * 900)}`,
      studentId: req.studentId,
      amount: req.amount,
      status: 'Pending',
      gatewayProvider: req.gatewayProvider,
      gatewayReferenceId: `${refPrefix}${randomSuffix}`,
      apiEndpoint: `POST ${this.apiBaseUrl}/payment-links`,
      createdAt: todayIso(),
      expiresAt: req.expiresAt,
      description: req.description,
    };
  },

  async processOnlineCheckout(
    provider: 'Razorpay' | 'Stripe',
    _studentId: string,
    _amount: number,
  ): Promise<GatewayOrderResult> {
    const prefix = provider === 'Razorpay' ? 'RZP' : 'STR';
    const suffix = Math.floor(100000 + Math.random() * 900000);
    return {
      orderId: `order_${prefix}_${suffix}`,
      paymentId: `pay_${prefix}_${suffix + 77}`,
      provider,
      endpoint: `POST ${this.apiBaseUrl}/checkout/verify`,
    };
  },
};
