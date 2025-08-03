
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { billsTable, patientsTable } from '../db/schema';
import { type ProcessPaymentInput } from '../schema';
import { processPayment } from '../handlers/process_payment';
import { eq } from 'drizzle-orm';

describe('processPayment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should process full payment and calculate no change', async () => {
    // Create prerequisite patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '1234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create test bill
    const billResult = await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        total_amount: '100.00',
        paid_amount: '0.00',
        payment_status: 'belum_bayar'
      })
      .returning()
      .execute();

    const input: ProcessPaymentInput = {
      bill_id: billResult[0].id,
      payment_amount: 100,
      payment_method: 'cash'
    };

    const result = await processPayment(input);

    // Verify bill is fully paid
    expect(result.bill.payment_status).toEqual('lunas');
    expect(result.bill.paid_amount).toEqual(100);
    expect(result.bill.payment_method).toEqual('cash');
    expect(result.change).toEqual(0);
  });

  it('should process partial payment', async () => {
    // Create prerequisite patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P002',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'perempuan',
        phone_number: '1234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create test bill
    const billResult = await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        total_amount: '200.00',
        paid_amount: '0.00',
        payment_status: 'belum_bayar'
      })
      .returning()
      .execute();

    const input: ProcessPaymentInput = {
      bill_id: billResult[0].id,
      payment_amount: 75,
      payment_method: 'bank_transfer'
    };

    const result = await processPayment(input);

    // Verify partial payment
    expect(result.bill.payment_status).toEqual('sebagian');
    expect(result.bill.paid_amount).toEqual(75);
    expect(result.bill.payment_method).toEqual('bank_transfer');
    expect(result.change).toEqual(0);
  });

  it('should calculate change when overpayment occurs', async () => {
    // Create prerequisite patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P003',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '1234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create test bill
    const billResult = await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        total_amount: '150.00',
        paid_amount: '50.00',
        payment_status: 'sebagian'
      })
      .returning()
      .execute();

    const input: ProcessPaymentInput = {
      bill_id: billResult[0].id,
      payment_amount: 120, // Remaining balance is 100, so 20 change
      payment_method: 'card'
    };

    const result = await processPayment(input);

    // Verify overpayment handling
    expect(result.bill.payment_status).toEqual('lunas');
    expect(result.bill.paid_amount).toEqual(150); // Capped at total amount
    expect(result.bill.payment_method).toEqual('card');
    expect(result.change).toEqual(20);
  });

  it('should save payment to database', async () => {
    // Create prerequisite patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P004',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'perempuan',
        phone_number: '1234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create test bill
    const billResult = await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        total_amount: '80.00',
        paid_amount: '0.00',
        payment_status: 'belum_bayar'
      })
      .returning()
      .execute();

    const input: ProcessPaymentInput = {
      bill_id: billResult[0].id,
      payment_amount: 80,
      payment_method: 'cash'
    };

    await processPayment(input);

    // Query database to verify changes
    const bills = await db.select()
      .from(billsTable)
      .where(eq(billsTable.id, billResult[0].id))
      .execute();

    expect(bills).toHaveLength(1);
    expect(bills[0].payment_status).toEqual('lunas');
    expect(parseFloat(bills[0].paid_amount)).toEqual(80);
    expect(bills[0].payment_method).toEqual('cash');
  });

  it('should throw error for non-existent bill', async () => {
    const input: ProcessPaymentInput = {
      bill_id: 999,
      payment_amount: 50,
      payment_method: 'cash'
    };

    expect(processPayment(input)).rejects.toThrow(/Bill not found/i);
  });

  it('should handle multiple payments correctly', async () => {
    // Create prerequisite patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P005',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '1234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create test bill
    const billResult = await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        total_amount: '300.00',
        paid_amount: '100.00',
        payment_status: 'sebagian'
      })
      .returning()
      .execute();

    // First additional payment
    const firstPayment: ProcessPaymentInput = {
      bill_id: billResult[0].id,
      payment_amount: 150,
      payment_method: 'bank_transfer'
    };

    const firstResult = await processPayment(firstPayment);

    expect(firstResult.bill.payment_status).toEqual('sebagian');
    expect(firstResult.bill.paid_amount).toEqual(250);
    expect(firstResult.change).toEqual(0);

    // Second payment to complete
    const secondPayment: ProcessPaymentInput = {
      bill_id: billResult[0].id,
      payment_amount: 50,
      payment_method: 'cash'
    };

    const secondResult = await processPayment(secondPayment);

    expect(secondResult.bill.payment_status).toEqual('lunas');
    expect(secondResult.bill.paid_amount).toEqual(300);
    expect(secondResult.change).toEqual(0);
  });
});
