
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { billsTable, patientsTable } from '../db/schema';
import { getBills } from '../handlers/get_bills';

describe('getBills', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no bills exist', async () => {
    const result = await getBills();
    expect(result).toEqual([]);
  });

  it('should return all bills when no patient filter is provided', async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create another test patient
    const patient2Result = await db.insert(patientsTable)
      .values({
        patient_code: 'P002',
        full_name: 'Test Patient 2',
        date_of_birth: '1985-01-01',
        gender: 'perempuan',
        phone_number: '081234567891',
        address: 'Test Address 2'
      })
      .returning()
      .execute();

    // Create bills for both patients
    await db.insert(billsTable)
      .values([
        {
          patient_id: patientResult[0].id,
          total_amount: '100.50',
          paid_amount: '50.00',
          payment_status: 'sebagian',
          payment_method: 'cash'
        },
        {
          patient_id: patient2Result[0].id,
          total_amount: '200.75',
          paid_amount: '200.75',
          payment_status: 'lunas',
          payment_method: 'bank_transfer'
        }
      ])
      .execute();

    const result = await getBills();

    expect(result).toHaveLength(2);
    expect(result[0].patient_id).toEqual(patientResult[0].id);
    expect(result[0].total_amount).toEqual(100.50);
    expect(result[0].paid_amount).toEqual(50.00);
    expect(result[0].payment_status).toEqual('sebagian');
    expect(result[0].payment_method).toEqual('cash');
    
    expect(result[1].patient_id).toEqual(patient2Result[0].id);
    expect(result[1].total_amount).toEqual(200.75);
    expect(result[1].paid_amount).toEqual(200.75);
    expect(result[1].payment_status).toEqual('lunas');
    expect(result[1].payment_method).toEqual('bank_transfer');
  });

  it('should filter bills by patient ID when provided', async () => {
    // Create test patients
    const patient1Result = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient 1',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '081234567890',
        address: 'Test Address 1'
      })
      .returning()
      .execute();

    const patient2Result = await db.insert(patientsTable)
      .values({
        patient_code: 'P002',
        full_name: 'Test Patient 2',
        date_of_birth: '1985-01-01',
        gender: 'perempuan',
        phone_number: '081234567891',
        address: 'Test Address 2'
      })
      .returning()
      .execute();

    // Create bills for both patients
    await db.insert(billsTable)
      .values([
        {
          patient_id: patient1Result[0].id,
          total_amount: '100.00',
          paid_amount: '100.00',
          payment_status: 'lunas',
          payment_method: 'cash'
        },
        {
          patient_id: patient2Result[0].id,
          total_amount: '200.00',
          paid_amount: '0.00',
          payment_status: 'belum_bayar'
        }
      ])
      .execute();

    // Filter by first patient
    const result = await getBills(patient1Result[0].id);

    expect(result).toHaveLength(1);
    expect(result[0].patient_id).toEqual(patient1Result[0].id);
    expect(result[0].total_amount).toEqual(100.00);
    expect(result[0].payment_status).toEqual('lunas');
  });

  it('should return empty array when filtering by non-existent patient', async () => {
    // Create test patient and bill
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        total_amount: '100.00',
        paid_amount: '100.00',
        payment_status: 'lunas',
        payment_method: 'cash'
      })
      .execute();

    // Filter by non-existent patient ID
    const result = await getBills(99999);

    expect(result).toEqual([]);
  });

  it('should convert numeric fields correctly', async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create bill with decimal values
    await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        total_amount: '123.45',
        paid_amount: '67.89',
        payment_status: 'sebagian',
        payment_method: 'card'
      })
      .execute();

    const result = await getBills();

    expect(result).toHaveLength(1);
    expect(typeof result[0].total_amount).toBe('number');
    expect(typeof result[0].paid_amount).toBe('number');
    expect(result[0].total_amount).toEqual(123.45);
    expect(result[0].paid_amount).toEqual(67.89);
  });

  it('should include all required bill fields', async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create bill
    await db.insert(billsTable)
      .values({
        patient_id: patientResult[0].id,
        appointment_id: null,
        total_amount: '100.00',
        paid_amount: '50.00',
        payment_status: 'sebagian',
        payment_method: 'cash'
      })
      .execute();

    const result = await getBills();

    expect(result).toHaveLength(1);
    const bill = result[0];
    
    expect(bill.id).toBeDefined();
    expect(bill.patient_id).toEqual(patientResult[0].id);
    expect(bill.appointment_id).toBeNull();
    expect(bill.total_amount).toEqual(100.00);
    expect(bill.paid_amount).toEqual(50.00);
    expect(bill.payment_status).toEqual('sebagian');
    expect(bill.payment_method).toEqual('cash');
    expect(bill.created_at).toBeInstanceOf(Date);
  });
});
