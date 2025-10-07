import jwt from 'jsonwebtoken';
import { getUserById } from './services/auth.service.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const TOKEN_NAME = 'ecoraices_token';

export function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

export function getTokenFromCookies(cookies) {
  return cookies[TOKEN_NAME];
}

export async function getCurrentUser(request) {
  try {
    const cookies = parseCookies(request.headers.get('cookie') || '');
    const token = cookies[TOKEN_NAME];
    
    if (!token) {
      return null;
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) {
      return null;
    }

    const user = await getUserById(decoded.userId);
    return user;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

export function parseCookies(cookieString) {
  const cookies = {};
  if (!cookieString) return cookies;
  
  cookieString.split(';').forEach(cookie => {
    const [name, value] = cookie.trim().split('=');
    if (name && value) {
      cookies[name] = decodeURIComponent(value);
    }
  });
  
  return cookies;
}

export function createAuthCookie(token) {
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  return `${TOKEN_NAME}=${token}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}

export function clearAuthCookie() {
  return `${TOKEN_NAME}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax`;
}

// Middleware para verificar autenticación en páginas
export async function requireAuth(request) {
  const user = await getCurrentUser(request);
  if (!user) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: '/auth/login'
      }
    });
  }
  return user;
}

// Verificar si el usuario es admin
export function requireAdmin(user) {
  return user && user.isAdmin;
}

// Verificar si el usuario puede crear comunidades
export function canCreateCommunity(user) {
  return user && (user.role === 'COMMUNITY' || user.isAdmin);
}
