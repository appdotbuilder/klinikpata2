
import { db } from '../db';
import { prescriptionsTable, prescriptionItemsTable, medicinesTable } from '../db/schema';
import { type Prescription } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function dispensePrescription(prescriptionId: number): Promise<Prescription> {
  try {
    // First, verify prescription exists and is pending
    const prescriptions = await db.select()
      .from(prescriptionsTable)
      .where(eq(prescriptionsTable.id, prescriptionId))
      .execute();

    if (prescriptions.length === 0) {
      throw new Error('Prescription not found');
    }

    const prescription = prescriptions[0];

    if (prescription.status === 'dispensed') {
      throw new Error('Prescription already dispensed');
    }

    // Get prescription items to update medicine stock
    const prescriptionItems = await db.select()
      .from(prescriptionItemsTable)
      .where(eq(prescriptionItemsTable.prescription_id, prescriptionId))
      .execute();

    if (prescriptionItems.length === 0) {
      throw new Error('No items found for prescription');
    }

    // Validate stock availability and update medicine quantities
    for (const item of prescriptionItems) {
      // Get current medicine stock
      const medicines = await db.select()
        .from(medicinesTable)
        .where(eq(medicinesTable.id, item.medicine_id))
        .execute();

      if (medicines.length === 0) {
        throw new Error(`Medicine with ID ${item.medicine_id} not found`);
      }

      const medicine = medicines[0];

      if (medicine.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for medicine: ${medicine.name}. Available: ${medicine.stock_quantity}, Required: ${item.quantity}`);
      }

      // Update medicine stock
      await db.update(medicinesTable)
        .set({
          stock_quantity: medicine.stock_quantity - item.quantity
        })
        .where(eq(medicinesTable.id, item.medicine_id))
        .execute();
    }

    // Update prescription status to dispensed
    const updatedPrescriptions = await db.update(prescriptionsTable)
      .set({
        status: 'dispensed'
      })
      .where(eq(prescriptionsTable.id, prescriptionId))
      .returning()
      .execute();

    const updatedPrescription = updatedPrescriptions[0];

    return {
      ...updatedPrescription,
      total_amount: parseFloat(updatedPrescription.total_amount)
    };
  } catch (error) {
    console.error('Prescription dispensing failed:', error);
    throw error;
  }
}
