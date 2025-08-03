
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type LoginInput, type User } from '../schema';
import { eq } from 'drizzle-orm';

const JWT_SECRET = process.env['JWT_SECRET'] || 'default-secret-key';

// Simple hash function for demonstration (in production, use proper bcrypt)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'salt');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  const hash = await hashPassword(password);
  return hash === hashedPassword;
}

// Simple JWT implementation for demonstration
function generateToken(payload: object): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const tokenPayload = { ...payload, exp: now + (24 * 60 * 60) }; // 24 hours

  const encodedHeader = btoa(JSON.stringify(header));
  const encodedPayload = btoa(JSON.stringify(tokenPayload));
  const signature = btoa(`${encodedHeader}.${encodedPayload}.${JWT_SECRET}`);

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

export async function login(input: LoginInput): Promise<{ user: User; token: string } | null> {
  try {
    // Find user by username
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.username, input.username))
      .execute();

    if (users.length === 0) {
      return null; // User not found
    }

    const dbUser = users[0];

    // Check if user is active
    if (!dbUser.is_active) {
      return null; // User is inactive
    }

    // Verify password
    const isPasswordValid = await verifyPassword(input.password, dbUser.password);
    if (!isPasswordValid) {
      return null; // Invalid password
    }

    // Generate JWT token
    const token = generateToken({
      userId: dbUser.id,
      username: dbUser.username,
      role: dbUser.role
    });

    // Return user data and token
    const user: User = {
      id: dbUser.id,
      username: dbUser.username,
      password: dbUser.password,
      full_name: dbUser.full_name,
      role: dbUser.role,
      is_active: dbUser.is_active,
      created_at: dbUser.created_at
    };

    return { user, token };
  } catch (error) {
    console.error('Login failed:', error);
    throw error;
  }
}
