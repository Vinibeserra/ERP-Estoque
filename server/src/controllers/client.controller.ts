import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { createAuditLog } from '../utils/audit';
import { AuthRequest } from '../middlewares/auth.middleware';

const clientSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  telefone: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  cpfCnpj: z.string().optional(),
  endereco: z.string().optional(),
});

export const getClients = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { nome: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
        { cpfCnpj: { contains: search as string, mode: 'insensitive' } },
        { telefone: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.client.count({ where }),
    ]);

    res.json({ data: clients, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getClientById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        sales: {
          include: { items: { include: { product: { select: { nome: true } } } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!client) {
      res.status(404).json({ message: 'Cliente não encontrado' });
      return;
    }

    res.json(client);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const createClient = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = clientSchema.parse(req.body);

    if (data.email) {
      const existing = await prisma.client.findUnique({ where: { email: data.email } });
      if (existing) {
        res.status(400).json({ message: 'Email já cadastrado' });
        return;
      }
    }

    if (data.cpfCnpj) {
      const existing = await prisma.client.findUnique({ where: { cpfCnpj: data.cpfCnpj } });
      if (existing) {
        res.status(400).json({ message: 'CPF/CNPJ já cadastrado' });
        return;
      }
    }

    const client = await prisma.client.create({
      data: {
        ...data,
        email: data.email || null,
        cpfCnpj: data.cpfCnpj || null,
      },
    });

    await createAuditLog(req.user!.id, 'CREATE', 'Client', client.id, { nome: client.nome });

    res.status(201).json(client);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const updateClient = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const data = clientSchema.partial().parse(req.body);

    const client = await prisma.client.update({
      where: { id },
      data: {
        ...data,
        email: data.email || undefined,
      },
    });

    await createAuditLog(req.user!.id, 'UPDATE', 'Client', client.id, data);

    res.json(client);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
