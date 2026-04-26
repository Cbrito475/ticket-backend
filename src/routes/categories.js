const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/database');
const { validate } = require('../utils/validation');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const categorySchema = z.object({
  name: z.string().min(2, 'Nombre debe tener al menos 2 caracteres')
});

// Listar categorías
router.get('/', authenticate, async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: 'Error al listar categorías' });
  }
});

// Crear categoría (Admin)
router.post('/', authenticate, requireRole('ADMIN'), validate(categorySchema), async (req, res) => {
  try {
    const { name } = req.body;
    
    const existing = await prisma.category.findUnique({ where: { name } });
    if (existing) {
      return res.status(400).json({ error: 'Categoría ya existe' });
    }
    
    const category = await prisma.category.create({
      data: { name }
    });
    
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear categoría' });
  }
});

// Eliminar categoría (Admin)
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    await prisma.category.delete({
      where: { id: req.params.id }
    });
    
    res.json({ message: 'Categoría eliminada' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar categoría' });
  }
});

module.exports = router;