import { 
  addCommunityMember, 
  updateCommunityMember, 
  removeCommunityMember,
  getCommunityById
} from '../../../../src/lib/services/community.service';
import { withAuth } from '../../../../src/lib/middleware/auth';

// Añadir un miembro a la comunidad
async function postHandler(req, res) {
  try {
    const { id: communityId } = req.query;
    const { id: currentUserId } = req.user;
    const { userId, role = 'MEMBER' } = req.body;

    // Verificar que el usuario actual es administrador de la comunidad
    const community = await getCommunityById(communityId, true);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const isAdmin = community.members.some(
      member => member.userId === currentUserId && 
               (member.role === 'ADMIN' || req.user.isAdmin)
    );

    if (!isAdmin) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // Añadir el miembro a la comunidad
    const result = await addCommunityMember(communityId, userId, role);
    return res.status(201).json(result);
  } catch (error) {
    console.error('Error adding community member:', error);
    return res.status(500).json({ 
      message: error.message || 'Internal server error' 
    });
  }
}

// Actualizar el rol de un miembro
async function putHandler(req, res) {
  try {
    const { id: communityId } = req.query;
    const { id: currentUserId } = req.user;
    const { userId, role } = req.body;

    // Verificar que el usuario actual es administrador de la comunidad
    const community = await getCommunityById(communityId, true);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const isAdmin = community.members.some(
      member => member.userId === currentUserId && 
               (member.role === 'ADMIN' || req.user.isAdmin)
    );

    if (!isAdmin) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // No permitir cambiar el rol del propietario
    if (community.ownerId === userId) {
      return res.status(400).json({ message: 'Cannot change owner role' });
    }

    // Actualizar el rol del miembro
    const result = await updateCommunityMember(communityId, userId, role);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Error updating community member:', error);
    return res.status(500).json({ 
      message: error.message || 'Internal server error' 
    });
  }
}

// Eliminar un miembro de la comunidad
async function deleteHandler(req, res) {
  try {
    const { id: communityId } = req.query;
    const { id: currentUserId } = req.user;
    const { userId } = req.body;

    // Verificar que el usuario actual es administrador de la comunidad o el propio usuario
    const community = await getCommunityById(communityId, true);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const isAdmin = community.members.some(
      member => member.userId === currentUserId && 
               (member.role === 'ADMIN' || req.user.isAdmin)
    );

    const isSelf = currentUserId === userId;

    if (!isAdmin && !isSelf) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // No permitir eliminar al propietario
    if (community.ownerId === userId) {
      return res.status(400).json({ message: 'Cannot remove community owner' });
    }

    // Eliminar al miembro de la comunidad
    await removeCommunityMember(communityId, userId);
    return res.status(204).end();
  } catch (error) {
    console.error('Error removing community member:', error);
    return res.status(500).json({ 
      message: error.message || 'Internal server error' 
    });
  }
}

export default withAuth(async function handler(req, res) {
  switch (req.method) {
    case 'POST':
      return postHandler(req, res);
    case 'PUT':
      return putHandler(req, res);
    case 'DELETE':
      return deleteHandler(req, res);
    default:
      res.setHeader('Allow', ['POST', 'PUT', 'DELETE']);
      return res.status(405).json({ message: `Method ${req.method} not allowed` });
  }
});
