
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, patientsTable, appointmentsTable } from '../db/schema';
import { type CreateAppointmentInput } from '../schema';
import { createAppointment } from '../handlers/create_appointment';
import { eq, and, gte, lt } from 'drizzle-orm';

describe('createAppointment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let doctorId: number;
  let patientId: number;

  beforeEach(async () => {
    // Create a doctor user
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password123',
        full_name: 'Dr. Test Doctor',
        role: 'dokter',
        is_active: true
      })
      .returning()
      .execute();
    doctorId = doctorResult[0].id;

    // Create a patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '08123456789',
        address: 'Test Address',
        blood_type: 'A+',
        allergies: null,
        medical_history: null
      })
      .returning()
      .execute();
    patientId = patientResult[0].id;
  });

  it('should create an appointment successfully', async () => {
    const appointmentDate = new Date('2024-01-15T10:00:00Z');
    const testInput: CreateAppointmentInput = {
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: appointmentDate,
      notes: 'Regular checkup'
    };

    const result = await createAppointment(testInput);

    expect(result.patient_id).toEqual(patientId);
    expect(result.doctor_id).toEqual(doctorId);
    expect(result.appointment_date).toEqual(appointmentDate);
    expect(result.status).toEqual('menunggu');
    expect(result.notes).toEqual('Regular checkup');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save appointment to database', async () => {
    const appointmentDate = new Date('2024-01-15T10:00:00Z');
    const testInput: CreateAppointmentInput = {
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: appointmentDate,
      notes: 'Follow-up visit'
    };

    const result = await createAppointment(testInput);

    const appointments = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, result.id))
      .execute();

    expect(appointments).toHaveLength(1);
    expect(appointments[0].patient_id).toEqual(patientId);
    expect(appointments[0].doctor_id).toEqual(doctorId);
    expect(appointments[0].appointment_date).toEqual(appointmentDate);
    expect(appointments[0].status).toEqual('menunggu');
    expect(appointments[0].notes).toEqual('Follow-up visit');
  });

  it('should create appointment with null notes', async () => {
    const testInput: CreateAppointmentInput = {
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: new Date('2024-01-15T14:00:00Z'),
      notes: null
    };

    const result = await createAppointment(testInput);

    expect(result.notes).toBeNull();
    expect(result.patient_id).toEqual(patientId);
    expect(result.doctor_id).toEqual(doctorId);
  });

  it('should throw error when patient does not exist', async () => {
    const testInput: CreateAppointmentInput = {
      patient_id: 99999,
      doctor_id: doctorId,
      appointment_date: new Date('2024-01-15T10:00:00Z'),
      notes: 'Test appointment'
    };

    expect(createAppointment(testInput)).rejects.toThrow(/patient not found/i);
  });

  it('should throw error when doctor does not exist', async () => {
    const testInput: CreateAppointmentInput = {
      patient_id: patientId,
      doctor_id: 99999,
      appointment_date: new Date('2024-01-15T10:00:00Z'),
      notes: 'Test appointment'
    };

    expect(createAppointment(testInput)).rejects.toThrow(/doctor not found/i);
  });

  it('should throw error when user is not a doctor', async () => {
    // Create a receptionist user
    const receptionistResult = await db.insert(usersTable)
      .values({
        username: 'receptionist1',
        password: 'password123',
        full_name: 'Test Receptionist',
        role: 'resepsionis',
        is_active: true
      })
      .returning()
      .execute();

    const testInput: CreateAppointmentInput = {
      patient_id: patientId,
      doctor_id: receptionistResult[0].id,
      appointment_date: new Date('2024-01-15T10:00:00Z'),
      notes: 'Test appointment'
    };

    expect(createAppointment(testInput)).rejects.toThrow(/doctor not found or user is not a doctor/i);
  });

  it('should throw error when doctor has conflicting appointment', async () => {
    const appointmentDate = new Date('2024-01-15T10:00:00Z');
    
    // Create first appointment
    await createAppointment({
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: appointmentDate,
      notes: 'First appointment'
    });

    // Try to create second appointment on same day
    const conflictingInput: CreateAppointmentInput = {
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: new Date('2024-01-15T14:00:00Z'), // Same day, different time
      notes: 'Conflicting appointment'
    };

    expect(createAppointment(conflictingInput)).rejects.toThrow(/doctor already has an appointment on this date/i);
  });

  it('should allow appointment on different day', async () => {
    // Create first appointment
    await createAppointment({
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: new Date('2024-01-15T10:00:00Z'),
      notes: 'First appointment'
    });

    // Create second appointment on different day - should succeed
    const differentDayInput: CreateAppointmentInput = {
      patient_id: patientId,
      doctor_id: doctorId,
      appointment_date: new Date('2024-01-16T10:00:00Z'),
      notes: 'Second appointment'
    };

    const result = await createAppointment(differentDayInput);

    expect(result.appointment_date).toEqual(new Date('2024-01-16T10:00:00Z'));
    expect(result.notes).toEqual('Second appointment');
  });
});
