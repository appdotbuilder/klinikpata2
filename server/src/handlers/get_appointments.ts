
import { db } from '../db';
import { appointmentsTable } from '../db/schema';
import { type Appointment } from '../schema';
import { eq, and, gte, lte, SQL } from 'drizzle-orm';

export interface GetAppointmentsFilters {
  patient_id?: number;
  doctor_id?: number;
  status?: 'menunggu' | 'berlangsung' | 'selesai' | 'dibatalkan';
  date_from?: Date;
  date_to?: Date;
}

export async function getAppointments(filters: GetAppointmentsFilters = {}): Promise<Appointment[]> {
  try {
    // Build conditions array
    const conditions: SQL<unknown>[] = [];

    if (filters.patient_id !== undefined) {
      conditions.push(eq(appointmentsTable.patient_id, filters.patient_id));
    }

    if (filters.doctor_id !== undefined) {
      conditions.push(eq(appointmentsTable.doctor_id, filters.doctor_id));
    }

    if (filters.status !== undefined) {
      conditions.push(eq(appointmentsTable.status, filters.status));
    }

    if (filters.date_from !== undefined) {
      conditions.push(gte(appointmentsTable.appointment_date, filters.date_from));
    }

    if (filters.date_to !== undefined) {
      conditions.push(lte(appointmentsTable.appointment_date, filters.date_to));
    }

    // Build and execute query
    const baseQuery = db.select().from(appointmentsTable);
    
    const query = conditions.length > 0 
      ? baseQuery.where(conditions.length === 1 ? conditions[0] : and(...conditions))
      : baseQuery;

    const results = await query.execute();

    // Return appointments directly (no numeric conversions needed for appointments table)
    return results;
  } catch (error) {
    console.error('Failed to get appointments:', error);
    throw error;
  }
}
