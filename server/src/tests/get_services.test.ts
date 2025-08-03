
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { servicesTable } from '../db/schema';
import { getServices } from '../handlers/get_services';

describe('getServices', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no services exist', async () => {
    const result = await getServices();
    expect(result).toEqual([]);
  });

  it('should return all services when no filter applied', async () => {
    // Create test services
    await db.insert(servicesTable).values([
      {
        name: 'Konsultasi Umum',
        description: 'Pemeriksaan kesehatan umum',
        price: '50000.00',
        is_active: true
      },
      {
        name: 'Tes Darah',
        description: 'Pemeriksaan laboratorium darah',
        price: '75000.00', 
        is_active: false
      },
      {
        name: 'X-Ray',
        description: 'Pemeriksaan radiologi',
        price: '125000.00',
        is_active: true
      }
    ]).execute();

    const result = await getServices();

    expect(result).toHaveLength(3);
    expect(result.map(s => s.name)).toContain('Konsultasi Umum');
    expect(result.map(s => s.name)).toContain('Tes Darah');
    expect(result.map(s => s.name)).toContain('X-Ray');

    // Verify numeric conversion
    const consultation = result.find(s => s.name === 'Konsultasi Umum');
    expect(typeof consultation?.price).toBe('number');
    expect(consultation?.price).toBe(50000);
  });

  it('should return only active services when activeOnly is true', async () => {
    await db.insert(servicesTable).values([
      {
        name: 'Active Service',
        description: 'This service is active',
        price: '100000.00',
        is_active: true
      },
      {
        name: 'Inactive Service',
        description: 'This service is inactive',
        price: '200000.00',
        is_active: false
      }
    ]).execute();

    const result = await getServices(true);

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Active Service');
    expect(result[0].is_active).toBe(true);
    expect(typeof result[0].price).toBe('number');
    expect(result[0].price).toBe(100000);
  });

  it('should return only inactive services when activeOnly is false', async () => {
    await db.insert(servicesTable).values([
      {
        name: 'Active Service',
        description: 'This service is active',
        price: '100000.00',
        is_active: true
      },
      {
        name: 'Inactive Service',
        description: 'This service is inactive',
        price: '200000.00',
        is_active: false
      }
    ]).execute();

    const result = await getServices(false);

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Inactive Service');
    expect(result[0].is_active).toBe(false);
    expect(typeof result[0].price).toBe('number');
    expect(result[0].price).toBe(200000);
  });

  it('should handle services with nullable description', async () => {
    await db.insert(servicesTable).values({
      name: 'Service Without Description',
      description: null,
      price: '75000.50',
      is_active: true
    }).execute();

    const result = await getServices();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Service Without Description');
    expect(result[0].description).toBeNull();
    expect(result[0].price).toBe(75000.5);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should preserve all service fields correctly', async () => {
    await db.insert(servicesTable).values({
      name: 'Complete Service',
      description: 'Full service with all fields',
      price: '150000.75',
      is_active: true
    }).execute();

    const result = await getServices();

    expect(result).toHaveLength(1);
    const service = result[0];
    expect(service.id).toBeDefined();
    expect(service.name).toBe('Complete Service');
    expect(service.description).toBe('Full service with all fields');
    expect(service.price).toBe(150000.75);
    expect(service.is_active).toBe(true);
    expect(service.created_at).toBeInstanceOf(Date);
  });
});
