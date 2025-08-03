
import { db } from '../db';
import { medicalRecordsTable, patientsTable, usersTable, appointmentsTable } from '../db/schema';
import { type CreateMedicalRecordInput, type MedicalRecord } from '../schema';
import { eq } from 'drizzle-orm';

export const createMedicalRecord = async (input: CreateMedicalRecordInput): Promise<MedicalRecord> => {
  try {
    // Validate patient exists
    const patient = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, input.patient_id))
      .limit(1)
      .execute();

    if (patient.length === 0) {
      throw new Error('Patient not found');
    }

    // Validate doctor exists and is a doctor
    const doctor = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.doctor_id))
      .limit(1)
      .execute();

    if (doctor.length === 0) {
      throw new Error('Doctor not found');
    }

    if (doctor[0].role !== 'dokter') {
      throw new Error('User is not a doctor');
    }

    // If appointment_id is provided, validate it exists
    if (input.appointment_id !== null) {
      const appointment = await db.select()
        .from(appointmentsTable)
        .where(eq(appointmentsTable.id, input.appointment_id))
        .limit(1)
        .execute();

      if (appointment.length === 0) {
        throw new Error('Appointment not found');
      }
    }

    // Insert medical record
    const result = await db.insert(medicalRecordsTable)
      .values({
        patient_id: input.patient_id,
        doctor_id: input.doctor_id,
        appointment_id: input.appointment_id,
        diagnosis: input.diagnosis,
        symptoms: input.symptoms,
        medical_actions: input.medical_actions,
        notes: input.notes
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Medical record creation failed:', error);
    throw error;
  }
};
