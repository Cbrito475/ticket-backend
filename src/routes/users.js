const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../utils/database');
const { validate } = require('../utils/validation');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  role: z.enum(['USER', 'TECHNICIAN', 'ADMIN']).optional(),
  department: z.string().optional()
});

// Listar usuarios (Admin)
router.get('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        createdAt: true,
        _count: { select: { tickets: true, assigned: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Error al listar usuarios' });
  }
});

// Obtener técnicos (para asignar)
router.get('/technicians', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const technicians = await prisma.user.findMany({
      where: { role: 'TECHNICIAN' },
      select: { id: true, name: true, email: true, department: true }
    });
    
    res.json(technicians);
  } catch (error) {
    res.status(500).json({ error: 'Error al listar técnicos' });
  }
});

// Actualizar usuario (Admin)
router.put('/:id', authenticate, requireRole('ADMIN'), validate(updateUserSchema), async (req, res) => {
  try {
    const { name, role, department } = req.body;
    
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(role && { role }),
        ...(department !== undefined && { department })
      },
      select: { id: true, name: true, email: true, role: true, department: true }
    });
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
});

// Eliminar usuario (Admin)
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    await prisma.user.delete({
      where: { id: req.params.id }
    });
    
    res.json({ message: 'Usuario eliminado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar usuario' });
  }
});

module.exports = router;