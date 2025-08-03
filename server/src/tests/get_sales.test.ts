
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { salesTable, saleItemsTable, nonMedicalProductsTable, productCategoriesTable } from '../db/schema';
import { getSales } from '../handlers/get_sales';

describe('getSales', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all sales when no date filters provided', async () => {
    // Create test category first
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category description'
      })
      .returning()
      .execute();

    // Create test product
    const productResult = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: 'Test product description',
        stock_quantity: 100,
        price: '10.50',
        is_active: true
      })
      .returning()
      .execute();

    // Create test sales
    const sale1Result = await db.insert(salesTable)
      .values({
        customer_name: 'Customer 1',
        total_amount: '25.50',
        payment_amount: '30.00',
        change_amount: '4.50',
        payment_method: 'cash'
      })
      .returning()
      .execute();

    const sale2Result = await db.insert(salesTable)
      .values({
        customer_name: 'Customer 2',
        total_amount: '15.75',
        payment_amount: '20.00',
        change_amount: '4.25',
        payment_method: 'card'
      })
      .returning()
      .execute();

    // Create sale items
    await db.insert(saleItemsTable)
      .values({
        sale_id: sale1Result[0].id,
        product_id: productResult[0].id,
        quantity: 2,
        unit_price: '10.50',
        total_price: '21.00'
      })
      .execute();

    const results = await getSales();

    expect(results).toHaveLength(2);
    
    // Verify numeric conversions
    expect(typeof results[0].total_amount).toBe('number');
    expect(typeof results[0].payment_amount).toBe('number');
    expect(typeof results[0].change_amount).toBe('number');
    
    // Verify data integrity - results should be ordered by created_at desc
    const sale1 = results.find(s => s.customer_name === 'Customer 1');
    expect(sale1).toBeDefined();
    expect(sale1!.total_amount).toBe(25.50);
    expect(sale1!.payment_amount).toBe(30.00);
    expect(sale1!.change_amount).toBe(4.50);
    expect(sale1!.payment_method).toBe('cash');

    const sale2 = results.find(s => s.customer_name === 'Customer 2');
    expect(sale2).toBeDefined();
    expect(sale2!.total_amount).toBe(15.75);
    expect(sale2!.payment_amount).toBe(20.00);
    expect(sale2!.change_amount).toBe(4.25);
    expect(sale2!.payment_method).toBe('card');
  });

  it('should filter sales by start date', async () => {
    // Create test category and product
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category description'
      })
      .returning()
      .execute();

    const productResult = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: 'Test product description',
        stock_quantity: 100,
        price: '10.50',
        is_active: true
      })
      .returning()
      .execute();

    // Create sales with different dates
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const today = new Date();

    // Sale from yesterday
    await db.insert(salesTable)
      .values({
        customer_name: 'Yesterday Customer',
        total_amount: '15.00',
        payment_amount: '15.00',
        change_amount: '0.00',
        payment_method: 'cash',
        created_at: yesterday
      })
      .execute();

    // Sale from today
    await db.insert(salesTable)
      .values({
        customer_name: 'Today Customer',
        total_amount: '25.00',
        payment_amount: '25.00',
        change_amount: '0.00',
        payment_method: 'card',
        created_at: today
      })
      .execute();

    const results = await getSales(today);

    expect(results).toHaveLength(1);
    expect(results[0].customer_name).toBe('Today Customer');
    expect(results[0].total_amount).toBe(25.00);
    expect(results[0].created_at).toBeInstanceOf(Date);
    expect(results[0].created_at >= today).toBe(true);
  });

  it('should filter sales by date range', async () => {
    // Create test category and product
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category description'
      })
      .returning()
      .execute();

    const productResult = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: 'Test product description',
        stock_quantity: 100,
        price: '10.50',
        is_active: true
      })
      .returning()
      .execute();

    // Create sales across different dates
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const today = new Date();

    // Sales on different days
    await db.insert(salesTable)
      .values({
        customer_name: 'Two Days Ago',
        total_amount: '10.00',
        payment_amount: '10.00',
        change_amount: '0.00',
        payment_method: 'cash',
        created_at: twoDaysAgo
      })
      .execute();

    await db.insert(salesTable)
      .values({
        customer_name: 'Yesterday',
        total_amount: '20.00',
        payment_amount: '20.00',
        change_amount: '0.00',
        payment_method: 'card',
        created_at: yesterday
      })
      .execute();

    await db.insert(salesTable)
      .values({
        customer_name: 'Today',
        total_amount: '30.00',
        payment_amount: '30.00',
        change_amount: '0.00',
        payment_method: 'cash',
        created_at: today
      })
      .execute();

    // Filter for yesterday to today range
    const results = await getSales(yesterday, today);

    expect(results).toHaveLength(2);
    
    const customerNames = results.map(r => r.customer_name);
    expect(customerNames).toContain('Yesterday');
    expect(customerNames).toContain('Today');
    expect(customerNames).not.toContain('Two Days Ago');

    // Verify all results are within date range
    results.forEach(sale => {
      expect(sale.created_at).toBeInstanceOf(Date);
      expect(sale.created_at >= yesterday).toBe(true);
      expect(sale.created_at <= today).toBe(true);
    });
  });

  it('should return empty array when no sales exist', async () => {
    const results = await getSales();

    expect(results).toHaveLength(0);
    expect(Array.isArray(results)).toBe(true);
  });

  it('should handle sales with null customer names', async () => {
    // Create test category and product
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category description'
      })
      .returning()
      .execute();

    const productResult = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: 'Test product description',
        stock_quantity: 100,
        price: '10.50',
        is_active: true
      })
      .returning()
      .execute();

    // Create sale with null customer name
    await db.insert(salesTable)
      .values({
        customer_name: null,
        total_amount: '15.50',
        payment_amount: '20.00',
        change_amount: '4.50',
        payment_method: 'cash'
      })
      .execute();

    const results = await getSales();

    expect(results).toHaveLength(1);
    expect(results[0].customer_name).toBeNull();
    expect(results[0].total_amount).toBe(15.50);
    expect(results[0].payment_amount).toBe(20.00);
    expect(results[0].change_amount).toBe(4.50);
  });

  it('should order sales by created_at descending', async () => {
    // Create test category and product
    const categoryResult = await db.insert(productCategoriesTable)
      .values({
        name: 'Test Category',
        description: 'Test category description'
      })
      .returning()
      .execute();

    const productResult = await db.insert(nonMedicalProductsTable)
      .values({
        category_id: categoryResult[0].id,
        name: 'Test Product',
        description: 'Test product description',
        stock_quantity: 100,
        price: '10.50',
        is_active: true
      })
      .returning()
      .execute();

    // Create sales at different times
    const firstTime = new Date('2024-01-01T10:00:00Z');
    const secondTime = new Date('2024-01-01T11:00:00Z');
    const thirdTime = new Date('2024-01-01T12:00:00Z');

    await db.insert(salesTable)
      .values({
        customer_name: 'First Sale',
        total_amount: '10.00',
        payment_amount: '10.00',
        change_amount: '0.00',
        payment_method: 'cash',
        created_at: firstTime
      })
      .execute();

    await db.insert(salesTable)
      .values({
        customer_name: 'Second Sale',
        total_amount: '20.00',
        payment_amount: '20.00',
        change_amount: '0.00',
        payment_method: 'card',
        created_at: secondTime
      })
      .execute();

    await db.insert(salesTable)
      .values({
        customer_name: 'Third Sale',
        total_amount: '30.00',
        payment_amount: '30.00',
        change_amount: '0.00',
        payment_method: 'cash',
        created_at: thirdTime
      })
      .execute();

    const results = await getSales();

    expect(results).toHaveLength(3);
    
    // Should be ordered by created_at descending (newest first)
    expect(results[0].customer_name).toBe('Third Sale');
    expect(results[1].customer_name).toBe('Second Sale');
    expect(results[2].customer_name).toBe('First Sale');

    // Verify timestamp ordering
    expect(results[0].created_at >= results[1].created_at).toBe(true);
    expect(results[1].created_at >= results[2].created_at).toBe(true);
  });
});
