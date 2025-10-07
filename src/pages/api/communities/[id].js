import { getCommunityById, updateCommunity, deleteCommunity } from '../../../../src/lib/services/community.service';
import { withAuth } from '../../../../src/lib/middleware/auth';

// Obtener una comunidad por su ID
async function getHandler(req, res) {
  try {
    const { id } = req.query;
    const includeMembers = req.query.includeMembers === 'true';
    
    const community = await getCommunityById(id, includeMembers);
    
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    return res.status(200).json(community);
  } catch (error) {
    console.error('Error fetching community:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// Actualizar una comunidad
async function putHandler(req, res) {
  try {
    const { id } = req.query;
    const { id: userId, isAdmin } = req.user;
    
    // Verificar si el usuario es el propietario o un administrador
    const community = await getCommunityById(id);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }
    
    if (community.ownerId !== userId && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const { name, description, location, latitude, longitude, imageUrl } = req.body;
    const updatedCommunity = await updateCommunity(id, {
      name,
      description,
      location,
      latitude,
      longitude,
      imageUrl
    });

    return res.status(200).json(updatedCommunity);
  } catch (error) {
    console.error('Error updating community:', error);
    return res.status(500).json({ 
      message: error.message || 'Internal server error' 
    });
  }
}

// Eliminar una comunidad
async function deleteHandler(req, res) {
  try {
    const { id } = req.query;
    const { id: userId, isAdmin } = req.user;
    
    // Verificar si el usuario es el propietario o un administrador
    const community = await getCommunityById(id);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }
    
    if (community.ownerId !== userId && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await deleteCommunity(id);
    return res.status(204).end();
  } catch (error) {
    console.error('Error deleting community:', error);
    return res.status(500).json({ 
      message: error.message || 'Internal server error' 
    });
  }
}

export default withAuth(async function handler(req, res) {
  switch (req.method) {
    case 'GET':
      return getHandler(req, res);
    case 'PUT':
      return putHandler(req, res);
    case 'DELETE':
      return deleteHandler(req, res);
    default:
      res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
      return res.status(405).json({ message: `Method ${req.method} not allowed` });
  }
});
