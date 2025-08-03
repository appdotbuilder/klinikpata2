
import { db } from '../db';
import { billsTable, billItemsTable, patientsTable, servicesTable, prescriptionsTable } from '../db/schema';
import { type CreateBillInput, type Bill } from '../schema';
import { eq } from 'drizzle-orm';

export const createBill = async (input: CreateBillInput): Promise<Bill> => {
  try {
    // Verify patient exists
    const patient = await db.select()
      .from(patientsTable)
      .where(eq(patientsTable.id, input.patient_id))
      .execute();

    if (patient.length === 0) {
      throw new Error('Patient not found');
    }

    // Calculate total amount from items
    let totalAmount = 0;
    const processedItems = [];

    for (const item of input.items) {
      let unitPrice = item.unit_price;

      // If service_id is provided, validate service exists
      if (item.service_id) {
        const service = await db.select()
          .from(servicesTable)
          .where(eq(servicesTable.id, item.service_id))
          .execute();

        if (service.length === 0) {
          throw new Error(`Service with id ${item.service_id} not found`);
        }
      }

      // If prescription_id is provided, validate prescription exists
      if (item.prescription_id) {
        const prescription = await db.select()
          .from(prescriptionsTable)
          .where(eq(prescriptionsTable.id, item.prescription_id))
          .execute();

        if (prescription.length === 0) {
          throw new Error(`Prescription with id ${item.prescription_id} not found`);
        }
      }

      const totalPrice = unitPrice * item.quantity;
      totalAmount += totalPrice;

      processedItems.push({
        ...item,
        total_price: totalPrice
      });
    }

    // Create the bill record
    const billResult = await db.insert(billsTable)
      .values({
        patient_id: input.patient_id,
        appointment_id: input.appointment_id,
        total_amount: totalAmount.toString(),
        paid_amount: '0',
        payment_status: 'belum_bayar',
        payment_method: null
      })
      .returning()
      .execute();

    const bill = billResult[0];

    // Create bill items
    if (processedItems.length > 0) {
      await db.insert(billItemsTable)
        .values(processedItems.map(item => ({
          bill_id: bill.id,
          service_id: item.service_id,
          prescription_id: item.prescription_id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price.toString(),
          total_price: item.total_price.toString()
        })))
        .execute();
    }

    // Return bill with numeric conversions
    return {
      ...bill,
      total_amount: parseFloat(bill.total_amount),
      paid_amount: parseFloat(bill.paid_amount)
    };
  } catch (error) {
    console.error('Bill creation failed:', error);
    throw error;
  }
};
