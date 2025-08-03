
import { db } from '../db';
import { nonMedicalProductsTable } from '../db/schema';
import { type NonMedicalProduct } from '../schema';
import { eq } from 'drizzle-orm';

export const updateNonMedicalProduct = async (input: { id: number; name?: string; description?: string | null; stock_quantity?: number; price?: number; is_active?: boolean }): Promise<NonMedicalProduct> => {
  try {
    // Check if product exists
    const existingProduct = await db.select()
      .from(nonMedicalProductsTable)
      .where(eq(nonMedicalProductsTable.id, input.id))
      .execute();

    if (existingProduct.length === 0) {
      throw new Error('Product not found');
    }

    // Prepare update data, converting numeric fields to strings
    const updateData: any = {};
    
    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    if (input.stock_quantity !== undefined) {
      updateData.stock_quantity = input.stock_quantity;
    }
    if (input.price !== undefined) {
      updateData.price = input.price.toString(); // Convert number to string for numeric column
    }
    if (input.is_active !== undefined) {
      updateData.is_active = input.is_active;
    }

    // Update product record
    const result = await db.update(nonMedicalProductsTable)
      .set(updateData)
      .where(eq(nonMedicalProductsTable.id, input.id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const product = result[0];
    return {
      ...product,
      price: parseFloat(product.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Product update failed:', error);
    throw error;
  }
};
