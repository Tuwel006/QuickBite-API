import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Payment } from '@entities/payment.entity';
import { Order } from '@entities/order.entity';
import { PaymentMethod, PaymentStatus } from '@common/enums';

/**
 * Mock payment gateway. In production, replace `runGateway` with Razorpay / Stripe / PayPal integration.
 */
@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
  ) {}

  /**
   * Builds a payment object without persisting it.
   * The caller is responsible for saving it (so DB writes stay inside a transaction if needed).
   */
  async buildPayment(order: Order, method: PaymentMethod): Promise<Payment> {
    const gatewayResult = await this.simulateGateway(method, order.total);
    return this.payments.create({
      orderId: order.id,
      method,
      amount: Number(order.total),
      transactionId: `TXN_${uuid()}`,
      status: gatewayResult.success ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
      paymentGateway: this.getGatewayName(method),
      gatewayTransactionId: gatewayResult.gatewayTxnId,
      gatewayResponse: JSON.stringify(gatewayResult),
    });
  }

  private async simulateGateway(method: PaymentMethod, amount: number) {
    return new Promise<{
      success: boolean;
      gatewayTxnId: string;
      message: string;
      amount: number;
      method: string;
    }>((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          gatewayTxnId: `GTW_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
          message: 'Mock gateway — payment authorized',
          amount,
          method,
        });
      }, 50);
    });
  }

  private getGatewayName(method: PaymentMethod): string {
    switch (method) {
      case PaymentMethod.UPI:
        return 'MOCK_UPI';
      case PaymentMethod.CREDIT_CARD:
      case PaymentMethod.DEBIT_CARD:
        return 'MOCK_CARD';
      default:
        return 'MOCK_COD';
    }
  }

  async findByOrder(orderId: string) {
    return this.payments.findOne({ where: { orderId } });
  }
}
