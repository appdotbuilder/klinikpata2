
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type UpdateServiceInput, type CreateServiceInput } from '../schema';
import { updateService } from '../handlers/update_service';
import { eq } from 'drizzle-orm';

// Test data
const testServiceInput: CreateServiceInput = {
  name: 'Test Service',
  description: 'A service for testing',
  price: 100.00
};

const updateInput: UpdateServiceInput = {
  id: 1,
  name: 'Updated Service',
  description: 'Updated description',
  price: 150.50,
  is_active: false
};

describe('updateService', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a service with all fields', async () => {
    // Create initial service
    const created = await db.insert(servicesTable)
      .values({
        name: testServiceInput.name,
        description: testServiceInput.description,
        price: testServiceInput.price.toString()
      })
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Update the service
    const result = await updateService({
      ...updateInput,
      id: serviceId
    });

    expect(result.id).toBe(serviceId);
    expect(result.name).toBe('Updated Service');
    expect(result.description).toBe('Updated description');
    expect(result.price).toBe(150.50);
    expect(typeof result.price).toBe('number');
    expect(result.is_active).toBe(false);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update service partially', async () => {
    // Create initial service
    const created = await db.insert(servicesTable)
      .values({
        name: testServiceInput.name,
        description: testServiceInput.description,
        price: testServiceInput.price.toString()
      })
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Update only name and price
    const result = await updateService({
      id: serviceId,
      name: 'Partially Updated Service',
      price: 200.75
    });

    expect(result.id).toBe(serviceId);
    expect(result.name).toBe('Partially Updated Service');
    expect(result.description).toBe('A service for testing'); // Original value
    expect(result.price).toBe(200.75);
    expect(typeof result.price).toBe('number');
    expect(result.is_active).toBe(true); // Default value maintained
  });

  it('should save updated service to database', async () => {
    // Create initial service
    const created = await db.insert(servicesTable)
      .values({
        name: testServiceInput.name,
        description: testServiceInput.description,
        price: testServiceInput.price.toString()
      })
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Update the service
    await updateService({
      id: serviceId,
      name: 'Database Updated Service',
      price: 175.25,
      is_active: false
    });

    // Verify changes in database
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .execute();

    expect(services).toHaveLength(1);
    expect(services[0].name).toBe('Database Updated Service');
    expect(parseFloat(services[0].price)).toBe(175.25);
    expect(services[0].is_active).toBe(false);
    expect(services[0].description).toBe('A service for testing'); // Unchanged
  });

  it('should throw error when service does not exist', async () => {
    const nonExistentInput: UpdateServiceInput = {
      id: 999,
      name: 'Non-existent Service'
    };

    await expect(updateService(nonExistentInput)).rejects.toThrow(/Service with id 999 not found/i);
  });

  it('should handle null description update', async () => {
    // Create initial service with description
    const created = await db.insert(servicesTable)
      .values({
        name: testServiceInput.name,
        description: testServiceInput.description,
        price: testServiceInput.price.toString()
      })
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Update description to null
    const result = await updateService({
      id: serviceId,
      description: null
    });

    expect(result.id).toBe(serviceId);
    expect(result.name).toBe('Test Service'); // Original value
    expect(result.description).toBeNull();
    expect(result.price).toBe(100.00); // Original value
    expect(result.is_active).toBe(true); // Original value
  });

  it('should handle price precision correctly', async () => {
    // Create initial service
    const created = await db.insert(servicesTable)
      .values({
        name: testServiceInput.name,
        description: testServiceInput.description,
        price: testServiceInput.price.toString()
      })
      .returning()
      .execute();

    const serviceId = created[0].id;

    // Update with precise decimal price
    const precisePrice = 123.456789;
    const result = await updateService({
      id: serviceId,
      price: precisePrice
    });

    // Should be rounded to 2 decimal places due to numeric(10,2) column
    expect(result.price).toBe(123.46);
    expect(typeof result.price).toBe('number');

    // Verify in database
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId))
      .execute();

    expect(parseFloat(services[0].price)).toBe(123.46);
  });
});
