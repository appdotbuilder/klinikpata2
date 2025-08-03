
import { db } from '../db';
import { appointmentsTable } from '../db/schema';
import { type UpdateAppointmentInput, type Appointment } from '../schema';
import { eq } from 'drizzle-orm';

export const updateAppointment = async (input: UpdateAppointmentInput): Promise<Appointment> => {
  try {
    // Check if appointment exists
    const existingAppointment = await db.select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, input.id))
      .execute();

    if (existingAppointment.length === 0) {
      throw new Error(`Appointment with id ${input.id} not found`);
    }

    // Build update object with only provided fields
    const updateData: any = {};
    if (input.appointment_date !== undefined) {
      updateData.appointment_date = input.appointment_date;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }
    if (input.notes !== undefined) {
      updateData.notes = input.notes;
    }

    // Update appointment
    const result = await db.update(appointmentsTable)
      .set(updateData)
      .where(eq(appointmentsTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Appointment update failed:', error);
    throw error;
  }
};
