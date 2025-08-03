
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable, medicalRecordsTable } from '../db/schema';
import { getMedicalRecords } from '../handlers/get_medical_records';
import { type CreateUserInput, type CreatePatientInput, type CreateMedicalRecordInput } from '../schema';

const testDoctor: CreateUserInput = {
  username: 'test_doctor',
  password: 'password123',
  full_name: 'Dr. Test Doctor',
  role: 'dokter'
};

const testPatient1: CreatePatientInput = {
  full_name: 'Patient One',
  date_of_birth: new Date('1990-01-01'),
  gender: 'laki-laki',
  phone_number: '081234567890',
  address: 'Test Address 1',
  blood_type: 'A+',
  allergies: null,
  medical_history: null
};

const testPatient2: CreatePatientInput = {
  full_name: 'Patient Two',
  date_of_birth: new Date('1985-05-15'),
  gender: 'perempuan',
  phone_number: '081234567891',
  address: 'Test Address 2',
  blood_type: 'B+',
  allergies: null,
  medical_history: null
};

describe('getMedicalRecords', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all medical records when no patient filter is provided', async () => {
    // Create test doctor
    const [doctor] = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    // Create test patients
    const [patient1] = await db.insert(patientsTable)
      .values({
        ...testPatient1,
        patient_code: 'P001',
        date_of_birth: '1990-01-01'
      })
      .returning()
      .execute();

    const [patient2] = await db.insert(patientsTable)
      .values({
        ...testPatient2,
        patient_code: 'P002',
        date_of_birth: '1985-05-15'
      })
      .returning()
      .execute();

    // Create test medical records
    const medicalRecord1: CreateMedicalRecordInput = {
      patient_id: patient1.id,
      doctor_id: doctor.id,
      appointment_id: null,
      diagnosis: 'Common Cold',
      symptoms: 'Fever, cough, runny nose',
      medical_actions: 'Rest and medication',
      notes: 'Follow up in 1 week'
    };

    const medicalRecord2: CreateMedicalRecordInput = {
      patient_id: patient2.id,
      doctor_id: doctor.id,
      appointment_id: null,
      diagnosis: 'Hypertension',
      symptoms: 'High blood pressure, headache',
      medical_actions: 'Blood pressure medication',
      notes: 'Monitor blood pressure daily'
    };

    await db.insert(medicalRecordsTable)
      .values([medicalRecord1, medicalRecord2])
      .execute();

    const results = await getMedicalRecords();

    expect(results).toHaveLength(2);
    expect(results[0].diagnosis).toEqual('Common Cold');
    expect(results[0].symptoms).toEqual('Fever, cough, runny nose');
    expect(results[0].medical_actions).toEqual('Rest and medication');
    expect(results[0].notes).toEqual('Follow up in 1 week');
    expect(results[0].patient_id).toEqual(patient1.id);
    expect(results[0].doctor_id).toEqual(doctor.id);
    expect(results[0].created_at).toBeInstanceOf(Date);

    expect(results[1].diagnosis).toEqual('Hypertension');
    expect(results[1].patient_id).toEqual(patient2.id);
  });

  it('should return medical records filtered by patient ID', async () => {
    // Create test doctor
    const [doctor] = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    // Create test patients
    const [patient1] = await db.insert(patientsTable)
      .values({
        ...testPatient1,
        patient_code: 'P001',
        date_of_birth: '1990-01-01'
      })
      .returning()
      .execute();

    const [patient2] = await db.insert(patientsTable)
      .values({
        ...testPatient2,
        patient_code: 'P002',
        date_of_birth: '1985-05-15'
      })
      .returning()
      .execute();

    // Create medical records for both patients
    const medicalRecord1: CreateMedicalRecordInput = {
      patient_id: patient1.id,
      doctor_id: doctor.id,
      appointment_id: null,
      diagnosis: 'Common Cold',
      symptoms: 'Fever, cough',
      medical_actions: 'Rest and medication',
      notes: null
    };

    const medicalRecord2: CreateMedicalRecordInput = {
      patient_id: patient2.id,
      doctor_id: doctor.id,
      appointment_id: null,
      diagnosis: 'Hypertension',
      symptoms: 'High blood pressure',
      medical_actions: 'Blood pressure medication',
      notes: null
    };

    await db.insert(medicalRecordsTable)
      .values([medicalRecord1, medicalRecord2])
      .execute();

    // Get medical records for patient1 only
    const results = await getMedicalRecords(patient1.id);

    expect(results).toHaveLength(1);
    expect(results[0].patient_id).toEqual(patient1.id);
    expect(results[0].diagnosis).toEqual('Common Cold');
    expect(results[0].symptoms).toEqual('Fever, cough');
  });

  it('should return empty array when no medical records exist', async () => {
    const results = await getMedicalRecords();
    expect(results).toHaveLength(0);
  });

  it('should return empty array when filtering by non-existent patient ID', async () => {
    // Create test doctor
    const [doctor] = await db.insert(usersTable)
      .values(testDoctor)
      .returning()
      .execute();

    // Create test patient
    const [patient] = await db.insert(patientsTable)
      .values({
        ...testPatient1,
        patient_code: 'P001',
        date_of_birth: '1990-01-01'
      })
      .returning()
      .execute();

    // Create medical record
    const medicalRecord: CreateMedicalRecordInput = {
      patient_id: patient.id,
      doctor_id: doctor.id,
      appointment_id: null,
      diagnosis: 'Common Cold',
      symptoms: 'Fever, cough',
      medical_actions: 'Rest and medication',
      notes: null
    };

    await db.insert(medicalRecordsTable)
      .values(medicalRecord)
      .execute();

    // Search for non-existent patient
    const results = await getMedicalRecords(99999);
    expect(results).toHaveLength(0);
  });
});
