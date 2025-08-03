
import { db } from '../db';
import { billsTable, patientsTable } from '../db/schema';
import { type Bill } from '../schema';
import { eq } from 'drizzle-orm';

export async function getBills(patientId?: number): Promise<Bill[]> {
  try {
    if (patientId !== undefined) {
      // Query with patient filter
      const results = await db.select()
        .from(billsTable)
        .innerJoin(patientsTable, eq(billsTable.patient_id, patientsTable.id))
        .where(eq(billsTable.patient_id, patientId))
        .execute();

      return results.map(result => ({
        id: result.bills.id,
        patient_id: result.bills.patient_id,
        appointment_id: result.bills.appointment_id,
        total_amount: parseFloat(result.bills.total_amount),
        paid_amount: parseFloat(result.bills.paid_amount),
        payment_status: result.bills.payment_status,
        payment_method: result.bills.payment_method,
        created_at: result.bills.created_at
      }));
    } else {
      // Query without filter
      const results = await db.select()
        .from(billsTable)
        .innerJoin(patientsTable, eq(billsTable.patient_id, patientsTable.id))
        .execute();

      return results.map(result => ({
        id: result.bills.id,
        patient_id: result.bills.patient_id,
        appointment_id: result.bills.appointment_id,
        total_amount: parseFloat(result.bills.total_amount),
        paid_amount: parseFloat(result.bills.paid_amount),
        payment_status: result.bills.payment_status,
        payment_method: result.bills.payment_method,
        created_at: result.bills.created_at
      }));
    }
  } catch (error) {
    console.error('Get bills failed:', error);
    throw error;
  }
}
