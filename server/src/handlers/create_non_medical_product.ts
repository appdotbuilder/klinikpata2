
import { db } from '../db';
import { nonMedicalProductsTable, productCategoriesTable } from '../db/schema';
import { type CreateNonMedicalProductInput, type NonMedicalProduct } from '../schema';
import { eq } from 'drizzle-orm';

export const createNonMedicalProduct = async (input: CreateNonMedicalProductInput): Promise<NonMedicalProduct> => {
  try {
    // Verify category exists
    const categories = await db.select()
      .from(productCategoriesTable)
      .where(eq(productCategoriesTable.id, input.category_id))
      .execute();

    if (categories.length === 0) {
      throw new Error(`Product category with id ${input.category_id} not found`);
    }

    // Insert non-medical product record
    const result = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: input.category_id,
        name: input.name,
        description: input.description,
        stock_quantity: input.stock_quantity,
        price: input.price.toString(), // Convert number to string for numeric column
        is_active: true // Set default active status
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const product = result[0];
    return {
      ...product,
      price: parseFloat(product.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Non-medical product creation failed:', error);
    throw error;
  }
};
