
import { db } from '../db';
import { patientsTable, appointmentsTable, medicalRecordsTable, prescriptionsTable, billsTable } from '../db/schema';
import { eq, or } from 'drizzle-orm';

export async function deletePatient(id: number): Promise<boolean> {
  try {
    // Check if patient exists
    const existingPatient = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, id))
      .execute();

    if (existingPatient.length === 0) {
      return false;
    }

    // Check for existing appointments
    const appointments = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.patient_id, id))
      .execute();

    // Check for existing medical records
    const medicalRecords = await db.select()
      .from(medicalRecordsTable)
      .where(eq(medicalRecordsTable.patient_id, id))
      .execute();

    // Check for existing prescriptions
    const prescriptions = await db.select()
      .from(prescriptionsTable)
      .where(eq(prescriptionsTable.patient_id, id))
      .execute();

    // Check for existing bills
    const bills = await db.select()
      .from(billsTable)
      .where(eq(billsTable.patient_id, id))
      .execute();

    // Prevent deletion if patient has any related records
    if (appointments.length > 0 || medicalRecords.length > 0 || prescriptions.length > 0 || bills.length > 0) {
      return false;
    }

    // Delete the patient if no related records exist
    const result = await db.delete(patientsTable)
      .where(eq(patientsTable.id, id))
      .execute();

    return true;
  } catch (error) {
    console.error('Patient deletion failed:', error);
    throw error;
  }
}
