import type { PaymentModel } from '../models/paymentModel';

export class PaymentResponseDto {
  points: number | null;
  deduction: number | null;
  reason: string | null;

  static from(
    payment: Omit<PaymentModel, 'specialPointUsage'>,
  ): PaymentResponseDto {
    const dto = new PaymentResponseDto();
    dto.points = payment.points;
    dto.deduction = payment.deduction;
    dto.reason = payment.reason;
    return dto;
  }
}
