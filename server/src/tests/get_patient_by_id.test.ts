
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type CreatePatientInput } from '../schema';
import { getPatientById } from '../handlers/get_patient_by_id';

// Test patient data
const testPatient: CreatePatientInput = {
  full_name: 'John Doe',
  date_of_birth: new Date('1990-01-01'),
  gender: 'laki-laki',
  phone_number: '081234567890',
  address: '123 Main Street',
  blood_type: 'A+',
  allergies: 'Peanuts',
  medical_history: 'No major illnesses'
};

describe('getPatientById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return patient when found', async () => {
    // Create test patient - convert Date to string for database insert
    const inserted = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: testPatient.full_name,
        date_of_birth: testPatient.date_of_birth.toISOString().split('T')[0], // Convert Date to YYYY-MM-DD string
        gender: testPatient.gender,
        phone_number: testPatient.phone_number,
        address: testPatient.address,
        blood_type: testPatient.blood_type,
        allergies: testPatient.allergies,
        medical_history: testPatient.medical_history
      })
      .returning()
      .execute();

    const patientId = inserted[0].id;

    // Test retrieval
    const result = await getPatientById(patientId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(patientId);
    expect(result!.full_name).toEqual('John Doe');
    expect(result!.gender).toEqual('laki-laki');
    expect(result!.phone_number).toEqual('081234567890');
    expect(result!.address).toEqual('123 Main Street');
    expect(result!.blood_type).toEqual('A+');
    expect(result!.allergies).toEqual('Peanuts');
    expect(result!.medical_history).toEqual('No major illnesses');
    expect(result!.patient_code).toEqual('P001');
    expect(result!.date_of_birth).toBeInstanceOf(Date);
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return null when patient not found', async () => {
    const result = await getPatientById(999);

    expect(result).toBeNull();
  });

  it('should handle date fields correctly', async () => {
    // Create test patient
    const inserted = await db.insert(patientsTable)
      .values({
        patient_code: 'P002',
        full_name: testPatient.full_name,
        date_of_birth: testPatient.date_of_birth.toISOString().split('T')[0], // Convert Date to string
        gender: testPatient.gender,
        phone_number: testPatient.phone_number,
        address: testPatient.address,
        blood_type: testPatient.blood_type,
        allergies: testPatient.allergies,
        medical_history: testPatient.medical_history
      })
      .returning()
      .execute();

    const patientId = inserted[0].id;

    // Test date handling
    const result = await getPatientById(patientId);

    expect(result).not.toBeNull();
    expect(result!.date_of_birth).toBeInstanceOf(Date);
    expect(result!.date_of_birth.getFullYear()).toEqual(1990);
    expect(result!.date_of_birth.getMonth()).toEqual(0); // January is 0
    expect(result!.date_of_birth.getDate()).toEqual(1);
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should handle nullable fields correctly', async () => {
    // Create patient with null optional fields
    const minimalPatient = {
      patient_code: 'P003',
      full_name: 'Jane Smith',
      date_of_birth: '1985-05-15', // Use string format directly
      gender: 'perempuan' as const,
      phone_number: '087654321098',
      address: '456 Oak Avenue',
      blood_type: null,
      allergies: null,
      medical_history: null
    };

    const inserted = await db.insert(patientsTable)
      .values(minimalPatient)
      .returning()
      .execute();

    const patientId = inserted[0].id;

    // Test retrieval with null fields
    const result = await getPatientById(patientId);

    expect(result).not.toBeNull();
    expect(result!.full_name).toEqual('Jane Smith');
    expect(result!.blood_type).toBeNull();
    expect(result!.allergies).toBeNull();
    expect(result!.medical_history).toBeNull();
    expect(result!.date_of_birth).toBeInstanceOf(Date);
  });
});
