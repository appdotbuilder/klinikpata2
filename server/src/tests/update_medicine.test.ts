
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { medicinesTable } from '../db/schema';
import { type UpdateMedicineInput, type CreateMedicineInput } from '../schema';
import { updateMedicine } from '../handlers/update_medicine';
import { eq } from 'drizzle-orm';

// Test medicine data
const testMedicine: CreateMedicineInput = {
  name: 'Aspirin',
  description: 'Pain reliever',
  unit: 'tablet',
  stock_quantity: 100,
  price: 5.50
};

const updateInput: UpdateMedicineInput = {
  id: 1, // Will be replaced with actual ID
  name: 'Updated Aspirin',
  description: 'Updated pain reliever',
  unit: 'capsule',
  stock_quantity: 150,
  price: 6.75
};

describe('updateMedicine', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all medicine fields', async () => {
    // Create test medicine first
    const createResult = await db.insert(medicinesTable)
      .values({
        ...testMedicine,
        price: testMedicine.price.toString()
      })
      .returning()
      .execute();

    const medicineId = createResult[0].id;

    // Update medicine
    const result = await updateMedicine({
      ...updateInput,
      id: medicineId
    });

    // Verify updated fields
    expect(result.id).toEqual(medicineId);
    expect(result.name).toEqual('Updated Aspirin');
    expect(result.description).toEqual('Updated pain reliever');
    expect(result.unit).toEqual('capsule');
    expect(result.stock_quantity).toEqual(150);
    expect(result.price).toEqual(6.75);
    expect(typeof result.price).toEqual('number');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update only specified fields', async () => {
    // Create test medicine first
    const createResult = await db.insert(medicinesTable)
      .values({
        ...testMedicine,
        price: testMedicine.price.toString()
      })
      .returning()
      .execute();

    const medicineId = createResult[0].id;

    // Update only name and price
    const partialUpdate: UpdateMedicineInput = {
      id: medicineId,
      name: 'Partially Updated Aspirin',
      price: 7.25
    };

    const result = await updateMedicine(partialUpdate);

    // Verify updated fields
    expect(result.name).toEqual('Partially Updated Aspirin');
    expect(result.price).toEqual(7.25);
    
    // Verify unchanged fields
    expect(result.description).toEqual('Pain reliever');
    expect(result.unit).toEqual('tablet');
    expect(result.stock_quantity).toEqual(100);
  });

  it('should save updated medicine to database', async () => {
    // Create test medicine first
    const createResult = await db.insert(medicinesTable)
      .values({
        ...testMedicine,
        price: testMedicine.price.toString()
      })
      .returning()
      .execute();

    const medicineId = createResult[0].id;

    // Update medicine
    await updateMedicine({
      ...updateInput,
      id: medicineId
    });

    // Query database to verify changes
    const medicines = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, medicineId))
      .execute();

    expect(medicines).toHaveLength(1);
    expect(medicines[0].name).toEqual('Updated Aspirin');
    expect(medicines[0].description).toEqual('Updated pain reliever');
    expect(medicines[0].unit).toEqual('capsule');
    expect(medicines[0].stock_quantity).toEqual(150);
    expect(parseFloat(medicines[0].price)).toEqual(6.75);
  });

  it('should update stock quantity properly', async () => {
    // Create test medicine first
    const createResult = await db.insert(medicinesTable)
      .values({
        ...testMedicine,
        price: testMedicine.price.toString()
      })
      .returning()
      .execute();

    const medicineId = createResult[0].id;

    // Update stock to zero
    const stockUpdate: UpdateMedicineInput = {
      id: medicineId,
      stock_quantity: 0
    };

    const result = await updateMedicine(stockUpdate);

    expect(result.stock_quantity).toEqual(0);
    
    // Verify in database
    const medicines = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, medicineId))
      .execute();

    expect(medicines[0].stock_quantity).toEqual(0);
  });

  it('should throw error for non-existent medicine', async () => {
    const nonExistentUpdate: UpdateMedicineInput = {
      id: 999,
      name: 'Non-existent Medicine'
    };

    await expect(updateMedicine(nonExistentUpdate)).rejects.toThrow(/medicine not found/i);
  });

  it('should handle null description update', async () => {
    // Create test medicine first
    const createResult = await db.insert(medicinesTable)
      .values({
        ...testMedicine,
        price: testMedicine.price.toString()
      })
      .returning()
      .execute();

    const medicineId = createResult[0].id;

    // Update description to null
    const nullDescriptionUpdate: UpdateMedicineInput = {
      id: medicineId,
      description: null
    };

    const result = await updateMedicine(nullDescriptionUpdate);

    expect(result.description).toBeNull();
    
    // Verify in database
    const medicines = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, medicineId))
      .execute();

    expect(medicines[0].description).toBeNull();
  });
});
