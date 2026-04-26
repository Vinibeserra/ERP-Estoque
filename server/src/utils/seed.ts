import dotenv from 'dotenv';
dotenv.config();

import prisma from './prisma';
import { hashPassword } from './hash';

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await hashPassword('Admin@123');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@stockpro.com' },
    update: {},
    create: {
      nome: 'Administrador',
      email: 'admin@stockpro.com',
      senha: adminPassword,
      role: 'ADMIN',
      ativo: true,
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create sample users
  const gerentePassword = await hashPassword('Gerente@123');
  await prisma.user.upsert({
    where: { email: 'gerente@stockpro.com' },
    update: {},
    create: {
      nome: 'João Gerente',
      email: 'gerente@stockpro.com',
      senha: gerentePassword,
      role: 'GERENTE',
      ativo: true,
    },
  });

  const vendedorPassword = await hashPassword('Vendedor@123');
  await prisma.user.upsert({
    where: { email: 'vendedor@stockpro.com' },
    update: {},
    create: {
      nome: 'Maria Vendedora',
      email: 'vendedor@stockpro.com',
      senha: vendedorPassword,
      role: 'VENDEDOR',
      ativo: true,
    },
  });
  console.log('✅ Sample users created');

  // Create categories
  const categories = ['Eletrônicos', 'Roupas', 'Alimentos', 'Ferramentas', 'Papelaria', 'Beleza'];
  const createdCategories: Record<string, string> = {};

  for (const cat of categories) {
    const created = await prisma.category.upsert({
      where: { nome: cat },
      update: {},
      create: { nome: cat },
    });
    createdCategories[cat] = created.id;
  }
  console.log('✅ Categories created');

  // Create sample products
  const products = [
    {
      nome: 'Notebook Dell Inspiron 15',
      descricao: 'Notebook com processador Intel i5, 8GB RAM, 256GB SSD',
      preco: 2899.99,
      custo: 2200.00,
      quantidade: 15,
      estoqueMinimo: 3,
      sku: 'NB-DELL-001',
      codigoBarras: '7891234567890',
      categoryId: createdCategories['Eletrônicos'],
    },
    {
      nome: 'Mouse Logitech MX Master 3',
      descricao: 'Mouse sem fio ergonômico',
      preco: 399.90,
      custo: 280.00,
      quantidade: 30,
      estoqueMinimo: 5,
      sku: 'MS-LOGI-001',
      codigoBarras: '7891234567891',
      categoryId: createdCategories['Eletrônicos'],
    },
    {
      nome: 'Teclado Mecânico Redragon',
      descricao: 'Teclado mecânico gamer RGB',
      preco: 249.90,
      custo: 150.00,
      quantidade: 2,
      estoqueMinimo: 5,
      sku: 'TC-REDR-001',
      codigoBarras: '7891234567892',
      categoryId: createdCategories['Eletrônicos'],
    },
    {
      nome: 'Camiseta Polo Masculina',
      descricao: 'Camiseta polo 100% algodão',
      preco: 89.90,
      custo: 45.00,
      quantidade: 50,
      estoqueMinimo: 10,
      sku: 'CP-POLO-001',
      categoryId: createdCategories['Roupas'],
    },
    {
      nome: 'Caneta BIC Azul (cx 50un)',
      descricao: 'Caixa com 50 canetas BIC azul',
      preco: 35.90,
      custo: 18.00,
      quantidade: 4,
      estoqueMinimo: 10,
      sku: 'CN-BIC-001',
      categoryId: createdCategories['Papelaria'],
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: product as Parameters<typeof prisma.product.create>[0]['data'],
    });
  }
  console.log('✅ Sample products created');

  // Create sample clients
  const clients = [
    {
      nome: 'Carlos Silva',
      telefone: '(11) 99999-0001',
      email: 'carlos.silva@email.com',
      cpfCnpj: '111.111.111-11',
      endereco: 'Rua das Flores, 123 - São Paulo/SP',
    },
    {
      nome: 'Ana Souza',
      telefone: '(11) 99999-0002',
      email: 'ana.souza@email.com',
      cpfCnpj: '222.222.222-22',
      endereco: 'Av. Paulista, 456 - São Paulo/SP',
    },
    {
      nome: 'Empresa Tech Ltda',
      telefone: '(11) 3333-0001',
      email: 'contato@techltda.com',
      cpfCnpj: '12.345.678/0001-90',
      endereco: 'Rua Tecnológica, 789 - São Paulo/SP',
    },
  ];

  for (const client of clients) {
    await prisma.client.upsert({
      where: { cpfCnpj: client.cpfCnpj },
      update: {},
      create: client,
    });
  }
  console.log('✅ Sample clients created');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📋 Login credentials:');
  console.log('  Admin:    admin@stockpro.com / Admin@123');
  console.log('  Gerente:  gerente@stockpro.com / Gerente@123');
  console.log('  Vendedor: vendedor@stockpro.com / Vendedor@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
