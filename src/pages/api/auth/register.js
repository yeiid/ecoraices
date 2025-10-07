import { createUser } from '../../../lib/services/auth.service.js';
import { generateToken, createAuthCookie } from '../../../lib/auth.js';

export async function POST({ request }) {
  try {
    const { username, email, password, name, role } = await request.json();

    // Validar campos requeridos
    if (!username || !email || !password || !name) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: 'Todos los campos son requeridos' 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Validar longitud de contraseña
    if (password.length < 6) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: 'La contraseña debe tener al menos 6 caracteres' 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Validar rol
    if (role && !['COLLECTOR', 'COMMUNITY'].includes(role)) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: 'Rol inválido' 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Crear usuario
    const result = await createUser({
      username,
      email,
      password,
      name,
      role: role || 'COLLECTOR'
    });

    if (result.error) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: result.error 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Crear token JWT para login automático
    const token = generateToken({
      userId: result.id,
      email: result.email,
      role: result.role,
      isAdmin: false
    });

    // Crear cookie de autenticación
    const authCookie = createAuthCookie(token);

    return new Response(JSON.stringify({ 
      success: true,
      user: result,
      message: 'Usuario registrado exitosamente'
    }), {
      status: 201,
      headers: { 
        'Content-Type': 'application/json',
        'Set-Cookie': authCookie
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    return new Response(JSON.stringify({ 
      success: false,
      message: error.message || 'Ocurrió un error durante el registro' 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
