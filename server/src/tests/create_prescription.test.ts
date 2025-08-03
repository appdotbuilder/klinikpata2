
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { prescriptionsTable, prescriptionItemsTable, medicinesTable, usersTable, patientsTable, medicalRecordsTable } from '../db/schema';
import { type CreatePrescriptionInput } from '../schema';
import { createPrescription } from '../handlers/create_prescription';
import { eq } from 'drizzle-orm';

describe('createPrescription', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testPatientId: number;
  let testDoctorId: number;
  let testMedicalRecordId: number;
  let testMedicineId: number;

  beforeEach(async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '08123456789',
        address: 'Test Address'
      })
      .returning()
      .execute();
    testPatientId = patientResult[0].id;

    // Create test doctor
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password',
        full_name: 'Dr. Test',
        role: 'dokter'
      })
      .returning()
      .execute();
    testDoctorId = doctorResult[0].id;

    // Create test medical record
    const medicalRecordResult = await db.insert(medicalRecordsTable)
      .values({
        patient_id: testPatientId,
        doctor_id: testDoctorId,
        diagnosis: 'Test diagnosis',
        symptoms: 'Test symptoms',
        medical_actions: 'Test actions'
      })
      .returning()
      .execute();
    testMedicalRecordId = medicalRecordResult[0].id;

    // Create test medicine
    const medicineResult = await db.insert(medicinesTable)
      .values({
        name: 'Test Medicine',
        unit: 'tablet',
        stock_quantity: 100,
        price: '10.50'
      })
      .returning()
      .execute();
    testMedicineId = medicineResult[0].id;
  });

  const testInput: CreatePrescriptionInput = {
    patient_id: 0, // Will be set in beforeEach
    doctor_id: 0, // Will be set in beforeEach
    medical_record_id: 0, // Will be set in beforeEach
    items: [
      {
        medicine_id: 0, // Will be set in beforeEach
        quantity: 5,
        instructions: 'Take 1 tablet twice daily'
      }
    ]
  };

  it('should create a prescription with items', async () => {
    const input = {
      ...testInput,
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      medical_record_id: testMedicalRecordId,
      items: [
        {
          medicine_id: testMedicineId,
          quantity: 5,
          instructions: 'Take 1 tablet twice daily'
        }
      ]
    };

    const result = await createPrescription(input);

    // Basic field validation
    expect(result.patient_id).toEqual(testPatientId);
    expect(result.doctor_id).toEqual(testDoctorId);
    expect(result.medical_record_id).toEqual(testMedicalRecordId);
    expect(result.total_amount).toEqual(52.5); // 10.50 * 5
    expect(result.status).toEqual('pending');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(typeof result.total_amount).toBe('number');
  });

  it('should save prescription to database', async () => {
    const input = {
      ...testInput,
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      medical_record_id: testMedicalRecordId,
      items: [
        {
          medicine_id: testMedicineId,
          quantity: 5,
          instructions: 'Take 1 tablet twice daily'
        }
      ]
    };

    const result = await createPrescription(input);

    // Verify prescription was saved
    const prescriptions = await db.select()
      .from(prescriptionsTable)
      .where(eq(prescriptionsTable.id, result.id))
      .execute();

    expect(prescriptions).toHaveLength(1);
    expect(prescriptions[0].patient_id).toEqual(testPatientId);
    expect(prescriptions[0].doctor_id).toEqual(testDoctorId);
    expect(parseFloat(prescriptions[0].total_amount)).toEqual(52.5);
    expect(prescriptions[0].status).toEqual('pending');
  });

  it('should create prescription items', async () => {
    const input = {
      ...testInput,
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      medical_record_id: testMedicalRecordId,
      items: [
        {
          medicine_id: testMedicineId,
          quantity: 5,
          instructions: 'Take 1 tablet twice daily'
        }
      ]
    };

    const result = await createPrescription(input);

    // Verify prescription items were created
    const items = await db.select()
      .from(prescriptionItemsTable)
      .where(eq(prescriptionItemsTable.prescription_id, result.id))
      .execute();

    expect(items).toHaveLength(1);
    expect(items[0].medicine_id).toEqual(testMedicineId);
    expect(items[0].quantity).toEqual(5);
    expect(parseFloat(items[0].price)).toEqual(10.5);
    expect(items[0].instructions).toEqual('Take 1 tablet twice daily');
  });

  it('should update medicine stock', async () => {
    const input = {
      ...testInput,
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      medical_record_id: testMedicalRecordId,
      items: [
        {
          medicine_id: testMedicineId,
          quantity: 5,
          instructions: 'Take 1 tablet twice daily'
        }
      ]
    };

    await createPrescription(input);

    // Verify medicine stock was updated
    const medicine = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, testMedicineId))
      .execute();

    expect(medicine[0].stock_quantity).toEqual(95); // 100 - 5
  });

  it('should calculate total amount correctly for multiple items', async () => {
    // Create second medicine
    const medicine2Result = await db.insert(medicinesTable)
      .values({
        name: 'Test Medicine 2',
        unit: 'ml',
        stock_quantity: 50,
        price: '25.00'
      })
      .returning()
      .execute();

    const input = {
      ...testInput,
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      medical_record_id: testMedicalRecordId,
      items: [
        {
          medicine_id: testMedicineId,
          quantity: 3,
          instructions: 'Take 1 tablet daily'
        },
        {
          medicine_id: medicine2Result[0].id,
          quantity: 2,
          instructions: 'Apply 5ml twice daily'
        }
      ]
    };

    const result = await createPrescription(input);

    // Verify total calculation: (10.50 * 3) + (25.00 * 2) = 31.5 + 50 = 81.5
    expect(result.total_amount).toEqual(81.5);
  });

  it('should throw error when medicine does not exist', async () => {
    const input = {
      ...testInput,
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      medical_record_id: testMedicalRecordId,
      items: [
        {
          medicine_id: 99999, // Non-existent medicine
          quantity: 5,
          instructions: 'Take 1 tablet twice daily'
        }
      ]
    };

    expect(createPrescription(input)).rejects.toThrow(/Medicine with ID 99999 not found/i);
  });

  it('should throw error when insufficient stock', async () => {
    const input = {
      ...testInput,
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      medical_record_id: testMedicalRecordId,
      items: [
        {
          medicine_id: testMedicineId,
          quantity: 150, // More than available stock (100)
          instructions: 'Take 1 tablet twice daily'
        }
      ]
    };

    expect(createPrescription(input)).rejects.toThrow(/Insufficient stock/i);
  });
});
