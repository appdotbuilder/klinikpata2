
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { nonMedicalProductsTable, productCategoriesTable } from '../db/schema';
import { updateNonMedicalProduct } from '../handlers/update_non_medical_product';
import { eq } from 'drizzle-orm';

describe('updateNonMedicalProduct', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testCategoryId: number;
  let testProductId: number;

  beforeEach(async () => {
    // Create test category
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Category for testing'
      })
      .returning()
      .execute();
    testCategoryId = categoryResult[0].id;

    // Create test product
    const productResult = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: testCategoryId,
        name: 'Original Product',
        description: 'Original description',
        stock_quantity: 50,
        price: '25.99',
        is_active: true
      })
      .returning()
      .execute();
    testProductId = productResult[0].id;
  });

  it('should update product name', async () => {
    const input = {
      id: testProductId,
      name: 'Updated Product Name'
    };

    const result = await updateNonMedicalProduct(input);

    expect(result.name).toEqual('Updated Product Name');
    expect(result.description).toEqual('Original description');
    expect(result.price).toEqual(25.99);
    expect(typeof result.price).toEqual('number');
    expect(result.stock_quantity).toEqual(50);
    expect(result.is_active).toEqual(true);
  });

  it('should update product price', async () => {
    const input = {
      id: testProductId,
      price: 35.50
    };

    const result = await updateNonMedicalProduct(input);

    expect(result.price).toEqual(35.50);
    expect(typeof result.price).toEqual('number');
    expect(result.name).toEqual('Original Product');
  });

  it('should update stock quantity', async () => {
    const input = {
      id: testProductId,
      stock_quantity: 75
    };

    const result = await updateNonMedicalProduct(input);

    expect(result.stock_quantity).toEqual(75);
    expect(result.name).toEqual('Original Product');
  });

  it('should update product status', async () => {
    const input = {
      id: testProductId,
      is_active: false
    };

    const result = await updateNonMedicalProduct(input);

    expect(result.is_active).toEqual(false);
    expect(result.name).toEqual('Original Product');
  });

  it('should update multiple fields at once', async () => {
    const input = {
      id: testProductId,
      name: 'Multi-Updated Product',
      description: 'Updated description',
      price: 42.99,
      stock_quantity: 100,
      is_active: false
    };

    const result = await updateNonMedicalProduct(input);

    expect(result.name).toEqual('Multi-Updated Product');
    expect(result.description).toEqual('Updated description');
    expect(result.price).toEqual(42.99);
    expect(typeof result.price).toEqual('number');
    expect(result.stock_quantity).toEqual(100);
    expect(result.is_active).toEqual(false);
  });

  it('should update product in database', async () => {
    const input = {
      id: testProductId,
      name: 'Database Updated Product',
      price: 19.99
    };

    await updateNonMedicalProduct(input);

    const products = await db.select()
      .from(nonMedicalProductsTable)
      .where(eq(nonMedicalProductsTable.id, testProductId))
      .execute();

    expect(products).toHaveLength(1);
    expect(products[0].name).toEqual('Database Updated Product');
    expect(parseFloat(products[0].price)).toEqual(19.99);
  });

  it('should handle null description update', async () => {
    const input = {
      id: testProductId,
      description: null
    };

    const result = await updateNonMedicalProduct(input);

    expect(result.description).toBeNull();
    expect(result.name).toEqual('Original Product');
  });

  it('should throw error when product not found', async () => {
    const input = {
      id: 99999,
      name: 'Non-existent Product'
    };

    expect(updateNonMedicalProduct(input)).rejects.toThrow(/product not found/i);
  });

  it('should handle zero stock quantity', async () => {
    const input = {
      id: testProductId,
      stock_quantity: 0
    };

    const result = await updateNonMedicalProduct(input);

    expect(result.stock_quantity).toEqual(0);
    expect(result.name).toEqual('Original Product');
  });
});
