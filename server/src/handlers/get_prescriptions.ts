
import { db } from '../db';
import { prescriptionsTable } from '../db/schema';
import { type Prescription } from '../schema';
import { eq } from 'drizzle-orm';

export async function getPrescriptions(status?: string): Promise<Prescription[]> {
  try {
    let results;

    if (status) {
      // Validate status against allowed enum values to prevent database errors
      const validStatuses = ['pending', 'dispensed'];
      if (!validStatuses.includes(status)) {
        return [];
      }

      // Query with status filter
      results = await db.select()
        .from(prescriptionsTable)
        .where(eq(prescriptionsTable.status, status as any))
        .execute();
    } else {
      // Query without filter
      results = await db.select()
        .from(prescriptionsTable)
        .execute();
    }

    // Convert numeric fields back to numbers
    return results.map(prescription => ({
      ...prescription,
      total_amount: parseFloat(prescription.total_amount)
    }));
  } catch (error) {
    console.error('Get prescriptions failed:', error);
    throw error;
  }
}
