
import { db } from '../db';
import { medicinesTable } from '../db/schema';
import { type UpdateMedicineInput, type Medicine } from '../schema';
import { eq } from 'drizzle-orm';

export const updateMedicine = async (input: UpdateMedicineInput): Promise<Medicine> => {
  try {
    // Check if medicine exists
    const existingMedicine = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, input.id))
      .execute();

    if (existingMedicine.length === 0) {
      throw new Error('Medicine not found');
    }

    // Prepare update data - only include defined fields
    const updateData: any = {};
    
    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    
    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    
    if (input.unit !== undefined) {
      updateData.unit = input.unit;
    }
    
    if (input.stock_quantity !== undefined) {
      updateData.stock_quantity = input.stock_quantity;
    }
    
    if (input.price !== undefined) {
      updateData.price = input.price.toString(); // Convert number to string for numeric column
    }

    // Update medicine record
    const result = await db.update(medicinesTable)
      .set(updateData)
      .where(eq(medicinesTable.id, input.id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const medicine = result[0];
    return {
      ...medicine,
      price: parseFloat(medicine.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Medicine update failed:', error);
    throw error;
  }
};
