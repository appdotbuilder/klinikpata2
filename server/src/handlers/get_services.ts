
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type Service } from '../schema';
import { eq } from 'drizzle-orm';

export async function getServices(activeOnly?: boolean): Promise<Service[]> {
  try {
    // Build query conditionally
    const results = activeOnly !== undefined
      ? await db.select().from(servicesTable).where(eq(servicesTable.is_active, activeOnly)).execute()
      : await db.select().from(servicesTable).execute();

    // Convert numeric price fields back to numbers
    return results.map(service => ({
      ...service,
      price: parseFloat(service.price)
    }));
  } catch (error) {
    console.error('Get services failed:', error);
    throw error;
  }
}
