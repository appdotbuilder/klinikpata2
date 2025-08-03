
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { medicalRecordsTable, patientsTable, usersTable, appointmentsTable } from '../db/schema';
import { type CreateMedicalRecordInput } from '../schema';
import { createMedicalRecord } from '../handlers/create_medical_record';
import { eq } from 'drizzle-orm';

// Test data
const testPatient = {
  patient_code: 'P001',
  full_name: 'Test Patient',
  date_of_birth: '1990-01-01', // Use string format for date column
  gender: 'laki-laki' as const,
  phone_number: '081234567890',
  address: 'Test Address',
  blood_type: 'A+' as const,
  allergies: null,
  medical_history: null
};

const testDoctor = {
  username: 'dr_test',
  password: 'hashedpassword',
  full_name: 'Dr. Test',
  role: 'dokter' as const
};

const testReceptionist = {
  username: 'receptionist_test',
  password: 'hashedpassword',
  full_name: 'Receptionist Test',
  role: 'resepsionis' as const
};

describe('createMedicalRecord', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a medical record successfully', async () => {
    // Create patient and doctor first
    const patientResult = await db.insert(patientsTable)
      .values(testPatient)
      .returning()
      .execute();

    const doctorResult = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    const input: CreateMedicalRecordInput = {
      patient_id: patientResult[0].id,
      doctor_id: doctorResult[0].id,
      appointment_id: null,
      diagnosis: 'Common cold',
      symptoms: 'Fever, cough, runny nose',
      medical_actions: 'Rest and medication',
      notes: 'Follow up in 3 days'
    };

    const result = await createMedicalRecord(input);

    expect(result.id).toBeDefined();
    expect(result.patient_id).toEqual(patientResult[0].id);
    expect(result.doctor_id).toEqual(doctorResult[0].id);
    expect(result.appointment_id).toBeNull();
    expect(result.diagnosis).toEqual('Common cold');
    expect(result.symptoms).toEqual('Fever, cough, runny nose');
    expect(result.medical_actions).toEqual('Rest and medication');
    expect(result.notes).toEqual('Follow up in 3 days');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create medical record with appointment link', async () => {
    // Create patient and doctor first
    const patientResult = await db.insert(patientsTable)
      .values(testPatient)
      .returning()
      .execute();

    const doctorResult = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    // Create appointment
    const appointmentResult = await db.insert(appointmentsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        appointment_date: new Date(),
        status: 'berlangsung',
        notes: null
      })
      .returning()
      .execute();

    const input: CreateMedicalRecordInput = {
      patient_id: patientResult[0].id,
      doctor_id: doctorResult[0].id,
      appointment_id: appointmentResult[0].id,
      diagnosis: 'Hypertension',
      symptoms: 'High blood pressure',
      medical_actions: 'Prescribed medication',
      notes: 'Monitor blood pressure weekly'
    };

    const result = await createMedicalRecord(input);

    expect(result.appointment_id).toEqual(appointmentResult[0].id);
    expect(result.diagnosis).toEqual('Hypertension');
  });

  it('should save medical record to database', async () => {
    // Create patient and doctor first
    const patientResult = await db.insert(patientsTable)
      .values(testPatient)
      .returning()
      .execute();

    const doctorResult = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    const input: CreateMedicalRecordInput = {
      patient_id: patientResult[0].id,
      doctor_id: doctorResult[0].id,
      appointment_id: null,
      diagnosis: 'Diabetes',
      symptoms: 'High blood sugar',
      medical_actions: 'Diet control and medication',
      notes: 'Regular checkups needed'
    };

    const result = await createMedicalRecord(input);

    // Verify record exists in database
    const records = await db.select()
      .from(medicalRecordsTable)
      .where(eq(medicalRecordsTable.id, result.id))
      .execute();

    expect(records).toHaveLength(1);
    expect(records[0].patient_id).toEqual(patientResult[0].id);
    expect(records[0].doctor_id).toEqual(doctorResult[0].id);
    expect(records[0].diagnosis).toEqual('Diabetes');
    expect(records[0].symptoms).toEqual('High blood sugar');
    expect(records[0].medical_actions).toEqual('Diet control and medication');
    expect(records[0].notes).toEqual('Regular checkups needed');
    expect(records[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when patient does not exist', async () => {
    // Create doctor only
    const doctorResult = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    const input: CreateMedicalRecordInput = {
      patient_id: 9999, // Non-existent patient ID
      doctor_id: doctorResult[0].id,
      appointment_id: null,
      diagnosis: 'Test diagnosis',
      symptoms: 'Test symptoms',
      medical_actions: 'Test actions',
      notes: 'Test notes'
    };

    expect(createMedicalRecord(input)).rejects.toThrow(/patient not found/i);
  });

  it('should throw error when doctor does not exist', async () => {
    // Create patient only
    const patientResult = await db.insert(patientsTable)
      .values(testPatient)
      .returning()
      .execute();

    const input: CreateMedicalRecordInput = {
      patient_id: patientResult[0].id,
      doctor_id: 9999, // Non-existent doctor ID
      appointment_id: null,
      diagnosis: 'Test diagnosis',
      symptoms: 'Test symptoms',
      medical_actions: 'Test actions',
      notes: 'Test notes'
    };

    expect(createMedicalRecord(input)).rejects.toThrow(/doctor not found/i);
  });

  it('should throw error when user is not a doctor', async () => {
    // Create patient and receptionist
    const patientResult = await db.insert(patientsTable)
      .values(testPatient)
      .returning()
      .execute();

    const receptionistResult = await db.insert(usersTable)
      .values(testReceptionist)
      .returning()
      .execute();

    const input: CreateMedicalRecordInput = {
      patient_id: patientResult[0].id,
      doctor_id: receptionistResult[0].id, // Receptionist, not doctor
      appointment_id: null,
      diagnosis: 'Test diagnosis',
      symptoms: 'Test symptoms',
      medical_actions: 'Test actions',
      notes: 'Test notes'
    };

    expect(createMedicalRecord(input)).rejects.toThrow(/user is not a doctor/i);
  });

  it('should throw error when appointment does not exist', async () => {
    // Create patient and doctor
    const patientResult = await db.insert(patientsTable)
      .values(testPatient)
      .returning()
      .execute();

    const doctorResult = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    const input: CreateMedicalRecordInput = {
      patient_id: patientResult[0].id,
      doctor_id: doctorResult[0].id,
      appointment_id: 9999, // Non-existent appointment ID
      diagnosis: 'Test diagnosis',
      symptoms: 'Test symptoms',
      medical_actions: 'Test actions',
      notes: 'Test notes'
    };

    expect(createMedicalRecord(input)).rejects.toThrow(/appointment not found/i);
  });
});
