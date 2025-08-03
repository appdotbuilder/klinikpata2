
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable, usersTable, appointmentsTable, medicalRecordsTable, prescriptionsTable, billsTable } from '../db/schema';
import { type CreatePatientInput, type CreateUserInput } from '../schema';
import { deletePatient } from '../handlers/delete_patient';
import { eq } from 'drizzle-orm';

// Test data
const testUser: CreateUserInput = {
  username: 'test_doctor',
  password: 'password123',
  full_name: 'Dr. Test',
  role: 'dokter'
};

const testPatient: CreatePatientInput = {
  full_name: 'John Doe',
  date_of_birth: new Date('1990-01-01'),
  gender: 'laki-laki',
  phone_number: '08123456789',
  address: '123 Test Street',
  blood_type: 'A+',
  allergies: null,
  medical_history: null
};

describe('deletePatient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete patient when no related records exist', async () => {
    // Create patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: testPatient.full_name,
        date_of_birth: '1990-01-01', // Use string format for date
        gender: testPatient.gender,
        phone_number: testPatient.phone_number,
        address: testPatient.address,
        blood_type: testPatient.blood_type,
        allergies: testPatient.allergies,
        medical_history: testPatient.medical_history
      })
      .returning()
      .execute();

    const patientId = patientResult[0].id;

    // Delete patient
    const result = await deletePatient(patientId);

    // Verify deletion succeeded
    expect(result).toBe(true);

    // Verify patient no longer exists in database
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId))
      .execute();

    expect(patients).toHaveLength(0);
  });

  it('should return false when patient does not exist', async () => {
    const result = await deletePatient(999);
    expect(result).toBe(false);
  });

  it('should prevent deletion when patient has appointments', async () => {
    // Create doctor user
    const userResult = await db.insert(usersTable)
      .values({
        username: testUser.username,
        password: testUser.password,
        full_name: testUser.full_name,
        role: testUser.role
      })
      .returning()
      .execute();

    const doctorId = userResult[0].id;

    // Create patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P002',
        full_name: testPatient.full_name,
        date_of_birth: '1990-01-01', // Use string format for date
        gender: testPatient.gender,
        phone_number: testPatient.phone_number,
        address: testPatient.address,
        blood_type: testPatient.blood_type,
        allergies: testPatient.allergies,
        medical_history: testPatient.medical_history
      })
      .returning()
      .execute();

    const patientId = patientResult[0].id;

    // Create appointment
    await db.insert(appointmentsTable)
      .values({
        patient_id: patientId,
        doctor_id: doctorId,
        appointment_date: new Date(),
        notes: null
      })
      .execute();

    // Attempt to delete patient
    const result = await deletePatient(patientId);

    // Verify deletion was prevented
    expect(result).toBe(false);

    // Verify patient still exists in database
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId))
      .execute();

    expect(patients).toHaveLength(1);
  });

  it('should prevent deletion when patient has medical records', async () => {
    // Create doctor user
    const userResult = await db.insert(usersTable)
      .values({
        username: testUser.username,
        password: testUser.password,
        full_name: testUser.full_name,
        role: testUser.role
      })
      .returning()
      .execute();

    const doctorId = userResult[0].id;

    // Create patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P003',
        full_name: testPatient.full_name,
        date_of_birth: '1990-01-01', // Use string format for date
        gender: testPatient.gender,
        phone_number: testPatient.phone_number,
        address: testPatient.address,
        blood_type: testPatient.blood_type,
        allergies: testPatient.allergies,
        medical_history: testPatient.medical_history
      })
      .returning()
      .execute();

    const patientId = patientResult[0].id;

    // Create medical record
    await db.insert(medicalRecordsTable)
      .values({
        patient_id: patientId,
        doctor_id: doctorId,
        appointment_id: null,
        diagnosis: 'Test diagnosis',
        symptoms: 'Test symptoms',
        medical_actions: 'Test actions',
        notes: null
      })
      .execute();

    // Attempt to delete patient
    const result = await deletePatient(patientId);

    // Verify deletion was prevented
    expect(result).toBe(false);

    // Verify patient still exists in database
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId))
      .execute();

    expect(patients).toHaveLength(1);
  });

  it('should prevent deletion when patient has prescriptions', async () => {
    // Create doctor user
    const userResult = await db.insert(usersTable)
      .values({
        username: testUser.username,
        password: testUser.password,
        full_name: testUser.full_name,
        role: testUser.role
      })
      .returning()
      .execute();

    const doctorId = userResult[0].id;

    // Create patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P004',
        full_name: testPatient.full_name,
        date_of_birth: '1990-01-01', // Use string format for date
        gender: testPatient.gender,
        phone_number: testPatient.phone_number,
        address: testPatient.address,
        blood_type: testPatient.blood_type,
        allergies: testPatient.allergies,
        medical_history: testPatient.medical_history
      })
      .returning()
      .execute();

    const patientId = patientResult[0].id;

    // Create prescription
    await db.insert(prescriptionsTable)
      .values({
        patient_id: patientId,
        doctor_id: doctorId,
        medical_record_id: null,
        total_amount: '100.00',
        status: 'pending'
      })
      .execute();

    // Attempt to delete patient
    const result = await deletePatient(patientId);

    // Verify deletion was prevented
    expect(result).toBe(false);

    // Verify patient still exists in database
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId))
      .execute();

    expect(patients).toHaveLength(1);
  });

  it('should prevent deletion when patient has bills', async () => {
    // Create patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P005',
        full_name: testPatient.full_name,
        date_of_birth: '1990-01-01', // Use string format for date
        gender: testPatient.gender,
        phone_number: testPatient.phone_number,
        address: testPatient.address,
        blood_type: testPatient.blood_type,
        allergies: testPatient.allergies,
        medical_history: testPatient.medical_history
      })
      .returning()
      .execute();

    const patientId = patientResult[0].id;

    // Create bill
    await db.insert(billsTable)
      .values({
        patient_id: patientId,
        appointment_id: null,
        total_amount: '150.00',
        paid_amount: '0.00',
        payment_status: 'belum_bayar',
        payment_method: null
      })
      .execute();

    // Attempt to delete patient
    const result = await deletePatient(patientId);

    // Verify deletion was prevented
    expect(result).toBe(false);

    // Verify patient still exists in database
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId))
      .execute();

    expect(patients).toHaveLength(1);
  });
});
