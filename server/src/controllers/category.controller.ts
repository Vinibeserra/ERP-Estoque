import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';

const categorySchema = z.object({
  nome: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
});

export const getCategories = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { nome: 'asc' },
    });
    res.json(categories);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const createCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nome } = categorySchema.parse(req.body);

    const existing = await prisma.category.findUnique({ where: { nome } });
    if (existing) {
      res.status(400).json({ message: 'Categoria já cadastrada' });
      return;
    }

    const category = await prisma.category.create({ data: { nome } });
    res.status(201).json(category);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const updateCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { nome } = categorySchema.parse(req.body);

    const category = await prisma.category.update({ where: { id }, data: { nome } });
    res.json(category);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const deleteCategory = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    res.status(400).json({ message: 'Use a desativação de produtos em vez de excluir categorias' });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
