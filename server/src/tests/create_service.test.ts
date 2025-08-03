
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { type CreateServiceInput } from '../schema';
import { createService } from '../handlers/create_service';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateServiceInput = {
  name: 'Konsultasi Umum',
  description: 'Konsultasi kesehatan umum dengan dokter',
  price: 150000
};

describe('createService', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a service', async () => {
    const result = await createService(testInput);

    // Basic field validation
    expect(result.name).toEqual('Konsultasi Umum');
    expect(result.description).toEqual(testInput.description);
    expect(result.price).toEqual(150000);
    expect(typeof result.price).toEqual('number');
    expect(result.is_active).toEqual(true); // Default value
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save service to database', async () => {
    const result = await createService(testInput);

    // Query using proper drizzle syntax
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, result.id))
      .execute();

    expect(services).toHaveLength(1);
    expect(services[0].name).toEqual('Konsultasi Umum');
    expect(services[0].description).toEqual(testInput.description);
    expect(parseFloat(services[0].price)).toEqual(150000);
    expect(services[0].is_active).toEqual(true);
    expect(services[0].created_at).toBeInstanceOf(Date);
  });

  it('should create service with null description', async () => {
    const inputWithNullDescription: CreateServiceInput = {
      name: 'Pemeriksaan Darah',
      description: null,
      price: 75000
    };

    const result = await createService(inputWithNullDescription);

    expect(result.name).toEqual('Pemeriksaan Darah');
    expect(result.description).toBeNull();
    expect(result.price).toEqual(75000);
    expect(result.is_active).toEqual(true);
  });

  it('should handle decimal prices correctly', async () => {
    const inputWithDecimalPrice: CreateServiceInput = {
      name: 'X-Ray Thorax',
      description: 'Pemeriksaan rontgen dada',
      price: 125.50
    };

    const result = await createService(inputWithDecimalPrice);

    expect(result.price).toEqual(125.50);
    expect(typeof result.price).toEqual('number');

    // Verify in database
    const services = await db.select()
      .from(servicesTable)
      .where(eq(servicesTable.id, result.id))
      .execute();

    expect(parseFloat(services[0].price)).toEqual(125.50);
  });
});
