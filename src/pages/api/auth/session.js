import { getCurrentUser } from '../../../lib/auth.js';

export async function GET({ request }) {
  try {
    const user = await getCurrentUser(request);

    if (!user) {
      return new Response(JSON.stringify({ 
        success: false,
        user: null,
        authenticated: false
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ 
      success: true,
      user,
      authenticated: true
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Session error:', error);
    return new Response(JSON.stringify({ 
      success: false,
      user: null,
      authenticated: false,
      message: 'Error al obtener información de sesión'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
