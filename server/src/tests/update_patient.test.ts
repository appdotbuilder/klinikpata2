
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type CreatePatientInput, type UpdatePatientInput } from '../schema';
import { updatePatient } from '../handlers/update_patient';
import { eq } from 'drizzle-orm';

// Helper function to create a test patient
async function createTestPatient(): Promise<number> {
  const testPatient: CreatePatientInput = {
    full_name: 'John Doe',
    date_of_birth: new Date('1990-01-01'),
    gender: 'laki-laki',
    phone_number: '081234567890',
    address: 'Jl. Test No. 123',
    blood_type: 'A+',
    allergies: 'None',
    medical_history: 'Healthy'
  };

  const result = await db.insert(patientsTable)
    .values({
      patient_code: 'P-001',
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

  return result[0].id;
}

describe('updatePatient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update patient with all fields', async () => {
    const patientId = await createTestPatient();

    const updateInput: UpdatePatientInput = {
      id: patientId,
      full_name: 'Jane Smith',
      date_of_birth: new Date('1985-06-15'),
      gender: 'perempuan',
      phone_number: '089876543210',
      address: 'Jl. Updated No. 456',
      blood_type: 'B-',
      allergies: 'Peanuts',
      medical_history: 'Previous surgery'
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patientId);
    expect(result.full_name).toEqual('Jane Smith');
    expect(result.date_of_birth).toEqual(new Date('1985-06-15'));
    expect(result.gender).toEqual('perempuan');
    expect(result.phone_number).toEqual('089876543210');
    expect(result.address).toEqual('Jl. Updated No. 456');
    expect(result.blood_type).toEqual('B-');
    expect(result.allergies).toEqual('Peanuts');
    expect(result.medical_history).toEqual('Previous surgery');
    expect(result.patient_code).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update patient with partial fields', async () => {
    const patientId = await createTestPatient();

    const updateInput: UpdatePatientInput = {
      id: patientId,
      full_name: 'John Updated',
      phone_number: '081111111111'
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patientId);
    expect(result.full_name).toEqual('John Updated');
    expect(result.phone_number).toEqual('081111111111');
    // Other fields should remain unchanged
    expect(result.gender).toEqual('laki-laki');
    expect(result.address).toEqual('Jl. Test No. 123');
    expect(result.blood_type).toEqual('A+');
  });

  it('should update nullable fields to null', async () => {
    const patientId = await createTestPatient();

    const updateInput: UpdatePatientInput = {
      id: patientId,
      blood_type: null,
      allergies: null,
      medical_history: null
    };

    const result = await updatePatient(updateInput);

    expect(result.id).toEqual(patientId);
    expect(result.blood_type).toBeNull();
    expect(result.allergies).toBeNull();
    expect(result.medical_history).toBeNull();
    // Non-nullable fields should remain unchanged
    expect(result.full_name).toEqual('John Doe');
    expect(result.gender).toEqual('laki-laki');
  });

  it('should save updated patient to database', async () => {
    const patientId = await createTestPatient();

    const updateInput: UpdatePatientInput = {
      id: patientId,
      full_name: 'Database Test',
      address: 'New Address'
    };

    await updatePatient(updateInput);

    // Verify changes are persisted in database
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId))
      .execute();

    expect(patients).toHaveLength(1);
    expect(patients[0].full_name).toEqual('Database Test');
    expect(patients[0].address).toEqual('New Address');
    expect(patients[0].gender).toEqual('laki-laki'); // Unchanged field
  });

  it('should throw error when patient does not exist', async () => {
    const updateInput: UpdatePatientInput = {
      id: 99999,
      full_name: 'Non-existent'
    };

    expect(updatePatient(updateInput))
      .rejects.toThrow(/patient with id 99999 not found/i);
  });

  it('should handle date updates correctly', async () => {
    const patientId = await createTestPatient();

    const newBirthDate = new Date('1992-12-25');
    const updateInput: UpdatePatientInput = {
      id: patientId,
      date_of_birth: newBirthDate
    };

    const result = await updatePatient(updateInput);

    expect(result.date_of_birth).toEqual(newBirthDate);
    expect(result.date_of_birth).toBeInstanceOf(Date);
  });

  it('should preserve date format in database', async () => {
    const patientId = await createTestPatient();

    const newBirthDate = new Date('1995-03-10');
    const updateInput: UpdatePatientInput = {
      id: patientId,
      date_of_birth: newBirthDate
    };

    await updatePatient(updateInput);

    // Check raw database value
    const patients = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId))
      .execute();

    // Database stores date as string in YYYY-MM-DD format
    expect(patients[0].date_of_birth).toEqual('1995-03-10');
  });
});
