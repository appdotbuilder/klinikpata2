
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productCategoriesTable, nonMedicalProductsTable } from '../db/schema';
import { getProductCategories } from '../handlers/get_product_categories';

describe('getProductCategories', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no categories exist', async () => {
    const result = await getProductCategories();
    
    expect(result).toEqual([]);
  });

  it('should return all product categories', async () => {
    // Create test categories
    const categories = await db.insert(productCategoriesTable)
      .values([
        {
          name: 'Healthcare Products',
          description: 'Non-medical healthcare items'
        },
        {
          name: 'Medical Equipment',
          description: 'Basic medical equipment and tools'
        },
        {
          name: 'Personal Care',
          description: null
        }
      ])
      .returning()
      .execute();

    const result = await getProductCategories();

    expect(result).toHaveLength(3);
    
    // Check that all categories are returned with proper fields
    const healthcareCategory = result.find(c => c.name === 'Healthcare Products');
    expect(healthcareCategory).toBeDefined();
    expect(healthcareCategory!.description).toEqual('Non-medical healthcare items');
    expect(healthcareCategory!.id).toBeDefined();
    expect(healthcareCategory!.created_at).toBeInstanceOf(Date);

    const personalCareCategory = result.find(c => c.name === 'Personal Care');
    expect(personalCareCategory).toBeDefined();
    expect(personalCareCategory!.description).toBeNull();
  });

  it('should return categories ordered by name', async () => {
    // Create categories in non-alphabetical order
    await db.insert(productCategoriesTable)
      .values([
        { name: 'Zebra Category', description: 'Last alphabetically' },
        { name: 'Alpha Category', description: 'First alphabetically' },
        { name: 'Beta Category', description: 'Middle category' }
      ])
      .returning()
      .execute();

    const result = await getProductCategories();

    expect(result).toHaveLength(3);
    expect(result[0].name).toEqual('Alpha Category');
    expect(result[1].name).toEqual('Beta Category');
    expect(result[2].name).toEqual('Zebra Category');
  });

  it('should work correctly with categories that have products', async () => {
    // Create test category
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Category with products'
      })
      .returning()
      .execute();

    const categoryId = categoryResult[0].id;

    // Create products in the category
    await db.insert(nonMedicalProductsTable)
      .values([
        {
          category_id: categoryId,
          name: 'Test Product 1',
          description: 'First test product',
          stock_quantity: 10,
          price: '15.99'
        },
        {
          category_id: categoryId,
          name: 'Test Product 2',
          description: 'Second test product',  
          stock_quantity: 5,
          price: '25.50'
        }
      ])
      .execute();

    const result = await getProductCategories();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Test Category');
    expect(result[0].description).toEqual('Category with products');
    expect(result[0].id).toEqual(categoryId);
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle categories with and without products', async () => {
    // Create categories
    const categoryResults = await db.insert(productCategoriesTable)
      .values([
        {
          name: 'Category with Products',
          description: 'Has products'
        },
        {
          name: 'Empty Category',
          description: 'No products'
        }
      ])
      .returning()
      .execute();

    // Add product to first category only
    await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryResults[0].id,
        name: 'Test Product',
        description: 'A test product',
        stock_quantity: 1,
        price: '10.00'
      })
      .execute();

    const result = await getProductCategories();

    expect(result).toHaveLength(2);
    
    const categoryWithProducts = result.find(c => c.name === 'Category with Products');
    const emptyCategory = result.find(c => c.name === 'Empty Category');
    
    expect(categoryWithProducts).toBeDefined();
    expect(emptyCategory).toBeDefined();
    
    expect(categoryWithProducts!.description).toEqual('Has products');
    expect(emptyCategory!.description).toEqual('No products');
  });
});
