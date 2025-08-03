
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Test input for doctor
const testDoctorInput: CreateUserInput = {
  username: 'dr_john',
  password: 'securepassword123',
  full_name: 'Dr. John Smith',
  role: 'dokter'
};

// Test input for receptionist
const testReceptionistInput: CreateUserInput = {
  username: 'receptionist1',
  password: 'password456',
  full_name: 'Jane Doe',
  role: 'resepsionis'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a doctor user', async () => {
    const result = await createUser(testDoctorInput);

    // Basic field validation
    expect(result.username).toEqual('dr_john');
    expect(result.full_name).toEqual('Dr. John Smith');
    expect(result.role).toEqual('dokter');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    
    // Password should be hashed (not the original)
    expect(result.password).not.toEqual('securepassword123');
    expect(result.password.length).toBeGreaterThan(0);
  });

  it('should create a receptionist user', async () => {
    const result = await createUser(testReceptionistInput);

    expect(result.username).toEqual('receptionist1');
    expect(result.full_name).toEqual('Jane Doe');
    expect(result.role).toEqual('resepsionis');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save user to database', async () => {
    const result = await createUser(testDoctorInput);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].username).toEqual('dr_john');
    expect(users[0].full_name).toEqual('Dr. John Smith');
    expect(users[0].role).toEqual('dokter');
    expect(users[0].is_active).toEqual(true);
    expect(users[0].created_at).toBeInstanceOf(Date);
  });

  it('should hash the password', async () => {
    const result = await createUser(testDoctorInput);

    // Verify password is hashed
    expect(result.password).not.toEqual('securepassword123');
    expect(result.password.length).toBeGreaterThan(20); // Hashed passwords are longer

    // Verify the hashed password works with Bun.password.verify
    const isValid = await Bun.password.verify('securepassword123', result.password);
    expect(isValid).toBe(true);

    // Verify wrong password doesn't work
    const isInvalid = await Bun.password.verify('wrongpassword', result.password);
    expect(isInvalid).toBe(false);
  });

  it('should reject duplicate usernames', async () => {
    // Create first user
    await createUser(testDoctorInput);

    // Try to create another user with same username
    const duplicateInput: CreateUserInput = {
      username: 'dr_john', // Same username
      password: 'differentpassword',
      full_name: 'Dr. Different Person',
      role: 'dokter'
    };

    // Should throw error for duplicate username
    expect(createUser(duplicateInput)).rejects.toThrow();
  });

  it('should create users with different roles', async () => {
    const doctor = await createUser(testDoctorInput);
    const receptionist = await createUser(testReceptionistInput);

    expect(doctor.role).toEqual('dokter');
    expect(receptionist.role).toEqual('resepsionis');
    expect(doctor.id).not.toEqual(receptionist.id);
  });
});
