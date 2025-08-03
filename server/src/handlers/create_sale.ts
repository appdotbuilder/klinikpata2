
import { db } from '../db';
import { salesTable, saleItemsTable, nonMedicalProductsTable } from '../db/schema';
import { type CreateSaleInput, type Sale } from '../schema';
import { eq } from 'drizzle-orm';

export async function createSale(input: CreateSaleInput): Promise<Sale> {
  try {
    // First, validate all products exist and have sufficient stock
    let totalAmount = 0;
    const productUpdates: { id: number; newStock: number }[] = [];

    for (const item of input.items) {
      // Get product details
      const products = await db.select()
        .from(nonMedicalProductsTable)
        .where(eq(nonMedicalProductsTable.id, item.product_id))
        .execute();

      if (products.length === 0) {
        throw new Error(`Product with id ${item.product_id} not found`);
      }

      const product = products[0];

      // Check if product is active
      if (!product.is_active) {
        throw new Error(`Product ${product.name} is not active`);
      }

      // Check stock availability
      if (product.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for product ${product.name}. Available: ${product.stock_quantity}, requested: ${item.quantity}`);
      }

      // Calculate total price for this item
      const unitPrice = parseFloat(product.price);
      const itemTotal = unitPrice * item.quantity;
      totalAmount += itemTotal;

      // Prepare stock update
      productUpdates.push({
        id: product.id,
        newStock: product.stock_quantity - item.quantity
      });
    }

    // Calculate change amount
    const changeAmount = input.payment_amount - totalAmount;

    if (changeAmount < 0) {
      throw new Error(`Insufficient payment. Total: ${totalAmount}, paid: ${input.payment_amount}`);
    }

    // Create the sale record
    const saleResult = await db.insert(salesTable)
      .values({
        customer_name: input.customer_name,
        total_amount: totalAmount.toString(),
        payment_amount: input.payment_amount.toString(),
        change_amount: changeAmount.toString(),
        payment_method: input.payment_method
      })
      .returning()
      .execute();

    const sale = saleResult[0];

    // Create sale items and update product stock
    for (let i = 0; i < input.items.length; i++) {
      const item = input.items[i];
      const productUpdate = productUpdates[i];

      // Get product details again for price
      const products = await db.select()
        .from(nonMedicalProductsTable)
        .where(eq(nonMedicalProductsTable.id, item.product_id))
        .execute();

      const product = products[0];
      const unitPrice = parseFloat(product.price);
      const totalPrice = unitPrice * item.quantity;

      // Create sale item
      await db.insert(saleItemsTable)
        .values({
          sale_id: sale.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: unitPrice.toString(),
          total_price: totalPrice.toString()
        })
        .execute();

      // Update product stock
      await db.update(nonMedicalProductsTable)
        .set({ stock_quantity: productUpdate.newStock })
        .where(eq(nonMedicalProductsTable.id, productUpdate.id))
        .execute();
    }

    // Convert numeric fields back to numbers before returning
    return {
      ...sale,
      total_amount: parseFloat(sale.total_amount),
      payment_amount: parseFloat(sale.payment_amount),
      change_amount: parseFloat(sale.change_amount)
    };
  } catch (error) {
    console.error('Sale creation failed:', error);
    throw error;
  }
}
