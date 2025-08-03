
import { db } from '../db';
import { productCategoriesTable } from '../db/schema';
import { type ProductCategory } from '../schema';

export const createProductCategory = async (input: { name: string; description?: string | null }): Promise<ProductCategory> => {
  try {
    // Insert product category record
    const result = await db.insert(productCategoriesTable)
      .values({
        name: input.name,
        description: input.description || null
      })
      .returning()
      .execute();

    const category = result[0];
    return category;
  } catch (error) {
    console.error('Product category creation failed:', error);
    throw error;
  }
};
