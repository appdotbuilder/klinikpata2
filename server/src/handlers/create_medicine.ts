
import { db } from '../db';
import { medicinesTable } from '../db/schema';
import { type CreateMedicineInput, type Medicine } from '../schema';

export const createMedicine = async (input: CreateMedicineInput): Promise<Medicine> => {
  try {
    // Insert medicine record
    const result = await db.insert(medicinesTable)
      .values({
        name: input.name,
        description: input.description,
        unit: input.unit,
        stock_quantity: input.stock_quantity,
        price: input.price.toString() // Convert number to string for numeric column
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const medicine = result[0];
    return {
      ...medicine,
      price: parseFloat(medicine.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Medicine creation failed:', error);
    throw error;
  }
};
