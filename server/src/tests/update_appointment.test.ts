
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { patientsTable, usersTable, appointmentsTable } from '../db/schema';
import { type UpdateAppointmentInput } from '../schema';
import { updateAppointment } from '../handlers/update_appointment';
import { eq } from 'drizzle-orm';

describe('updateAppointment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update appointment fields', async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Test Patient',
        date_of_birth: '1990-01-01',
        gender: 'laki-laki',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    // Create test doctor
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password123',
        full_name: 'Dr. Test',
        role: 'dokter'
      })
      .returning()
      .execute();

    // Create test appointment
    const appointmentResult = await db.insert(appointmentsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        appointment_date: new Date('2024-01-15T10:00:00Z'),
        status: 'menunggu',
        notes: 'Initial notes'
      })
      .returning()
      .execute();

    const updateInput: UpdateAppointmentInput = {
      id: appointmentResult[0].id,
      appointment_date: new Date('2024-01-15T14:00:00Z'),
      status: 'berlangsung',
      notes: 'Updated notes'
    };

    const result = await updateAppointment(updateInput);

    expect(result.id).toEqual(appointmentResult[0].id);
    expect(result.appointment_date).toEqual(new Date('2024-01-15T14:00:00Z'));
    expect(result.status).toEqual('berlangsung');
    expect(result.notes).toEqual('Updated notes');
    expect(result.patient_id).toEqual(patientResult[0].id);
    expect(result.doctor_id).toEqual(doctorResult[0].id);
  });

  it('should update partial fields only', async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P002',
        full_name: 'Test Patient 2',
        date_of_birth: '1985-05-10',
        gender: 'perempuan',
        phone_number: '081234567891',
        address: 'Test Address 2'
      })
      .returning()
      .execute();

    // Create test doctor
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'doctor2',
        password: 'password123',
        full_name: 'Dr. Test 2',
        role: 'dokter'
      })
      .returning()
      .execute();

    // Create test appointment
    const appointmentResult = await db.insert(appointmentsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        appointment_date: new Date('2024-01-20T09:00:00Z'),
        status: 'menunggu',
        notes: 'Original notes'
      })
      .returning()
      .execute();

    const updateInput: UpdateAppointmentInput = {
      id: appointmentResult[0].id,
      status: 'selesai'
    };

    const result = await updateAppointment(updateInput);

    expect(result.id).toEqual(appointmentResult[0].id);
    expect(result.appointment_date).toEqual(new Date('2024-01-20T09:00:00Z'));
    expect(result.status).toEqual('selesai');
    expect(result.notes).toEqual('Original notes');
    expect(result.patient_id).toEqual(patientResult[0].id);
    expect(result.doctor_id).toEqual(doctorResult[0].id);
  });

  it('should save updated appointment to database', async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P003',
        full_name: 'Test Patient 3',
        date_of_birth: '1992-03-15',
        gender: 'laki-laki',
        phone_number: '081234567892',
        address: 'Test Address 3'
      })
      .returning()
      .execute();

    // Create test doctor
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'doctor3',
        password: 'password123',
        full_name: 'Dr. Test 3',
        role: 'dokter'
      })
      .returning()
      .execute();

    // Create test appointment
    const appointmentResult = await db.insert(appointmentsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        appointment_date: new Date('2024-01-25T11:00:00Z'),
        status: 'menunggu',
        notes: null
      })
      .returning()
      .execute();

    const updateInput: UpdateAppointmentInput = {
      id: appointmentResult[0].id,
      notes: 'Added notes after update'
    };

    await updateAppointment(updateInput);

    // Verify in database
    const appointments = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, appointmentResult[0].id))
      .execute();

    expect(appointments).toHaveLength(1);
    expect(appointments[0].notes).toEqual('Added notes after update');
    expect(appointments[0].status).toEqual('menunggu');
    expect(appointments[0].appointment_date).toEqual(new Date('2024-01-25T11:00:00Z'));
  });

  it('should throw error when appointment not found', async () => {
    const updateInput: UpdateAppointmentInput = {
      id: 99999,
      status: 'selesai'
    };

    await expect(updateAppointment(updateInput))
      .rejects.toThrow(/appointment with id 99999 not found/i);
  });

  it('should handle status transitions correctly', async () => {
    // Create test patient
    const patientResult = await db.insert(patientsTable)
      .values({
        patient_code: 'P004',
        full_name: 'Test Patient 4',
        date_of_birth: '1988-07-20',
        gender: 'perempuan',
        phone_number: '081234567893',
        address: 'Test Address 4'
      })
      .returning()
      .execute();

    // Create test doctor
    const doctorResult = await db.insert(usersTable)
      .values({
        username: 'doctor4',
        password: 'password123',
        full_name: 'Dr. Test 4',
        role: 'dokter'
      })
      .returning()
      .execute();

    // Create test appointment
    const appointmentResult = await db.insert(appointmentsTable)
      .values({
        patient_id: patientResult[0].id,
        doctor_id: doctorResult[0].id,
        appointment_date: new Date('2024-01-30T13:00:00Z'),
        status: 'menunggu'
      })
      .returning()
      .execute();

    // Test status transition from menunggu to berlangsung
    let updateInput: UpdateAppointmentInput = {
      id: appointmentResult[0].id,
      status: 'berlangsung'
    };

    let result = await updateAppointment(updateInput);
    expect(result.status).toEqual('berlangsung');

    // Test status transition from berlangsung to selesai
    updateInput = {
      id: appointmentResult[0].id,
      status: 'selesai'
    };

    result = await updateAppointment(updateInput);
    expect(result.status).toEqual('selesai');

    // Test status transition to dibatalkan
    updateInput = {
      id: appointmentResult[0].id,
      status: 'dibatalkan'
    };

    result = await updateAppointment(updateInput);
    expect(result.status).toEqual('dibatalkan');
  });
});
