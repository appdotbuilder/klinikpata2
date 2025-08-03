
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { nonMedicalProductsTable, productCategoriesTable } from '../db/schema';
import { getNonMedicalProducts } from '../handlers/get_non_medical_products';

describe('getNonMedicalProducts', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all active non-medical products', async () => {
    // Create product category
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Medical Equipment',
        description: 'Basic medical equipment'
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create active products
    await db.insert(nonMedicalProductsTable)
      .values([
        {
          category_id: categoryId,
          name: 'Thermometer',
          description: 'Digital thermometer',
          stock_quantity: 50,
          price: '25.99',
          is_active: true
        },
        {
          category_id: categoryId,
          name: 'Blood Pressure Monitor',
          description: 'Automatic BP monitor',
          stock_quantity: 20,
          price: '75.50',
          is_active: true
        }
      ])
      .execute();

    // Create inactive product (should not be returned)
    await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryId,
        name: 'Inactive Product',
        description: 'Should not appear',
        stock_quantity: 10,
        price: '10.00',
        is_active: false
      })
      .execute();

    const results = await getNonMedicalProducts();

    expect(results).toHaveLength(2);
    expect(results[0].name).toEqual('Thermometer');
    expect(results[0].description).toEqual('Digital thermometer');
    expect(results[0].stock_quantity).toEqual(50);
    expect(results[0].price).toEqual(25.99);
    expect(typeof results[0].price).toEqual('number');
    expect(results[0].is_active).toEqual(true);
    expect(results[0].category_id).toEqual(categoryId);
    expect(results[0].created_at).toBeInstanceOf(Date);

    expect(results[1].name).toEqual('Blood Pressure Monitor');
    expect(results[1].price).toEqual(75.50);
    expect(typeof results[1].price).toEqual('number');
  });

  it('should filter products by category when categoryId is provided', async () => {
    // Create two categories
    const category1Result = await db.insert(productCategoriesTable)
      .values({
        name: 'Category 1',
        description: 'First category'
      })
      .returning()
      .execute();

    const category2Result = await db.insert(productCategoriesTable)
      .values({
        name: 'Category 2',
        description: 'Second category'
      })
      .returning()
      .execute();

    const category1Id = category1Result[0].id;
    const category2Id = category2Result[0].id;

    // Create products in both categories
    await db.insert(nonMedicalProductsTable)
      .values([
        {
          category_id: category1Id,
          name: 'Product in Category 1',
          description: 'Description 1',
          stock_quantity: 10,
          price: '15.00',
          is_active: true
        },
        {
          category_id: category2Id,
          name: 'Product in Category 2',
          description: 'Description 2',
          stock_quantity: 20,
          price: '30.00',
          is_active: true
        }
      ])
      .execute();

    const results = await getNonMedicalProducts(category1Id);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Product in Category 1');
    expect(results[0].category_id).toEqual(category1Id);
    expect(results[0].price).toEqual(15.00);
  });

  it('should return empty array when no active products exist', async () => {
    // Create category
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Empty Category',
        description: 'No products here'
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create only inactive products
    await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryId,
        name: 'Inactive Product',
        description: 'Not active',
        stock_quantity: 5,
        price: '10.00',
        is_active: false
      })
      .execute();

    const results = await getNonMedicalProducts();

    expect(results).toHaveLength(0);
  });

  it('should return empty array when filtering by non-existent category', async () => {
    // Create category and product
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test description'
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryId,
        name: 'Test Product',
        description: 'Test description',
        stock_quantity: 10,
        price: '20.00',
        is_active: true
      })
      .execute();

    const results = await getNonMedicalProducts(99999); // Non-existent category

    expect(results).toHaveLength(0);
  });

  it('should handle products with null descriptions', async () => {
    // Create category
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: null
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create product with null description
    await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryId,
        name: 'Product with No Description',
        description: null,
        stock_quantity: 5,
        price: '12.50',
        is_active: true
      })
      .execute();

    const results = await getNonMedicalProducts();

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Product with No Description');
    expect(results[0].description).toBeNull();
    expect(results[0].price).toEqual(12.50);
  });
});
