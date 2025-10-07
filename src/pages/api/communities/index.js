import { createCommunity, getUserCommunities } from '../../../../src/lib/services/community.service';
import { withAuth } from '../../../../src/lib/middleware/auth';

// Obtener todas las comunidades del usuario autenticado
async function getHandler(req, res) {
  try {
    const { id: userId } = req.user;
    const communities = await getUserCommunities(userId);
    return res.status(200).json(communities);
  } catch (error) {
    console.error('Error fetching communities:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// Crear una nueva comunidad
async function postHandler(req, res) {
  try {
    const { id: ownerId } = req.user;
    const { name, description, location, latitude, longitude, imageUrl } = req.body;

    // Validar campos requeridos
    if (!name) {
      return res.status(400).json({ message: 'Name is required' });
    }

    const community = await createCommunity({
      name,
      description,
      location,
      latitude,
      longitude,
      imageUrl,
      ownerId
    });

    return res.status(201).json(community);
  } catch (error) {
    console.error('Error creating community:', error);
    return res.status(500).json({ 
      message: error.message || 'Internal server error' 
    });
  }
}

export default withAuth(async function handler(req, res) {
  switch (req.method) {
    case 'GET':
      return getHandler(req, res);
    case 'POST':
      return postHandler(req, res);
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ message: `Method ${req.method} not allowed` });
  }
});
