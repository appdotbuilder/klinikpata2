
import { db } from '../db';
import { prescriptionsTable, prescriptionItemsTable, medicinesTable } from '../db/schema';
import { type CreatePrescriptionInput, type Prescription } from '../schema';
import { eq, sql } from 'drizzle-orm';

export const createPrescription = async (input: CreatePrescriptionInput): Promise<Prescription> => {
  try {
    // Validate that all medicines exist and have sufficient stock
    for (const item of input.items) {
      const medicine = await db.select()
        .from(medicinesTable)
        .where(eq(medicinesTable.id, item.medicine_id))
        .execute();

      if (medicine.length === 0) {
        throw new Error(`Medicine with ID ${item.medicine_id} not found`);
      }

      if (medicine[0].stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for medicine ${medicine[0].name}. Available: ${medicine[0].stock_quantity}, requested: ${item.quantity}`);
      }
    }

    // Calculate total amount
    let totalAmount = 0;
    const medicineItems = [];

    for (const item of input.items) {
      const medicine = await db.select()
        .from(medicinesTable)
        .where(eq(medicinesTable.id, item.medicine_id))
        .execute();

      const price = parseFloat(medicine[0].price);
      const itemTotal = price * item.quantity;
      totalAmount += itemTotal;

      medicineItems.push({
        medicine_id: item.medicine_id,
        quantity: item.quantity,
        price: price,
        instructions: item.instructions
      });
    }

    // Create prescription record
    const prescriptionResult = await db.insert(prescriptionsTable)
      .values({
        patient_id: input.patient_id,
        doctor_id: input.doctor_id,
        medical_record_id: input.medical_record_id,
        total_amount: totalAmount.toString(),
        status: 'pending'
      })
      .returning()
      .execute();

    const prescription = prescriptionResult[0];

    // Create prescription items and update medicine stock
    for (const item of medicineItems) {
      await db.insert(prescriptionItemsTable)
        .values({
          prescription_id: prescription.id,
          medicine_id: item.medicine_id,
          quantity: item.quantity,
          price: item.price.toString(),
          instructions: item.instructions
        })
        .execute();

      // Update medicine stock using SQL expression
      await db.update(medicinesTable)
        .set({
          stock_quantity: sql`${medicinesTable.stock_quantity} - ${item.quantity}`
        })
        .where(eq(medicinesTable.id, item.medicine_id))
        .execute();
    }

    // Return prescription with converted numeric fields
    return {
      ...prescription,
      total_amount: parseFloat(prescription.total_amount)
    };
  } catch (error) {
    console.error('Prescription creation failed:', error);
    throw error;
  }
};
