import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { hashPassword } from '../utils/hash';
import { createAuditLog } from '../utils/audit';
import { AuthRequest } from '../middlewares/auth.middleware';

const createUserSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  senha: z.string().min(6, 'Senha deve ter ao menos 6 caracteres'),
  role: z.enum(['ADMIN', 'GERENTE', 'VENDEDOR']),
});

const updateUserSchema = z.object({
  nome: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(['ADMIN', 'GERENTE', 'VENDEDOR']).optional(),
});

const resetPasswordSchema = z.object({
  novaSenha: z.string().min(6, 'Senha deve ter ao menos 6 caracteres'),
});

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role, search, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { nome: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, nome: true, email: true, role: true, ativo: true, createdAt: true },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ data: users, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = createUserSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      res.status(400).json({ message: 'Email já cadastrado' });
      return;
    }

    const hashedPassword = await hashPassword(data.senha);
    const user = await prisma.user.create({
      data: { ...data, senha: hashedPassword },
      select: { id: true, nome: true, email: true, role: true, ativo: true, createdAt: true },
    });

    await createAuditLog(req.user!.id, 'CREATE', 'User', user.id, { nome: user.nome, email: user.email });

    res.status(201).json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const data = updateUserSchema.parse(req.body);

    if (data.email) {
      const existing = await prisma.user.findFirst({
        where: { email: data.email, NOT: { id } },
      });
      if (existing) {
        res.status(400).json({ message: 'Email já cadastrado' });
        return;
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, nome: true, email: true, role: true, ativo: true, createdAt: true },
    });

    await createAuditLog(req.user!.id, 'UPDATE', 'User', user.id, data);

    res.json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const toggleUserActive = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (id === req.user!.id) {
      res.status(400).json({ message: 'Você não pode desativar sua própria conta' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      res.status(404).json({ message: 'Usuário não encontrado' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { ativo: !user.ativo },
      select: { id: true, nome: true, email: true, role: true, ativo: true },
    });

    await createAuditLog(req.user!.id, updated.ativo ? 'ACTIVATE' : 'DEACTIVATE', 'User', id);

    res.json(updated);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const resetPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { novaSenha } = resetPasswordSchema.parse(req.body);

    const hashedPassword = await hashPassword(novaSenha);
    await prisma.user.update({
      where: { id },
      data: { senha: hashedPassword },
    });

    await createAuditLog(req.user!.id, 'RESET_PASSWORD', 'User', id);

    res.json({ message: 'Senha redefinida com sucesso' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
