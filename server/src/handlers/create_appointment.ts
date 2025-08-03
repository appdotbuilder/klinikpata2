
import { db } from '../db';
import { appointmentsTable, usersTable, patientsTable } from '../db/schema';
import { type CreateAppointmentInput, type Appointment } from '../schema';
import { eq, and, gte, lt } from 'drizzle-orm';

export const createAppointment = async (input: CreateAppointmentInput): Promise<Appointment> => {
  try {
    // Verify patient exists
    const patientExists = await db.select({ id: patientsTable.id })
      .from(patientsTable)
      .where(eq(patientsTable.id, input.patient_id))
      .execute();

    if (patientExists.length === 0) {
      throw new Error('Patient not found');
    }

    // Verify doctor exists and has correct role
    const doctorExists = await db.select({ id: usersTable.id, role: usersTable.role })
      .from(usersTable)
      .where(and(
        eq(usersTable.id, input.doctor_id),
        eq(usersTable.role, 'dokter')
      ))
      .execute();

    if (doctorExists.length === 0) {
      throw new Error('Doctor not found or user is not a doctor');
    }

    // Check for scheduling conflicts (same doctor, same day)
    const appointmentDate = new Date(input.appointment_date);
    const startOfDay = new Date(appointmentDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(appointmentDate);
    endOfDay.setHours(23, 59, 59, 999);

    const conflictingAppointments = await db.select({ id: appointmentsTable.id })
      .from(appointmentsTable)
      .where(and(
        eq(appointmentsTable.doctor_id, input.doctor_id),
        gte(appointmentsTable.appointment_date, startOfDay),
        lt(appointmentsTable.appointment_date, endOfDay)
      ))
      .execute();

    if (conflictingAppointments.length > 0) {
      throw new Error('Doctor already has an appointment on this date');
    }

    // Create the appointment
    const result = await db.insert(appointmentsTable)
      .values({
        patient_id: input.patient_id,
        doctor_id: input.doctor_id,
        appointment_date: input.appointment_date,
        notes: input.notes,
        status: 'menunggu'
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Appointment creation failed:', error);
    throw error;
  }
};
