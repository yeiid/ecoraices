import { clearAuthCookie } from '../../../lib/auth.js';

export async function POST({ request }) {
  try {
    // Crear cookie para eliminar el token
    const clearCookie = clearAuthCookie();

    return new Response(JSON.stringify({ 
      success: true,
      message: 'Sesión cerrada exitosamente' 
    }), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Set-Cookie': clearCookie
      }
    });
  } catch (error) {
    console.error('Logout error:', error);
    return new Response(JSON.stringify({ 
      success: false,
      message: error.message || 'Ocurrió un error al cerrar sesión' 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
