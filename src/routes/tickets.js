const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/database');
const { validate } = require('../utils/validation');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const ticketSchema = z.object({
  title: z.string().min(3, 'Título debe tener al menos 3 caracteres'),
  description: z.string().min(10, 'Descripción debe tener al menos 10 caracteres'),
  priority: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']).optional(),
  categoryId: z.string().optional()
});

const commentSchema = z.object({
  message: z.string().min(1, 'Mensaje requerido')
});

// Crear ticket (Usuario)
router.post('/', authenticate, validate(ticketSchema), async (req, res) => {
  try {
    const { title, description, priority, categoryId } = req.body;
    
    const ticket = await prisma.ticket.create({
      data: {
        title,
        description,
        priority: priority || 'MEDIA',
        categoryId,
        userId: req.user.id
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        category: true,
        technician: { select: { id: true, name: true, email: true } }
      }
    });
    
    res.status(201).json(ticket);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear ticket' });
  }
});

// Listar tickets
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, priority, myTickets } = req.query;
    
    const where = {};
    
    // Filtrar por estado
    if (status) where.status = status;
    if (priority) where.priority = priority;
    
    // Si es usuario normal, solo sus tickets
    if (myTickets === 'true' && req.user.role === 'USER') {
      where.userId = req.user.id;
    }
    
    // Si es técnico, ver tickets asignados
    if (req.user.role === 'TECHNICIAN') {
      where.OR = [
        { userId: req.user.id },
        { technicianId: req.user.id }
      ];
    }
    
    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        category: true,
        technician: { select: { id: true, name: true, email: true } },
        _count: { select: { comments: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ error: 'Error al listar tickets' });
  }
});

// Obtener ticket específico
router.get('/:id', authenticate, async (req, res) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        category: true,
        technician: { select: { id: true, name: true, email: true } },
        comments: {
          include: {
            user: { select: { id: true, name: true, email: true } }
          },
          orderBy: { createdAt: 'asc' }
        }
      }
    });
    
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener ticket' });
  }
});

// Actualizar ticket (Técnico/Admin)
router.put('/:id', authenticate, requireRole('TECHNICIAN', 'ADMIN'), async (req, res) => {
  try {
    const { status, priority, technicianId } = req.body;
    
    const ticket = await prisma.ticket.update({
      where: { id: req.params.id },
      data: {
        ...(status && { status }),
        ...(priority && { priority }),
        ...(technicianId && { technicianId })
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        category: true,
        technician: { select: { id: true, name: true, email: true } }
      }
    });
    
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar ticket' });
  }
});

// Agregar comentario
router.post('/:id/comments', authenticate, validate(commentSchema), async (req, res) => {
  try {
    const { message } = req.body;
    
    const comment = await prisma.comment.create({
      data: {
        message,
        ticketId: req.params.id,
        userId: req.user.id
      },
      include: {
        user: { select: { id: true, name: true, email: true } }
      }
    });
    
    // Actualizar fecha del ticket
    await prisma.ticket.update({
      where: { id: req.params.id },
      data: { updatedAt: new Date() }
    });
    
    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ error: 'Error al agregar comentario' });
  }
});

// Asignar ticket a técnico (Admin)
router.put('/:id/assign/:technicianId', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const ticket = await prisma.ticket.update({
      where: { id: req.params.id },
      data: {
        technicianId: req.params.technicianId,
        status: 'EN_PROGRESO'
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        technician: { select: { id: true, name: true, email: true } }
      }
    });
    
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: 'Error al asignar ticket' });
  }
});

// Estadísticas (Admin)
router.get('/stats/dashboard', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const total = await prisma.ticket.count();
    const abiertos = await prisma.ticket.count({ where: { status: 'ABIERTO' } });
    const enProgreso = await prisma.ticket.count({ where: { status: 'EN_PROGRESO' } });
    const resueltos = await prisma.ticket.count({ where: { status: 'RESUELTO' } });
    const cerrados = await prisma.ticket.count({ where: { status: 'CERRADO' } });
    
    const porPrioridad = await prisma.ticket.groupBy({
      by: ['priority'],
      _count: { id: true }
    });
    
    const porCategoria = await prisma.ticket.groupBy({
      by: ['categoryId'],
      _count: { id: true }
    });
    
    res.json({
      total,
      abiertos,
      enProgreso,
      resueltos,
      cerrados,
      porPrioridad,
      porCategoria
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

module.exports = router;