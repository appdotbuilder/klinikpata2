
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { medicinesTable } from '../db/schema';
import { type CreateMedicineInput } from '../schema';
import { createMedicine } from '../handlers/create_medicine';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateMedicineInput = {
  name: 'Paracetamol',
  description: 'Pain reliever and fever reducer',
  unit: 'tablet',
  stock_quantity: 100,
  price: 5000.50
};

describe('createMedicine', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a medicine', async () => {
    const result = await createMedicine(testInput);

    // Basic field validation
    expect(result.name).toEqual('Paracetamol');
    expect(result.description).toEqual('Pain reliever and fever reducer');
    expect(result.unit).toEqual('tablet');
    expect(result.stock_quantity).toEqual(100);
    expect(result.price).toEqual(5000.50);
    expect(typeof result.price).toBe('number');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save medicine to database', async () => {
    const result = await createMedicine(testInput);

    // Query using proper drizzle syntax
    const medicines = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, result.id))
      .execute();

    expect(medicines).toHaveLength(1);
    expect(medicines[0].name).toEqual('Paracetamol');
    expect(medicines[0].description).toEqual('Pain reliever and fever reducer');
    expect(medicines[0].unit).toEqual('tablet');
    expect(medicines[0].stock_quantity).toEqual(100);
    expect(parseFloat(medicines[0].price)).toEqual(5000.50);
    expect(medicines[0].created_at).toBeInstanceOf(Date);
  });

  it('should create medicine with null description', async () => {
    const inputWithNullDescription = {
      ...testInput,
      description: null
    };

    const result = await createMedicine(inputWithNullDescription);

    expect(result.name).toEqual('Paracetamol');
    expect(result.description).toBeNull();
    expect(result.unit).toEqual('tablet');
    expect(result.stock_quantity).toEqual(100);
    expect(result.price).toEqual(5000.50);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create medicine with zero stock', async () => {
    const inputWithZeroStock = {
      ...testInput,
      stock_quantity: 0
    };

    const result = await createMedicine(inputWithZeroStock);

    expect(result.stock_quantity).toEqual(0);
    expect(result.name).toEqual('Paracetamol');
    expect(result.price).toEqual(5000.50);
  });

  it('should handle decimal prices correctly', async () => {
    const inputWithDecimalPrice = {
      ...testInput,
      price: 1250.75
    };

    const result = await createMedicine(inputWithDecimalPrice);

    expect(result.price).toEqual(1250.75);
    expect(typeof result.price).toBe('number');

    // Verify in database
    const medicines = await db.select()
      .from(medicinesTable)
      .where(eq(medicinesTable.id, result.id))
      .execute();

    expect(parseFloat(medicines[0].price)).toEqual(1250.75);
  });
});
