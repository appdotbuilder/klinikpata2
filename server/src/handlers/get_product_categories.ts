
import { db } from '../db';
import { productCategoriesTable, nonMedicalProductsTable } from '../db/schema';
import { type ProductCategory } from '../schema';
import { count, eq } from 'drizzle-orm';

export async function getProductCategories(): Promise<ProductCategory[]> {
  try {
    // Get all product categories with product count
    const results = await db.select({
      id: productCategoriesTable.id,
      name: productCategoriesTable.name,
      description: productCategoriesTable.description,
      created_at: productCategoriesTable.created_at,
      product_count: count(nonMedicalProductsTable.id)
    })
    .from(productCategoriesTable)
    .leftJoin(nonMedicalProductsTable, eq(productCategoriesTable.id, nonMedicalProductsTable.category_id))
    .groupBy(
      productCategoriesTable.id,
      productCategoriesTable.name,
      productCategoriesTable.description,
      productCategoriesTable.created_at
    )
    .orderBy(productCategoriesTable.name)
    .execute();

    // Transform results to match ProductCategory schema
    return results.map(result => ({
      id: result.id,
      name: result.name,
      description: result.description,
      created_at: result.created_at
    }));
  } catch (error) {
    console.error('Failed to get product categories:', error);
    throw error;
  }
}
