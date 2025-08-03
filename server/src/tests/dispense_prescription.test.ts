
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  prescriptionsTable, 
  prescriptionItemsTable, 
  medicinesTable, 
  patientsTable, 
  usersTable 
} from '../db/schema';
import { dispensePrescription } from '../handlers/dispense_prescription';
import { eq } from 'drizzle-orm';

describe('dispensePrescription', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should dispense a pending prescription and update medicine stock', async () => {
    // Create prerequisite data
    const users = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password123',
        full_name: 'Dr. John Doe',
        role: 'dokter'
      })
      .returning()
      .execute();

    const patients = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Jane Smith',
        date_of_birth: '1990-01-01',
        gender: 'perempuan',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    const medicines = await db.insert(medicinesTable)
      .values([
        {
          name: 'Paracetamol',
          unit: 'tablet',
          stock_quantity: 100,
          price: '5000'
        },
        {
          name: 'Amoxicillin',
          unit: 'capsule',
          stock_quantity: 50,
          price: '8000'
        }
      ])
      .returning()
      .execute();

    const prescriptions = await db.insert(prescriptionsTable)
      .values({
        patient_id: patients[0].id,
        doctor_id: users[0].id,
        total_amount: '25000',
        status: 'pending'
      })
      .returning()
      .execute();

    await db.insert(prescriptionItemsTable)
      .values([
        {
          prescription_id: prescriptions[0].id,
          medicine_id: medicines[0].id,
          quantity: 10,
          price: '5000',
          instructions: 'Take 1 tablet every 8 hours'
        },
        {
          prescription_id: prescriptions[0].id,
          medicine_id: medicines[1].id,
          quantity: 5,
          price: '8000',
          instructions: 'Take 1 capsule every 12 hours'
        }
      ])
      .execute();

    // Dispense prescription
    const result = await dispensePrescription(prescriptions[0].id);

    // Verify prescription status updated
    expect(result.status).toEqual('dispensed');
    expect(result.id).toEqual(prescriptions[0].id);
    expect(result.total_amount).toEqual(25000);

    // Verify medicine stock updated
    const updatedMedicines = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, medicines[0].id))
      .execute();

    expect(updatedMedicines[0].stock_quantity).toEqual(90); // 100 - 10

    const updatedMedicines2 = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, medicines[1].id))
      .execute();

    expect(updatedMedicines2[0].stock_quantity).toEqual(45); // 50 - 5
  });

  it('should throw error if prescription not found', async () => {
    await expect(dispensePrescription(999)).rejects.toThrow(/prescription not found/i);
  });

  it('should throw error if prescription already dispensed', async () => {
    // Create prerequisite data
    const users = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password123',
        full_name: 'Dr. John Doe',
        role: 'dokter'
      })
      .returning()
      .execute();

    const patients = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Jane Smith',
        date_of_birth: '1990-01-01',
        gender: 'perempuan',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    const prescriptions = await db.insert(prescriptionsTable)
      .values({
        patient_id: patients[0].id,
        doctor_id: users[0].id,
        total_amount: '25000',
        status: 'dispensed'
      })
      .returning()
      .execute();

    await expect(dispensePrescription(prescriptions[0].id)).rejects.toThrow(/already dispensed/i);
  });

  it('should throw error if insufficient medicine stock', async () => {
    // Create prerequisite data
    const users = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password123',
        full_name: 'Dr. John Doe',
        role: 'dokter'
      })
      .returning()
      .execute();

    const patients = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Jane Smith',
        date_of_birth: '1990-01-01',
        gender: 'perempuan',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    const medicines = await db.insert(medicinesTable)
      .values({
        name: 'Paracetamol',
        unit: 'tablet',
        stock_quantity: 5, // Low stock
        price: '5000'
      })
      .returning()
      .execute();

    const prescriptions = await db.insert(prescriptionsTable)
      .values({
        patient_id: patients[0].id,
        doctor_id: users[0].id,
        total_amount: '50000',
        status: 'pending'
      })
      .returning()
      .execute();

    await db.insert(prescriptionItemsTable)
      .values({
        prescription_id: prescriptions[0].id,
        medicine_id: medicines[0].id,
        quantity: 10, // More than available stock
        price: '5000',
        instructions: 'Take 1 tablet every 8 hours'
      })
      .execute();

    await expect(dispensePrescription(prescriptions[0].id)).rejects.toThrow(/insufficient stock/i);
  });

  it('should throw error if prescription has no items', async () => {
    // Create prerequisite data
    const users = await db.insert(usersTable)
      .values({
        username: 'doctor1',
        password: 'password123',
        full_name: 'Dr. John Doe',
        role: 'dokter'
      })
      .returning()
      .execute();

    const patients = await db.insert(patientsTable)
      .values({
        patient_code: 'P001',
        full_name: 'Jane Smith',
        date_of_birth: '1990-01-01',
        gender: 'perempuan',
        phone_number: '081234567890',
        address: 'Test Address'
      })
      .returning()
      .execute();

    const prescriptions = await db.insert(prescriptionsTable)
      .values({
        patient_id: patients[0].id,
        doctor_id: users[0].id,
        total_amount: '0',
        status: 'pending'
      })
      .returning()
      .execute();

    // No prescription items created

    await expect(dispensePrescription(prescriptions[0].id)).rejects.toThrow(/no items found/i);
  });
});
