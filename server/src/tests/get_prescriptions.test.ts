
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable, prescriptionsTable } from '../db/schema';
import { getPrescriptions } from '../handlers/get_prescriptions';

describe('getPrescriptions', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no prescriptions exist', async () => {
    const result = await getPrescriptions();
    expect(result).toEqual([]);
  });

  it('should fetch all prescriptions without status filter', async () => {
    // Create test user (doctor)
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'dr_test',
        password: 'password123',
        full_name: 'Dr. Test',
        role: 'dokter',
        is_active: true
      })
      .returning()
      .execute();

    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'John Doe',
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

    // Create test prescriptions
    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '150.50',
        status: 'pending'
      })
      .execute();

    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '200.75',
        status: 'dispensed'
      })
      .execute();

    const result = await getPrescriptions();

    expect(result).toHaveLength(2);
    expect(result[0].patient_id).toEqual(patientResult[0].id);
    expect(result[0].doctor_id).toEqual(doctorResult[0].id);
    expect(typeof result[0].total_amount).toBe('number');
    expect(result[0].total_amount).toEqual(150.50);
    expect(result[0].status).toEqual('pending');
    expect(result[0].created_at).toBeInstanceOf(Date);

    expect(result[1].total_amount).toEqual(200.75);
    expect(result[1].status).toEqual('dispensed');
  });

  it('should filter prescriptions by status', async () => {
    // Create test user (doctor)
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'dr_test',
        password: 'password123',
        full_name: 'Dr. Test',
        role: 'dokter',
        is_active: true
      })
      .returning()
      .execute();

    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'John Doe',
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

    // Create prescriptions with different statuses
    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '150.50',
        status: 'pending'
      })
      .execute();

    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '200.75',
        status: 'dispensed'
      })
      .execute();

    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '75.25',
        status: 'pending'
      })
      .execute();

    // Filter by 'pending' status
    const pendingResult = await getPrescriptions('pending');
    expect(pendingResult).toHaveLength(2);
    pendingResult.forEach(prescription => {
      expect(prescription.status).toEqual('pending');
      expect(typeof prescription.total_amount).toBe('number');
    });

    // Filter by 'dispensed' status
    const dispensedResult = await getPrescriptions('dispensed');
    expect(dispensedResult).toHaveLength(1);
    expect(dispensedResult[0].status).toEqual('dispensed');
    expect(dispensedResult[0].total_amount).toEqual(200.75);
  });

  it('should return empty array for invalid status', async () => {
    // Create test data first
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'dr_test',
        password: 'password123',
        full_name: 'Dr. Test',
        role: 'dokter',
        is_active: true
      })
      .returning()
      .execute();

    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'John Doe',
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

    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '150.50',
        status: 'pending'
      })
      .execute();

    // Search for invalid status - should return empty array without database error
    const result = await getPrescriptions('nonexistent');
    expect(result).toEqual([]);
  });

  it('should handle prescriptions with all required fields', async () => {
    // Create test user (doctor)
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'dr_test',
        password: 'password123',
        full_name: 'Dr. Test',
        role: 'dokter',
        is_active: true
      })
      .returning()
      .execute();

    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'John Doe',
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

    // Create prescription
    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        medical_record_id: null,
        total_amount: '299.99',
        status: 'pending'
      })
      .execute();

    const result = await getPrescriptions();

    expect(result).toHaveLength(1);
    const prescription = result[0];
    
    // Verify all required fields are present and correctly typed
    expect(prescription.id).toBeDefined();
    expect(prescription.patient_id).toEqual(patientResult[0].id);
    expect(prescription.doctor_id).toEqual(doctorResult[0].id);
    expect(prescription.medical_record_id).toBeNull();
    expect(prescription.total_amount).toEqual(299.99);
    expect(typeof prescription.total_amount).toBe('number');
    expect(prescription.status).toEqual('pending');
    expect(prescription.created_at).toBeInstanceOf(Date);
  });
});
