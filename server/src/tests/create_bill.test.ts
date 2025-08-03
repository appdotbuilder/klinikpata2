
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { billsTable, billItemsTable, patientsTable, servicesTable, prescriptionsTable, usersTable } from '../db/schema';
import { type CreateBillInput } from '../schema';
import { createBill } from '../handlers/create_bill';
import { eq } from 'drizzle-orm';

// Test data
let testPatientId: number;
let testServiceId: number;
let testPrescriptionId: number;

const testInput: CreateBillInput = {
  patient_id: 0, // Will be set in beforeEach
  appointment_id: null,
  items: [
    {
      service_id: 0, // Will be set in beforeEach
      prescription_id: null,
      description: 'Konsultasi Umum',
      quantity: 1,
      unit_price: 100000
    },
    {
      service_id: null,
      prescription_id: 0, // Will be set in beforeEach
      description: 'Obat Paracetamol',
      quantity: 2,
      unit_price: 5000
    }
  ]
};

describe('createBill', () => {
  beforeEach(async () => {
    await createDB();

    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '081234567890',
        address: 'Test Address',
        blood_type: 'A+',
        allergies: null,
        medical_history: null
      })
      .returning()
      .execute();
    testPatientId = patientResult[0].id;

    // Create test service
    const serviceResult = await db.insert(servicesTable)
      .values({
        name: 'Konsultasi Umum',
        description: 'Konsultasi dengan dokter umum',
        price: '100000',
        is_active: true
      })
      .returning()
      .execute();
    testServiceId = serviceResult[0].id;

    // Create test doctor for prescription
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password123',
        full_name: 'Dr. Test',
        role: 'dokter',
        is_active: true
      })
      .returning()
      .execute();

    // Create test prescription
    const prescriptionResult = await db.insert(prescriptionsTable)
      .values({
        patient_id: testPatientId,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '10000',
        status: 'pending'
      })
      .returning()
      .execute();
    testPrescriptionId = prescriptionResult[0].id;

    // Update test input with actual IDs
    testInput.patient_id = testPatientId;
    testInput.items[0].service_id = testServiceId;
    testInput.items[1].prescription_id = testPrescriptionId;
  });

  afterEach(resetDB);

  it('should create a bill with calculated total amount', async () => {
    const result = await createBill(testInput);

    // Basic field validation
    expect(result.patient_id).toEqual(testPatientId);
    expect(result.appointment_id).toBeNull();
    expect(result.total_amount).toEqual(110000); // 100000 + (2 * 5000)
    expect(result.paid_amount).toEqual(0);
    expect(result.payment_status).toEqual('belum_bayar');
    expect(result.payment_method).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(typeof result.total_amount).toBe('number');
    expect(typeof result.paid_amount).toBe('number');
  });

  it('should save bill to database', async () => {
    const result = await createBill(testInput);

    // Query bill from database
    const bills = await db.select()
      .from(billsTable)
      .where(eq(billsTable.id, result.id))
      .execute();

    expect(bills).toHaveLength(1);
    expect(bills[0].patient_id).toEqual(testPatientId);
    expect(parseFloat(bills[0].total_amount)).toEqual(110000);
    expect(parseFloat(bills[0].paid_amount)).toEqual(0);
    expect(bills[0].payment_status).toEqual('belum_bayar');
    expect(bills[0].created_at).toBeInstanceOf(Date);
  });

  it('should create bill items records', async () => {
    const result = await createBill(testInput);

    // Query bill items from database
    const billItems = await db.select()
      .from(billItemsTable)
      .where(eq(billItemsTable.bill_id, result.id))
      .execute();

    expect(billItems).toHaveLength(2);

    // Check first item (service)
    const serviceItem = billItems.find(item => item.service_id === testServiceId);
    expect(serviceItem).toBeDefined();
    expect(serviceItem!.prescription_id).toBeNull();
    expect(serviceItem!.description).toEqual('Konsultasi Umum');
    expect(serviceItem!.quantity).toEqual(1);
    expect(parseFloat(serviceItem!.unit_price)).toEqual(100000);
    expect(parseFloat(serviceItem!.total_price)).toEqual(100000);

    // Check second item (prescription)
    const prescriptionItem = billItems.find(item => item.prescription_id === testPrescriptionId);
    expect(prescriptionItem).toBeDefined();
    expect(prescriptionItem!.service_id).toBeNull();
    expect(prescriptionItem!.description).toEqual('Obat Paracetamol');
    expect(prescriptionItem!.quantity).toEqual(2);
    expect(parseFloat(prescriptionItem!.unit_price)).toEqual(5000);
    expect(parseFloat(prescriptionItem!.total_price)).toEqual(10000);
  });

  it('should throw error when patient not found', async () => {
    const invalidInput = {
      ...testInput,
      patient_id: 999999
    };

    expect(createBill(invalidInput)).rejects.toThrow(/patient not found/i);
  });

  it('should throw error when service not found', async () => {
    const invalidInput = {
      ...testInput,
      items: [{
        service_id: 999999,
        prescription_id: null,
        description: 'Invalid Service',
        quantity: 1,
        unit_price: 50000
      }]
    };

    expect(createBill(invalidInput)).rejects.toThrow(/service.*not found/i);
  });

  it('should throw error when prescription not found', async () => {
    const invalidInput = {
      ...testInput,
      items: [{
        service_id: null,
        prescription_id: 999999,
        description: 'Invalid Prescription',
        quantity: 1,
        unit_price: 25000
      }]
    };

    expect(createBill(invalidInput)).rejects.toThrow(/prescription.*not found/i);
  });

  it('should handle bill with only service items', async () => {
    const serviceOnlyInput = {
      ...testInput,
      items: [{
        service_id: testServiceId,
        prescription_id: null,
        description: 'Konsultasi Only',
        quantity: 1,
        unit_price: 150000
      }]
    };

    const result = await createBill(serviceOnlyInput);

    expect(result.total_amount).toEqual(150000);
    expect(typeof result.total_amount).toBe('number');

    // Verify bill items
    const billItems = await db.select()
      .from(billItemsTable)
      .where(eq(billItemsTable.bill_id, result.id))
      .execute();

    expect(billItems).toHaveLength(1);
    expect(billItems[0].service_id).toEqual(testServiceId);
    expect(billItems[0].prescription_id).toBeNull();
  });
});
