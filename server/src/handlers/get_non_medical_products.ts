
import { db } from '../db';
import { nonMedicalProductsTable, productCategoriesTable } from '../db/schema';
import { type NonMedicalProduct } from '../schema';
import { eq, and, SQL } from 'drizzle-orm';

export async function getNonMedicalProducts(categoryId?: number): Promise<NonMedicalProduct[]> {
  try {
    // Build base query with join
    let query = db.select({
      id: nonMedicalProductsTable.id,
      category_id: nonMedicalProductsTable.category_id,
      name: nonMedicalProductsTable.name,
      description: nonMedicalProductsTable.description,
      stock_quantity: nonMedicalProductsTable.stock_quantity,
      price: nonMedicalProductsTable.price,
      is_active: nonMedicalProductsTable.is_active,
      created_at: nonMedicalProductsTable.created_at,
    })
    .from(nonMedicalProductsTable)
    .innerJoin(productCategoriesTable, eq(nonMedicalProductsTable.category_id, productCategoriesTable.id));

    // Build conditions array
    const conditions: SQL<unknown>[] = [];

    // Always filter by active status
    conditions.push(eq(nonMedicalProductsTable.is_active, true));

    // Optionally filter by category
    if (categoryId !== undefined) {
      conditions.push(eq(nonMedicalProductsTable.category_id, categoryId));
    }

    // Apply where clause with conditions
    const finalQuery = query.where(conditions.length === 1 ? conditions[0] : and(...conditions));

    const results = await finalQuery.execute();

    // Convert numeric fields from strings to numbers
    return results.map(product => ({
      ...product,
      price: parseFloat(product.price)
    }));
  } catch (error) {
    console.error('Get non-medical products failed:', error);
    throw error;
  }
}
