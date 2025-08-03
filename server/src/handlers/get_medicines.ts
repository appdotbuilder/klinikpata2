
import { db } from '../db';
import { medicinesTable } from '../db/schema';
import { type Medicine } from '../schema';
import { asc } from 'drizzle-orm';

export async function getMedicines(): Promise<Medicine[]> {
  try {
    const results = await db.select()
      .from(medicinesTable)
      .orderBy(asc(medicinesTable.name))
      .execute();

    // Convert numeric fields back to numbers
    return results.map(medicine => ({
      ...medicine,
      price: parseFloat(medicine.price)
    }));
  } catch (error) {
    console.error('Failed to fetch medicines:', error);
    throw error;
  }
}
