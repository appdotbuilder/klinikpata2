
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { medicinesTable } from '../db/schema';
import { type CreateMedicineInput } from '../schema';
import { getMedicines } from '../handlers/get_medicines';

// Test medicine data
const testMedicines: CreateMedicineInput[] = [
  {
    name: 'Paracetamol',
    description: 'Pain reliever and fever reducer',
    unit: 'tablet',
    stock_quantity: 100,
    price: 5000
  },
  {
    name: 'Amoxicillin',
    description: 'Antibiotic medication',
    unit: 'capsule',
    stock_quantity: 50,
    price: 8000
  },
  {
    name: 'Vitamin C',
    description: null,
    unit: 'tablet',
    stock_quantity: 200,
    price: 3000
  }
];

describe('getMedicines', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no medicines exist', async () => {
    const result = await getMedicines();
    expect(result).toEqual([]);
  });

  it('should return all medicines ordered by name', async () => {
    // Insert test medicines
    await db.insert(medicinesTable)
      .values(testMedicines.map(medicine => ({
        ...medicine,
        price: medicine.price.toString()
      })))
      .execute();

    const result = await getMedicines();

    expect(result).toHaveLength(3);
    
    // Verify alphabetical ordering by name
    expect(result[0].name).toBe('Amoxicillin');
    expect(result[1].name).toBe('Paracetamol');
    expect(result[2].name).toBe('Vitamin C');
  });

  it('should return medicines with correct data types', async () => {
    // Insert single test medicine
    await db.insert(medicinesTable)
      .values({
        ...testMedicines[0],
        price: testMedicines[0].price.toString()
      })
      .execute();

    const result = await getMedicines();

    expect(result).toHaveLength(1);
    const medicine = result[0];

    // Verify field types and values
    expect(typeof medicine.id).toBe('number');
    expect(medicine.name).toBe('Paracetamol');
    expect(medicine.description).toBe('Pain reliever and fever reducer');
    expect(medicine.unit).toBe('tablet');
    expect(medicine.stock_quantity).toBe(100);
    expect(typeof medicine.price).toBe('number');
    expect(medicine.price).toBe(5000);
    expect(medicine.created_at).toBeInstanceOf(Date);
  });

  it('should handle medicines with null descriptions', async () => {
    // Insert medicine with null description
    await db.insert(medicinesTable)
      .values({
        ...testMedicines[2],
        price: testMedicines[2].price.toString()
      })
      .execute();

    const result = await getMedicines();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Vitamin C');
    expect(result[0].description).toBeNull();
  });

  it('should handle medicines with different stock quantities', async () => {
    // Insert medicines with various stock levels
    const medicines = [
      { ...testMedicines[0], stock_quantity: 0 }, // Out of stock
      { ...testMedicines[1], stock_quantity: 5 }, // Low stock
      { ...testMedicines[2], stock_quantity: 1000 } // High stock
    ];

    await db.insert(medicinesTable)
      .values(medicines.map(medicine => ({
        ...medicine,
        price: medicine.price.toString()
      })))
      .execute();

    const result = await getMedicines();

    expect(result).toHaveLength(3);
    
    // Verify stock quantities are preserved correctly
    const stockQuantities = result.map(m => m.stock_quantity).sort((a, b) => a - b);
    expect(stockQuantities).toEqual([0, 5, 1000]);
  });
});
