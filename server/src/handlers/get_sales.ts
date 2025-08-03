
import { db } from '../db';
import { salesTable } from '../db/schema';
import { type Sale } from '../schema';
import { gte, lte, and, desc } from 'drizzle-orm';
import { SQL } from 'drizzle-orm';

export async function getSales(startDate?: Date, endDate?: Date): Promise<Sale[]> {
  try {
    // Build conditions array for date filtering
    const conditions: SQL<unknown>[] = [];

    if (startDate) {
      conditions.push(gte(salesTable.created_at, startDate));
    }

    if (endDate) {
      conditions.push(lte(salesTable.created_at, endDate));
    }

    // Build the complete query in one go
    const results = await db.select()
      .from(salesTable)
      .where(conditions.length > 0 ? 
        (conditions.length === 1 ? conditions[0] : and(...conditions)) : 
        undefined
      )
      .orderBy(desc(salesTable.created_at))
      .execute();

    // Convert numeric fields from strings to numbers
    return results.map(sale => ({
      ...sale,
      total_amount: parseFloat(sale.total_amount),
      payment_amount: parseFloat(sale.payment_amount),
      change_amount: parseFloat(sale.change_amount)
    }));
  } catch (error) {
    console.error('Failed to get sales:', error);
    throw error;
  }
}
