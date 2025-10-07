import { validateUser } from '../../../lib/services/auth.service.js';
import { generateToken, createAuthCookie } from '../../../lib/auth.js';

export async function POST({ request }) {
  try {
    const { email, password } = await request.json();

    // Validar campos requeridos
    if (!email || !password) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: 'Email y contraseña son requeridos' 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Validar usuario
    const { user, error } = await validateUser(email, password);

    if (error || !user) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: error || 'Credenciales inválidas' 
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Crear token JWT
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      isAdmin: user.isAdmin || false
    });

    // Crear cookie de autenticación
    const authCookie = createAuthCookie(token);

    // Devolver datos del usuario (sin información sensible)
    return new Response(JSON.stringify({ 
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        role: user.role,
        isAdmin: user.isAdmin || false
      }
    }), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Set-Cookie': authCookie
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return new Response(JSON.stringify({ 
      success: false,
      message: error.message || 'Ocurrió un error durante el inicio de sesión' 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
