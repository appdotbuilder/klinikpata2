
import { db } from '../db';
import { billsTable } from '../db/schema';
import { type ProcessPaymentInput, type Bill } from '../schema';
import { eq } from 'drizzle-orm';

export async function processPayment(input: ProcessPaymentInput): Promise<{ bill: Bill; change: number }> {
  try {
    // Fetch the current bill
    const billResults = await db.select()
      .from(billsTable)
      .where(eq(billsTable.id, input.bill_id))
      .execute();

    if (billResults.length === 0) {
      throw new Error('Bill not found');
    }

    const currentBill = billResults[0];
    const currentPaidAmount = parseFloat(currentBill.paid_amount);
    const totalAmount = parseFloat(currentBill.total_amount);
    
    // Calculate new paid amount
    const newPaidAmount = currentPaidAmount + input.payment_amount;
    
    // Calculate change (if payment exceeds remaining balance)
    const remainingBalance = totalAmount - currentPaidAmount;
    const change = Math.max(0, input.payment_amount - remainingBalance);
    
    // Determine new payment status
    let paymentStatus: 'belum_bayar' | 'lunas' | 'sebagian';
    if (newPaidAmount >= totalAmount) {
      paymentStatus = 'lunas';
    } else if (newPaidAmount > 0) {
      paymentStatus = 'sebagian';
    } else {
      paymentStatus = 'belum_bayar';
    }

    // Update the bill
    const updatedBillResults = await db.update(billsTable)
      .set({
        paid_amount: Math.min(newPaidAmount, totalAmount).toString(), // Cap at total amount
        payment_status: paymentStatus,
        payment_method: input.payment_method
      })
      .where(eq(billsTable.id, input.bill_id))
      .returning()
      .execute();

    const updatedBill = updatedBillResults[0];

    // Convert numeric fields back to numbers
    const bill: Bill = {
      ...updatedBill,
      total_amount: parseFloat(updatedBill.total_amount),
      paid_amount: parseFloat(updatedBill.paid_amount)
    };

    return {
      bill,
      change
    };
  } catch (error) {
    console.error('Payment processing failed:', error);
    throw error;
  }
}
