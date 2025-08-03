
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { salesTable, saleItemsTable, nonMedicalProductsTable, productCategoriesTable } from '../db/schema';
import { type CreateSaleInput } from '../schema';
import { createSale } from '../handlers/create_sale';
import { eq } from 'drizzle-orm';

describe('createSale', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let categoryId: number;
  let productId1: number;
  let productId2: number;

  beforeEach(async () => {
    // Create test product category
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Category for testing'
      })
      .returning()
      .execute();
    categoryId = categoryResult[0].id;

    // Create test products
    const product1Result = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryId,
        name: 'Test Product 1',
        description: 'First test product',
        stock_quantity: 50,
        price: '10.00',
        is_active: true
      })
      .returning()
      .execute();
    productId1 = product1Result[0].id;

    const product2Result = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryId,
        name: 'Test Product 2',
        description: 'Second test product',
        stock_quantity: 30,
        price: '25.50',
        is_active: true
      })
      .returning()
      .execute();
    productId2 = product2Result[0].id;
  });

  it('should create a sale with single item', async () => {
    const testInput: CreateSaleInput = {
      customer_name: 'John Doe',
      payment_amount: 50,
      payment_method: 'cash',
      items: [
        {
          product_id: productId1,
          quantity: 3
        }
      ]
    };

    const result = await createSale(testInput);

    // Basic field validation
    expect(result.customer_name).toEqual('John Doe');
    expect(result.total_amount).toEqual(30); // 3 * 10.00
    expect(result.payment_amount).toEqual(50);
    expect(result.change_amount).toEqual(20); // 50 - 30
    expect(result.payment_method).toEqual('cash');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(typeof result.total_amount).toBe('number');
    expect(typeof result.payment_amount).toBe('number');
    expect(typeof result.change_amount).toBe('number');
  });

  it('should create a sale with multiple items', async () => {
    const testInput: CreateSaleInput = {
      customer_name: 'Jane Smith',
      payment_amount: 100,
      payment_method: 'card',
      items: [
        {
          product_id: productId1,
          quantity: 2
        },
        {
          product_id: productId2,
          quantity: 1
        }
      ]
    };

    const result = await createSale(testInput);

    // Verify calculations: (2 * 10.00) + (1 * 25.50) = 45.50
    expect(result.total_amount).toEqual(45.5);
    expect(result.payment_amount).toEqual(100);
    expect(result.change_amount).toEqual(54.5); // 100 - 45.5
    expect(result.customer_name).toEqual('Jane Smith');
    expect(result.payment_method).toEqual('card');
  });

  it('should create sale items in database', async () => {
    const testInput: CreateSaleInput = {
      customer_name: 'Test Customer',
      payment_amount: 100,
      payment_method: 'cash',
      items: [
        {
          product_id: productId1,
          quantity: 2
        },
        {
          product_id: productId2,
          quantity: 1
        }
      ]
    };

    const result = await createSale(testInput);

    // Check sale items were created
    const saleItems = await db.select()
      .from(saleItemsTable)
      .where(eq(saleItemsTable.sale_id, result.id))
      .execute();

    expect(saleItems).toHaveLength(2);

    // Check first item
    const item1 = saleItems.find(item => item.product_id === productId1);
    expect(item1).toBeDefined();
    expect(item1!.quantity).toEqual(2);
    expect(parseFloat(item1!.unit_price)).toEqual(10);
    expect(parseFloat(item1!.total_price)).toEqual(20);

    // Check second item
    const item2 = saleItems.find(item => item.product_id === productId2);
    expect(item2).toBeDefined();
    expect(item2!.quantity).toEqual(1);
    expect(parseFloat(item2!.unit_price)).toEqual(25.5);
    expect(parseFloat(item2!.total_price)).toEqual(25.5);
  });

  it('should update product stock quantities', async () => {
    const testInput: CreateSaleInput = {
      customer_name: 'Stock Test',
      payment_amount: 200, // Sufficient payment: (5 * 10.00) + (3 * 25.50) = 50 + 76.5 = 126.5
      payment_method: 'cash',
      items: [
        {
          product_id: productId1,
          quantity: 5
        },
        {
          product_id: productId2,
          quantity: 3
        }
      ]
    };

    await createSale(testInput);

    // Check updated stock quantities
    const product1 = await db.select()
      .from(nonMedicalProductsTable)
      .where(eq(nonMedicalProductsTable.id, productId1))
      .execute();
    expect(product1[0].stock_quantity).toEqual(45); // 50 - 5

    const product2 = await db.select()
      .from(nonMedicalProductsTable)
      .where(eq(nonMedicalProductsTable.id, productId2))
      .execute();
    expect(product2[0].stock_quantity).toEqual(27); // 30 - 3
  });

  it('should handle null customer name', async () => {
    const testInput: CreateSaleInput = {
      customer_name: null,
      payment_amount: 20,
      payment_method: 'cash',
      items: [
        {
          product_id: productId1,
          quantity: 1
        }
      ]
    };

    const result = await createSale(testInput);

    expect(result.customer_name).toBeNull();
    expect(result.total_amount).toEqual(10);
    expect(result.change_amount).toEqual(10);
  });

  it('should throw error for non-existent product', async () => {
    const testInput: CreateSaleInput = {
      customer_name: 'Error Test',
      payment_amount: 100,
      payment_method: 'cash',
      items: [
        {
          product_id: 99999,
          quantity: 1
        }
      ]
    };

    expect(createSale(testInput)).rejects.toThrow(/Product with id 99999 not found/i);
  });

  it('should throw error for insufficient stock', async () => {
    const testInput: CreateSaleInput = {
      customer_name: 'Stock Error Test',
      payment_amount: 1000,
      payment_method: 'cash',
      items: [
        {
          product_id: productId1,
          quantity: 100 // More than available stock (50)
        }
      ]
    };

    expect(createSale(testInput)).rejects.toThrow(/Insufficient stock/i);
  });

  it('should throw error for insufficient payment', async () => {
    const testInput: CreateSaleInput = {
      customer_name: 'Payment Error Test',
      payment_amount: 5, // Less than total (10)
      payment_method: 'cash',
      items: [
        {
          product_id: productId1,
          quantity: 1
        }
      ]
    };

    expect(createSale(testInput)).rejects.toThrow(/Insufficient payment/i);
  });

  it('should throw error for inactive product', async () => {
    // Create inactive product
    const inactiveProductResult = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryId,
        name: 'Inactive Product',
        stock_quantity: 10,
        price: '15.00',
        is_active: false
      })
      .returning()
      .execute();

    const testInput: CreateSaleInput = {
      customer_name: 'Inactive Test',
      payment_amount: 20,
      payment_method: 'cash',
      items: [
        {
          product_id: inactiveProductResult[0].id,
          quantity: 1
        }
      ]
    };

    expect(createSale(testInput)).rejects.toThrow(/not active/i);
  });
});
