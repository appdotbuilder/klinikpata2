
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type CreatePatientInput } from '../schema';
import { createPatient } from '../handlers/create_patient';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreatePatientInput = {
  full_name: 'John Doe',
  date_of_birth: new Date('1990-05-15'),
  gender: 'laki-laki',
  phone_number: '081234567890',
  address: 'Jl. Merdeka No. 123, Jakarta',
  blood_type: 'A+',
  allergies: 'Seafood allergy',
  medical_history: 'Previous surgery in 2020'
};

describe('createPatient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a patient with auto-generated patient code', async () => {
    const result = await createPatient(testInput);

    // Basic field validation
    expect(result.full_name).toEqual('John Doe');
    expect(result.date_of_birth).toEqual(new Date('1990-05-15'));
    expect(result.gender).toEqual('laki-laki');
    expect(result.phone_number).toEqual('081234567890');
    expect(result.address).toEqual('Jl. Merdeka No. 123, Jakarta');
    expect(result.blood_type).toEqual('A+');
    expect(result.allergies).toEqual('Seafood allergy');
    expect(result.medical_history).toEqual('Previous surgery in 2020');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.patient_code).toEqual('PAT001');
  });

  it('should save patient to database', async () => {
    const result = await createPatient(testInput);

    // Query using proper drizzle syntax
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, result.id))
      .execute();

    expect(patients).toHaveLength(1);
    expect(patients[0].full_name).toEqual('John Doe');
    expect(patients[0].patient_code).toEqual('PAT001');
    expect(patients[0].gender).toEqual('laki-laki');
    expect(patients[0].phone_number).toEqual('081234567890');
    expect(patients[0].date_of_birth).toEqual('1990-05-15'); // Database stores as string
    expect(patients[0].created_at).toBeInstanceOf(Date);
  });

  it('should generate sequential patient codes', async () => {
    // Create first patient
    const firstPatient = await createPatient(testInput);
    expect(firstPatient.patient_code).toEqual('PAT001');

    // Create second patient
    const secondInput: CreatePatientInput = {
      ...testInput,
      full_name: 'Jane Smith',
      phone_number: '087654321098'
    };
    const secondPatient = await createPatient(secondInput);
    expect(secondPatient.patient_code).toEqual('PAT002');

    // Create third patient
    const thirdInput: CreatePatientInput = {
      ...testInput,
      full_name: 'Bob Wilson',
      phone_number: '089876543210'
    };
    const thirdPatient = await createPatient(thirdInput);
    expect(thirdPatient.patient_code).toEqual('PAT003');
  });

  it('should handle nullable fields correctly', async () => {
    const inputWithNulls: CreatePatientInput = {
      full_name: 'Minimal Patient',
      date_of_birth: new Date('1985-12-01'),
      gender: 'perempuan',
      phone_number: '081111111111',
      address: 'Jl. Simple No. 1',
      blood_type: null,
      allergies: null,
      medical_history: null
    };

    const result = await createPatient(inputWithNulls);

    expect(result.full_name).toEqual('Minimal Patient');
    expect(result.date_of_birth).toEqual(new Date('1985-12-01'));
    expect(result.blood_type).toBeNull();
    expect(result.allergies).toBeNull();
    expect(result.medical_history).toBeNull();
    expect(result.patient_code).toEqual('PAT001');
  });

  it('should handle different blood types correctly', async () => {
    const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
    
    for (let i = 0; i < bloodTypes.length; i++) {
      const input: CreatePatientInput = {
        ...testInput,
        full_name: `Patient ${i + 1}`,
        phone_number: `081${i.toString().padStart(8, '0')}`,
        blood_type: bloodTypes[i]
      };

      const result = await createPatient(input);
      expect(result.blood_type).toEqual(bloodTypes[i]);
      expect(result.patient_code).toEqual(`PAT${(i + 1).toString().padStart(3, '0')}`);
    }
  });

  it('should handle date conversion correctly', async () => {
    const testDate = new Date('1995-03-20');
    const input: CreatePatientInput = {
      ...testInput,
      date_of_birth: testDate
    };

    const result = await createPatient(input);

    // Result should have Date object
    expect(result.date_of_birth).toBeInstanceOf(Date);
    expect(result.date_of_birth.getFullYear()).toEqual(1995);
    expect(result.date_of_birth.getMonth()).toEqual(2); // March is month 2 (0-indexed)
    expect(result.date_of_birth.getDate()).toEqual(20);
  });
});
