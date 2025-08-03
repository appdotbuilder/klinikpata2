
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { getUsers } from '../handlers/get_users';

describe('getUsers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no users exist', async () => {
    const result = await getUsers();
    expect(result).toEqual([]);
  });

  it('should return all users without password field', async () => {
    // Create test users
    await db.insert(usersTable).values([
      {
        username: 'doctor1',
        password: 'secret123',
        full_name: 'Dr. John Doe',
        role: 'dokter',
        is_active: true
      },
      {
        username: 'receptionist1',
        password: 'password456',
        full_name: 'Jane Smith',
        role: 'resepsionis',
        is_active: false
      }
    ]).execute();

    const result = await getUsers();

    expect(result).toHaveLength(2);
    
    // Check first user
    expect(result[0].username).toEqual('doctor1');
    expect(result[0].full_name).toEqual('Dr. John Doe');
    expect(result[0].role).toEqual('dokter');
    expect(result[0].is_active).toBe(true);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0]).not.toHaveProperty('password');

    // Check second user
    expect(result[1].username).toEqual('receptionist1');
    expect(result[1].full_name).toEqual('Jane Smith');
    expect(result[1].role).toEqual('resepsionis');
    expect(result[1].is_active).toBe(false);
    expect(result[1].id).toBeDefined();
    expect(result[1].created_at).toBeInstanceOf(Date);
    expect(result[1]).not.toHaveProperty('password');
  });

  it('should return users in database order', async () => {
    // Create users in specific order
    await db.insert(usersTable).values([
      {
        username: 'user_a',
        password: 'pass1',
        full_name: 'User A',
        role: 'dokter'
      },
      {
        username: 'user_b',
        password: 'pass2',
        full_name: 'User B',
        role: 'resepsionis'
      },
      {
        username: 'user_c',
        password: 'pass3',
        full_name: 'User C',
        role: 'dokter'
      }
    ]).execute();

    const result = await getUsers();

    expect(result).toHaveLength(3);
    expect(result[0].username).toEqual('user_a');
    expect(result[1].username).toEqual('user_b');
    expect(result[2].username).toEqual('user_c');

    // Verify all users don't have password field
    result.forEach(user => {
      expect(user).not.toHaveProperty('password');
      expect(user.id).toBeDefined();
      expect(user.created_at).toBeInstanceOf(Date);
    });
  });
});
