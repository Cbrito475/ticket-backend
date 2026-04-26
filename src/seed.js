const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // Crear categorías
  const categories = ['Hardware', 'Software', 'Redes', 'Accesos', 'Otros'];
  
  for (const name of categories) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }
  
  // Crear usuario admin
  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@ticket.com' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@ticket.com',
      password: adminPassword,
      role: 'ADMIN',
      department: 'IT'
    }
  });
  
  // Crear técnico
  const techPassword = await bcrypt.hash('tecnico123', 10);
  await prisma.user.upsert({
    where: { email: 'tecnico@ticket.com' },
    update: {},
    create: {
      name: 'Técnico de Soporte',
      email: 'tecnico@ticket.com',
      password: techPassword,
      role: 'TECHNICIAN',
      department: 'Soporte TI'
    }
  });
  
  console.log('✅ Seed completado');
  console.log('Admin: admin@ticket.com / admin123');
  console.log('Técnico: tecnico@ticket.com / tecnico123');
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());