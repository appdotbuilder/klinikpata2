
import { db } from '../db';
import { patientsTable } from '../db/schema';
import { type UpdatePatientInput, type Patient } from '../schema';
import { eq } from 'drizzle-orm';

export const updatePatient = async (input: UpdatePatientInput): Promise<Patient> => {
  try {
    // First verify the patient exists
    const existingPatient = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, input.id))
      .execute();

    if (existingPatient.length === 0) {
      throw new Error(`Patient with ID ${input.id} not found`);
    }

    // Build update object with only provided fields
    const updateData: any = {};
    if (input.full_name !== undefined) updateData.full_name = input.full_name;
    if (input.date_of_birth !== undefined) {
      // Convert Date to string for date column
      updateData.date_of_birth = input.date_of_birth.toISOString().split('T')[0];
    }
    if (input.gender !== undefined) updateData.gender = input.gender;
    if (input.phone_number !== undefined) updateData.phone_number = input.phone_number;
    if (input.address !== undefined) updateData.address = input.address;
    if (input.blood_type !== undefined) updateData.blood_type = input.blood_type;
    if (input.allergies !== undefined) updateData.allergies = input.allergies;
    if (input.medical_history !== undefined) updateData.medical_history = input.medical_history;

    // Update the patient record
    const result = await db.update(patientsTable)
      .set(updateData)
      .where(eq(patientsTable.id, input.id))
      .returning()
      .execute();

    // Convert date string back to Date object for return
    const patient = result[0];
    return {
      ...patient,
      date_of_birth: new Date(patient.date_of_birth)
    };
  } catch (error) {
    console.error('Patient update failed:', error);
    throw error;
  }
};
