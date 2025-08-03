
import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type Patient } from '../schema';
import { eq } from 'drizzle-orm';

export const getPatientById = async (id: number): Promise<Patient | null> => {
  try {
    const results = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const patient = results[0];
    return {
      ...patient,
      // Convert date fields to Date objects
      date_of_birth: new Date(patient.date_of_birth),
      created_at: new Date(patient.created_at)
    };
  } catch (error) {
    console.error('Patient retrieval failed:', error);
    throw error;
  }
};
