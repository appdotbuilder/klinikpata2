
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { appointmentsTable, patientsTable, usersTable } from '../db/schema';
import { getAppointments } from '../handlers/get_appointments';

describe('getAppointments', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no appointments exist', async () => {
    const result = await getAppointments();
    expect(result).toEqual([]);
  });

  it('should return all appointments when no filters applied', async () => {
    // Create test data
    const patient = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const doctor = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    const appointmentDate = new Date('2024-01-15T10:00:00Z');
    await db.insert(appointmentsTable).values({
      patient_id: patient[0].id,
      doctor_id: doctor[0].id,
      appointment_date: appointmentDate,
      status: 'menunggu',
      notes: 'Regular checkup'
    }).execute();

    const result = await getAppointments();

    expect(result).toHaveLength(1);
    expect(result[0].patient_id).toEqual(patient[0].id);
    expect(result[0].doctor_id).toEqual(doctor[0].id);
    expect(result[0].appointment_date).toEqual(appointmentDate);
    expect(result[0].status).toEqual('menunggu');
    expect(result[0].notes).toEqual('Regular checkup');
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should filter appointments by patient_id', async () => {
    // Create test data
    const patient1 = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const patient2 = await db.insert(patientsTable).values({
      patient_code: 'P002',
      full_name: 'Jane Doe',
      date_of_birth: '1992-02-02',
      gender: 'perempuan',
      phone_number: '08123456790',
      address: 'Bandung',
      blood_type: 'B+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const doctor = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    // Create appointments for both patients
    await db.insert(appointmentsTable).values([
      {
        patient_id: patient1[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Patient 1 appointment'
      },
      {
        patient_id: patient2[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T11:00:00Z'),
        status: 'menunggu',
        notes: 'Patient 2 appointment'
      }
    ]).execute();

    const result = await getAppointments({ patient_id: patient1[0].id });

    expect(result).toHaveLength(1);
    expect(result[0].patient_id).toEqual(patient1[0].id);
    expect(result[0].notes).toEqual('Patient 1 appointment');
  });

  it('should filter appointments by doctor_id', async () => {
    // Create test data
    const patient = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const doctor1 = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    const doctor2 = await db.insert(usersTable).values({
      username: 'doctor2',
      password: 'password123',
      full_name: 'Dr. Johnson',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    // Create appointments for both doctors
    await db.insert(appointmentsTable).values([
      {
        patient_id: patient[0].id,
        doctor_id: doctor1[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Doctor 1 appointment'
      },
      {
        patient_id: patient[0].id,
        doctor_id: doctor2[0].id,
        appointment_date: new Date('2024-01-15T11:00:00Z'),
        status: 'menunggu',
        notes: 'Doctor 2 appointment'
      }
    ]).execute();

    const result = await getAppointments({ doctor_id: doctor1[0].id });

    expect(result).toHaveLength(1);
    expect(result[0].doctor_id).toEqual(doctor1[0].id);
    expect(result[0].notes).toEqual('Doctor 1 appointment');
  });

  it('should filter appointments by status', async () => {
    // Create test data
    const patient = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const doctor = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    // Create appointments with different statuses
    await db.insert(appointmentsTable).values([
      {
        patient_id: patient[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Waiting appointment'
      },
      {
        patient_id: patient[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T11:00:00Z'),
        status: 'selesai',
        notes: 'Completed appointment'
      }
    ]).execute();

    const result = await getAppointments({ status: 'menunggu' });

    expect(result).toHaveLength(1);
    expect(result[0].status).toEqual('menunggu');
    expect(result[0].notes).toEqual('Waiting appointment');
  });

  it('should filter appointments by date range', async () => {
    // Create test data
    const patient = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const doctor = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    // Create appointments on different dates
    await db.insert(appointmentsTable).values([
      {
        patient_id: patient[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-14T10:00:00Z'),
        status: 'menunggu',
        notes: 'Before range'
      },
      {
        patient_id: patient[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'In range'
      },
      {
        patient_id: patient[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-16T10:00:00Z'),
        status: 'menunggu',
        notes: 'After range'
      }
    ]).execute();

    const result = await getAppointments({
      date_from: new Date('2024-01-15T00:00:00Z'),
      date_to: new Date('2024-01-15T23:59:59Z')
    });

    expect(result).toHaveLength(1);
    expect(result[0].notes).toEqual('In range');
    expect(result[0].appointment_date).toEqual(new Date('2024-01-15T10:00:00Z'));
  });

  it('should combine multiple filters', async () => {
    // Create test data
    const patient1 = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const patient2 = await db.insert(patientsTable).values({
      patient_code: 'P002',
      full_name: 'Jane Doe',
      date_of_birth: '1992-02-02',
      gender: 'perempuan',
      phone_number: '08123456790',
      address: 'Bandung',
      blood_type: 'B+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const doctor = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    // Create multiple appointments
    await db.insert(appointmentsTable).values([
      {
        patient_id: patient1[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Match all filters'
      },
      {
        patient_id: patient1[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'selesai',
        notes: 'Wrong status'
      },
      {
        patient_id: patient2[0].id,
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Wrong patient'
      }
    ]).execute();

    const result = await getAppointments({
      patient_id: patient1[0].id,
      status: 'menunggu',
      date_from: new Date('2024-01-15T00:00:00Z'),
      date_to: new Date('2024-01-15T23:59:59Z')
    });

    expect(result).toHaveLength(1);
    expect(result[0].patient_id).toEqual(patient1[0].id);
    expect(result[0].status).toEqual('menunggu');
    expect(result[0].notes).toEqual('Match all filters');
  });

  it('should handle foreign key references correctly', async () => {
    // Create test data
    const patient = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    const doctor = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    await db.insert(appointmentsTable).values({
      patient_id: patient[0].id,
      doctor_id: doctor[0].id,
      appointment_date: new Date('2024-01-15T10:00:00Z'),
      status: 'menunggu',
      notes: 'Test appointment'
    }).execute();

    const result = await getAppointments();

    expect(result).toHaveLength(1);
    expect(result[0].patient_id).toEqual(patient[0].id);
    expect(result[0].doctor_id).toEqual(doctor[0].id);
    expect(typeof result[0].patient_id).toBe('number');
    expect(typeof result[0].doctor_id).toBe('number');
  });

  it('should throw error when patient does not exist', async () => {
    // Create test data - only doctor, no patient
    const doctor = await db.insert(usersTable).values({
      username: 'doctor1',
      password: 'password123',
      full_name: 'Dr. Smith',
      role: 'dokter',
      is_active: true
    }).returning().execute();

    // Try to create appointment with non-existent patient
    await expect(
      db.insert(appointmentsTable).values({
        patient_id: 999, // Non-existent patient ID
        doctor_id: doctor[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Test appointment'
      }).execute()
    ).rejects.toThrow(/violates foreign key constraint/i);
  });

  it('should throw error when doctor does not exist', async () => {
    // Create test data - only patient, no doctor
    const patient = await db.insert(patientsTable).values({
      patient_code: 'P001',
      full_name: 'John Doe',
      date_of_birth: '1990-01-01',
      gender: 'laki-laki',
      phone_number: '08123456789',
      address: 'Jakarta',
      blood_type: 'A+',
      allergies: null,
      medical_history: null
    }).returning().execute();

    // Try to create appointment with non-existent doctor
    await expect(
      db.insert(appointmentsTable).values({
        patient_id: patient[0].id,
        doctor_id: 999, // Non-existent doctor ID
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Test appointment'
      }).execute()
    ).rejects.toThrow(/violates foreign key constraint/i);
  });
});
