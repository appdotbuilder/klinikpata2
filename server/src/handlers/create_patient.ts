
import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type CreatePatientInput, type Patient } from '../schema';
import { sql } from 'drizzle-orm';

export async function createPatient(input: CreatePatientInput): Promise<Patient> {
  try {
    // Generate unique patient code
    const lastPatientResult = await db.execute(sql`
      SELECT patient_code 
      FROM patients 
      ORDER BY id DESC 
      LIMIT 1
    `);

    let nextPatientNumber = 1;
    if (lastPatientResult.rows.length > 0) {
      const lastCode = lastPatientResult.rows[0]['patient_code'] as string;
      // Extract number from PAT001, PAT002, etc.
      const match = lastCode.match(/PAT(\d+)/);
      if (match) {
        nextPatientNumber = parseInt(match[1]) + 1;
      }
    }

    const patientCode = `PAT${nextPatientNumber.toString().padStart(3, '0')}`;

    // Insert patient record
    const result = await db.insert(patientsTable)
      .values({
        patient_code: patientCode,
        full_name: input.full_name,
        date_of_birth: input.date_of_birth.toISOString().split('T')[0], // Convert Date to YYYY-MM-DD string
        gender: input.gender,
        phone_number: input.phone_number,
        address: input.address,
        blood_type: input.blood_type,
        allergies: input.allergies,
        medical_history: input.medical_history
      })
      .returning()
      .execute();

    // Convert date string back to Date object for return
    const patient = result[0];
    return {
      ...patient,
      date_of_birth: new Date(patient.date_of_birth)
    };
  } catch (error) {
    console.error('Patient creation failed:', error);
    throw error;
  }
}
