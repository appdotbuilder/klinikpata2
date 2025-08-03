
import { db } from '../db';
import { medicalRecordsTable } from '../db/schema';
import { type MedicalRecord } from '../schema';
import { eq } from 'drizzle-orm';

export async function getMedicalRecords(patientId?: number): Promise<MedicalRecord[]> {
  try {
    const baseQuery = db.select().from(medicalRecordsTable);
    
    const results = patientId !== undefined 
      ? await baseQuery.where(eq(medicalRecordsTable.patient_id, patientId)).execute()
      : await baseQuery.execute();

    return results.map(record => ({
      ...record,
      created_at: record.created_at,
    }));
  } catch (error) {
    console.error('Failed to get medical records:', error);
    throw error;
  }
}
