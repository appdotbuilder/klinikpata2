
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type LoginInput } from '../schema';
import { login } from '../handlers/login';

// Helper function to hash password (same as in handler)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'salt');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

describe('login', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should authenticate valid user credentials', async () => {
    // Create test user with hashed password
    const hashedPassword = await hashPassword('testpassword');
    
    await db.insert(usersTable).values({
      username: 'testuser',
      password: hashedPassword,
      full_name: 'Test User',
      role: 'dokter',
      is_active: true
    }).execute();

    const loginInput: LoginInput = {
      username: 'testuser',
      password: 'testpassword'
    };

    const result = await login(loginInput);

    expect(result).not.toBeNull();
    expect(result!.user.username).toEqual('testuser');
    expect(result!.user.full_name).toEqual('Test User');
    expect(result!.user.role).toEqual('dokter');
    expect(result!.user.is_active).toEqual(true);
    expect(result!.token).toBeDefined();
    expect(typeof result!.token).toBe('string');
    expect(result!.token.split('.')).toHaveLength(3); // JWT format
  });

  it('should return null for invalid username', async () => {
    const loginInput: LoginInput = {
      username: 'nonexistent',
      password: 'password'
    };

    const result = await login(loginInput);

    expect(result).toBeNull();
  });

  it('should return null for invalid password', async () => {
    // Create test user
    const hashedPassword = await hashPassword('correctpassword');
    
    await db.insert(usersTable).values({
      username: 'testuser',
      password: hashedPassword,
      full_name: 'Test User',
      role: 'resepsionis',
      is_active: true
    }).execute();

    const loginInput: LoginInput = {
      username: 'testuser',
      password: 'wrongpassword'
    };

    const result = await login(loginInput);

    expect(result).toBeNull();
  });

  it('should return null for inactive user', async () => {
    // Create inactive test user
    const hashedPassword = await hashPassword('testpassword');
    
    await db.insert(usersTable).values({
      username: 'inactiveuser',
      password: hashedPassword,
      full_name: 'Inactive User',
      role: 'dokter',
      is_active: false
    }).execute();

    const loginInput: LoginInput = {
      username: 'inactiveuser',
      password: 'testpassword'
    };

    const result = await login(loginInput);

    expect(result).toBeNull();
  });

  it('should generate valid token format', async () => {
    // Create test user
    const hashedPassword = await hashPassword('testpassword');
    
    await db.insert(usersTable).values({
      username: 'tokenuser',
      password: hashedPassword,
      full_name: 'Token User',
      role: 'resepsionis',
      is_active: true
    }).execute();

    const loginInput: LoginInput = {
      username: 'tokenuser',
      password: 'testpassword'
    };

    const result = await login(loginInput);

    expect(result).not.toBeNull();
    expect(result!.token).toBeDefined();
    
    // Verify token format (should have 3 parts separated by dots)
    const tokenParts = result!.token.split('.');
    expect(tokenParts).toHaveLength(3);
    
    // Verify token payload contains user info
    const payload = JSON.parse(atob(tokenParts[1]));
    expect(payload.username).toEqual('tokenuser');
    expect(payload.role).toEqual('resepsionis');
    expect(payload.userId).toBeDefined();
    expect(payload.exp).toBeDefined(); // Token should have expiration
  });

  it('should authenticate resepsionis role user', async () => {
    const hashedPassword = await hashPassword('receptionistpass');
    
    await db.insert(usersTable).values({
      username: 'receptionist',
      password: hashedPassword,
      full_name: 'Receptionist User',
      role: 'resepsionis',
      is_active: true
    }).execute();

    const loginInput: LoginInput = {
      username: 'receptionist',
      password: 'receptionistpass'
    };

    const result = await login(loginInput);

    expect(result).not.toBeNull();
    expect(result!.user.role).toEqual('resepsionis');
    expect(result!.user.full_name).toEqual('Receptionist User');
  });

  it('should store user with correct timestamps', async () => {
    const hashedPassword = await hashPassword('testpass');
    
    await db.insert(usersTable).values({
      username: 'timeuser',
      password: hashedPassword,
      full_name: 'Time User',
      role: 'dokter',
      is_active: true
    }).execute();

    const loginInput: LoginInput = {
      username: 'timeuser',
      password: 'testpass'
    };

    const result = await login(loginInput);

    expect(result).not.toBeNull();
    expect(result!.user.created_at).toBeInstanceOf(Date);
    expect(result!.user.created_at.getTime()).toBeLessThanOrEqual(Date.now());
  });
});
