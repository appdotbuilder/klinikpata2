
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type CreatePatientInput } from '../schema';
import { getPatients } from '../handlers/get_patients';

// Test patient data
const testPatient1: CreatePatientInput = {
  full_name: 'John Doe',
  date_of_birth: new Date('1990-01-15'),
  gender: 'laki-laki',
  phone_number: '081234567890',
  address: '123 Main Street, Jakarta',
  blood_type: 'O+',
  allergies: 'Peanuts',
  medical_history: 'No significant history'
};

const testPatient2: CreatePatientInput = {
  full_name: 'Jane Smith',
  date_of_birth: new Date('1985-05-20'),
  gender: 'perempuan',
  phone_number: '081987654321',
  address: '456 Oak Avenue, Bandung',
  blood_type: 'A+',
  allergies: null,
  medical_history: 'Diabetes Type 2'
};

const testPatient3: CreatePatientInput = {
  full_name: 'Bob Wilson',
  date_of_birth: new Date('1992-12-03'),
  gender: 'laki-laki',
  phone_number: '081555123456',
  address: '789 Pine Road, Surabaya',
  blood_type: null,
  allergies: 'Shellfish, Dust',
  medical_history: null
};

describe('getPatients', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no patients exist', async () => {
    const result = await getPatients();

    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return all patients when they exist', async () => {
    // Create test patients
    await db.insert(patientsTable).values([
      {
        patient_code: 'P001',
        full_name: testPatient1.full_name,
        date_of_birth: testPatient1.date_of_birth.toISOString().split('T')[0],
        gender: testPatient1.gender,
        phone_number: testPatient1.phone_number,
        address: testPatient1.address,
        blood_type: testPatient1.blood_type,
        allergies: testPatient1.allergies,
        medical_history: testPatient1.medical_history
      },
      {
        patient_code: 'P002',
        full_name: testPatient2.full_name,
        date_of_birth: testPatient2.date_of_birth.toISOString().split('T')[0],
        gender: testPatient2.gender,
        phone_number: testPatient2.phone_number,
        address: testPatient2.address,
        blood_type: testPatient2.blood_type,
        allergies: testPatient2.allergies,
        medical_history: testPatient2.medical_history
      }
    ]).execute();

    const result = await getPatients();

    expect(result).toHaveLength(2);
    expect(result[0].full_name).toBe('John Doe');
    expect(result[0].gender).toBe('laki-laki');
    expect(result[0].blood_type).toBe('O+');
    expect(result[0].allergies).toBe('Peanuts');
    expect(result[0].date_of_birth).toBeInstanceOf(Date);
    expect(result[0].created_at).toBeInstanceOf(Date);
    
    expect(result[1].full_name).toBe('Jane Smith');
    expect(result[1].gender).toBe('perempuan');
    expect(result[1].blood_type).toBe('A+');
    expect(result[1].medical_history).toBe('Diabetes Type 2');
  });

  it('should handle null values correctly', async () => {
    // Create patient with null values
    await db.insert(patientsTable).values({
      patient_code: 'P003',
      full_name: testPatient3.full_name,
      date_of_birth: testPatient3.date_of_birth.toISOString().split('T')[0],
      gender: testPatient3.gender,
      phone_number: testPatient3.phone_number,
      address: testPatient3.address,
      blood_type: testPatient3.blood_type,
      allergies: testPatient3.allergies,
      medical_history: testPatient3.medical_history
    }).execute();

    const result = await getPatients();

    expect(result).toHaveLength(1);
    expect(result[0].full_name).toBe('Bob Wilson');
    expect(result[0].blood_type).toBeNull();
    expect(result[0].medical_history).toBeNull();
    expect(result[0].allergies).toBe('Shellfish, Dust');
  });

  it('should return patients with all required fields', async () => {
    // Create a patient
    await db.insert(patientsTable).values({
      patient_code: 'P004',
      full_name: testPatient1.full_name,
      date_of_birth: testPatient1.date_of_birth.toISOString().split('T')[0],
      gender: testPatient1.gender,
      phone_number: testPatient1.phone_number,
      address: testPatient1.address,
      blood_type: testPatient1.blood_type,
      allergies: testPatient1.allergies,
      medical_history: testPatient1.medical_history
    }).execute();

    const result = await getPatients();

    expect(result).toHaveLength(1);
    const patient = result[0];

    // Verify all required fields are present
    expect(patient.id).toBeDefined();
    expect(typeof patient.id).toBe('number');
    expect(patient.patient_code).toBeDefined();
    expect(typeof patient.patient_code).toBe('string');
    expect(patient.full_name).toBeDefined();
    expect(typeof patient.full_name).toBe('string');
    expect(patient.date_of_birth).toBeInstanceOf(Date);
    expect(patient.gender).toBeDefined();
    expect(['laki-laki', 'perempuan']).toContain(patient.gender);
    expect(patient.phone_number).toBeDefined();
    expect(typeof patient.phone_number).toBe('string');
    expect(patient.address).toBeDefined();
    expect(typeof patient.address).toBe('string');
    expect(patient.created_at).toBeInstanceOf(Date);
  });

  it('should handle multiple patients with different data combinations', async () => {
    // Create patients with different combinations of optional fields
    await db.insert(patientsTable).values([
      {
        patient_code: 'P005',
        full_name: 'Alice Johnson',
        date_of_birth: '1988-07-10',
        gender: 'perempuan',
        phone_number: '081111222333',
        address: 'Street 1',
        blood_type: 'B-',
        allergies: null,
        medical_history: null
      },
      {
        patient_code: 'P006',
        full_name: 'Charlie Brown',
        date_of_birth: '1995-03-25',
        gender: 'laki-laki',
        phone_number: '081444555666',
        address: 'Street 2',
        blood_type: null,
        allergies: 'Latex',
        medical_history: 'Hypertension'
      }
    ]).execute();

    const result = await getPatients();

    expect(result).toHaveLength(2);
    
    // Verify first patient
    const alice = result.find(p => p.full_name === 'Alice Johnson');
    expect(alice).toBeDefined();
    expect(alice!.blood_type).toBe('B-');
    expect(alice!.allergies).toBeNull();
    expect(alice!.medical_history).toBeNull();
    
    // Verify second patient
    const charlie = result.find(p => p.full_name === 'Charlie Brown');
    expect(charlie).toBeDefined();
    expect(charlie!.blood_type).toBeNull();
    expect(charlie!.allergies).toBe('Latex');
    expect(charlie!.medical_history).toBe('Hypertension');
  });
});
