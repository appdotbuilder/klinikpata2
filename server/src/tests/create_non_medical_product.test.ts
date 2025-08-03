
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productCategoriesTable, nonMedicalProductsTable } from '../db/schema';
import { type CreateNonMedicalProductInput } from '../schema';
import { createNonMedicalProduct } from '../handlers/create_non_medical_product';
import { eq } from 'drizzle-orm';

describe('createNonMedicalProduct', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a non-medical product', async () => {
    // Create test category first
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Health Accessories',
        description: 'Non-medical health accessories'
      })
      .returning()
      .execute();

    const testInput: CreateNonMedicalProductInput = {
      category_id: categoryResult[0].id,
      name: 'Digital Thermometer',
      description: 'Electronic thermometer for home use',
      stock_quantity: 50,
      price: 25.99
    };

    const result = await createNonMedicalProduct(testInput);

    // Basic field validation
    expect(result.id).toBeDefined();
    expect(result.category_id).toEqual(categoryResult[0].id);
    expect(result.name).toEqual('Digital Thermometer');
    expect(result.description).toEqual('Electronic thermometer for home use');
    expect(result.stock_quantity).toEqual(50);
    expect(result.price).toEqual(25.99);
    expect(typeof result.price).toBe('number');
    expect(result.is_active).toBe(true);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save product to database with correct numeric conversion', async () => {
    // Create test category first
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Medical Supplies',
        description: 'Basic medical supplies'
      })
      .returning()
      .execute();

    const testInput: CreateNonMedicalProductInput = {
      category_id: categoryResult[0].id,
      name: 'First Aid Kit',
      description: 'Complete first aid kit',
      stock_quantity: 25,
      price: 49.95
    };

    const result = await createNonMedicalProduct(testInput);

    // Query database to verify saved data
    const products = await db.select()
      .from(nonMedicalProductsTable)
      .where(eq(nonMedicalProductsTable.id, result.id))
      .execute();

    expect(products).toHaveLength(1);
    const savedProduct = products[0];
    expect(savedProduct.name).toEqual('First Aid Kit');
    expect(savedProduct.description).toEqual('Complete first aid kit');
    expect(savedProduct.stock_quantity).toEqual(25);
    expect(parseFloat(savedProduct.price)).toEqual(49.95);
    expect(savedProduct.is_active).toBe(true);
    expect(savedProduct.created_at).toBeInstanceOf(Date);
  });

  it('should set default active status to true', async () => {
    // Create test category first
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Wellness Products',
        description: 'General wellness products'
      })
      .returning()
      .execute();

    const testInput: CreateNonMedicalProductInput = {
      category_id: categoryResult[0].id,
      name: 'Vitamin C Tablets',
      description: null,
      stock_quantity: 100,
      price: 15.50
    };

    const result = await createNonMedicalProduct(testInput);

    expect(result.is_active).toBe(true);
    expect(result.description).toBeNull();
  });

  it('should throw error when category does not exist', async () => {
    const testInput: CreateNonMedicalProductInput = {
      category_id: 999, // Non-existent category
      name: 'Test Product',
      description: 'Test description',
      stock_quantity: 10,
      price: 20.00
    };

    expect(createNonMedicalProduct(testInput)).rejects.toThrow(/category.*not found/i);
  });

  it('should handle zero stock quantity correctly', async () => {
    // Create test category first
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Diagnostic Tools',
        description: 'Medical diagnostic tools'
      })
      .returning()
      .execute();

    const testInput: CreateNonMedicalProductInput = {
      category_id: categoryResult[0].id,
      name: 'Blood Pressure Monitor',
      description: 'Digital blood pressure monitor',
      stock_quantity: 0,
      price: 89.99
    };

    const result = await createNonMedicalProduct(testInput);

    expect(result.stock_quantity).toEqual(0);
    expect(result.price).toEqual(89.99);
    expect(typeof result.price).toBe('number');
  });
});
