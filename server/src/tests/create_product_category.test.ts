
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productCategoriesTable } from '../db/schema';
import { createProductCategory } from '../handlers/create_product_category';
import { eq } from 'drizzle-orm';

// Test input with all fields
const testInput = {
  name: 'Test Category',
  description: 'A category for testing'
};

// Test input with minimal fields
const minimalInput = {
  name: 'Minimal Category',
  description: null
};

describe('createProductCategory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a product category with all fields', async () => {
    const result = await createProductCategory(testInput);

    // Basic field validation
    expect(result.name).toEqual('Test Category');
    expect(result.description).toEqual('A category for testing');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a product category with minimal fields', async () => {
    const result = await createProductCategory(minimalInput);

    // Basic field validation
    expect(result.name).toEqual('Minimal Category');
    expect(result.description).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save product category to database', async () => {
    const result = await createProductCategory(testInput);

    // Query using proper drizzle syntax
    const categories = await db.select()
      .from(productCategoriesTable)
      .where(eq(productCategoriesTable.id, result.id))
      .execute();

    expect(categories).toHaveLength(1);
    expect(categories[0].name).toEqual('Test Category');
    expect(categories[0].description).toEqual('A category for testing');
    expect(categories[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle undefined description as null', async () => {
    const inputWithUndefined = {
      name: 'Category with undefined description'
    };

    const result = await createProductCategory(inputWithUndefined);

    expect(result.name).toEqual('Category with undefined description');
    expect(result.description).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);

    // Verify in database
    const categories = await db.select()
      .from(productCategoriesTable)
      .where(eq(productCategoriesTable.id, result.id))
      .execute();

    expect(categories[0].description).toBeNull();
  });

  it('should allow duplicate category names', async () => {
    // Create first category
    const first = await createProductCategory(testInput);

    // Create another with same name - should succeed since no unique constraint
    const second = await createProductCategory(testInput);

    expect(first.id).not.toEqual(second.id);
    expect(first.name).toEqual(second.name);
    expect(first.name).toEqual('Test Category');
  });
});
