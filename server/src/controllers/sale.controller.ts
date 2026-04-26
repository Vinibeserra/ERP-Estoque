import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { createAuditLog } from '../utils/audit';
import { AuthRequest } from '../middlewares/auth.middleware';

const saleItemSchema = z.object({
  productId: z.string().min(1, 'Produto obrigatório'),
  quantidade: z.number().int().positive('Quantidade deve ser positiva'),
  preco: z.number().positive('Preço deve ser positivo'),
});

const saleSchema = z.object({
  clientId: z.string().min(1).optional().nullable(),
  metodoPagamento: z.enum(['PIX', 'CARTAO', 'DINHEIRO', 'BOLETO']),
  desconto: z.number().min(0).default(0),
  observacao: z.string().optional(),
  items: z.array(saleItemSchema).min(1, 'Pelo menos um item é obrigatório'),
});

export const getSales = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate, status, userId, clientId, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = {};

    // Vendedor can only see their own sales
    if (req.user!.role === 'VENDEDOR') {
      where.userId = req.user!.id;
    } else if (userId) {
      where.userId = userId;
    }

    if (clientId) where.clientId = clientId;
    if (status) where.status = status;

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) (where.createdAt as Record<string, unknown>).gte = new Date(startDate as string);
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        (where.createdAt as Record<string, unknown>).lte = end;
      }
    }

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          client: { select: { id: true, nome: true } },
          user: { select: { id: true, nome: true } },
          items: {
            include: { product: { select: { id: true, nome: true, sku: true } } },
          },
        },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.sale.count({ where }),
    ]);

    res.json({ data: sales, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getSaleById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        client: true,
        user: { select: { id: true, nome: true, email: true } },
        items: {
          include: { product: { select: { id: true, nome: true, sku: true, imagem: true } } },
        },
      },
    });

    if (!sale) {
      res.status(404).json({ message: 'Venda não encontrada' });
      return;
    }

    // Vendedor can only view their own sales
    if (req.user!.role === 'VENDEDOR' && sale.userId !== req.user!.id) {
      res.status(403).json({ message: 'Acesso negado' });
      return;
    }

    res.json(sale);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const createSale = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = saleSchema.parse(req.body);

    // Check stock availability and get current prices
    for (const item of data.items) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product) {
        res.status(404).json({ message: `Produto ${item.productId} não encontrado` });
        return;
      }
      if (!product.ativo) {
        res.status(400).json({ message: `Produto ${product.nome} está inativo` });
        return;
      }
      if (product.quantidade < item.quantidade) {
        res.status(400).json({
          message: `Estoque insuficiente para ${product.nome}. Disponível: ${product.quantidade}`,
        });
        return;
      }
    }

    // Calculate totals
    const subtotal = data.items.reduce((acc, item) => acc + item.preco * item.quantidade, 0);
    const total = subtotal - data.desconto;

    if (total < 0) {
      res.status(400).json({ message: 'Desconto não pode ser maior que o subtotal' });
      return;
    }

    // Create sale in transaction
    const sale = await prisma.$transaction(async (tx) => {
      const newSale = await tx.sale.create({
        data: {
          clientId: data.clientId || null,
          userId: req.user!.id,
          total,
          desconto: data.desconto,
          metodoPagamento: data.metodoPagamento,
          status: 'CONCLUIDA',
          observacao: data.observacao,
          items: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantidade: item.quantidade,
              preco: item.preco,
              subtotal: item.preco * item.quantidade,
            })),
          },
        },
        include: {
          client: { select: { id: true, nome: true } },
          user: { select: { id: true, nome: true } },
          items: {
            include: { product: { select: { id: true, nome: true, sku: true } } },
          },
        },
      });

      // Decrease stock
      for (const item of data.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { quantidade: { decrement: item.quantidade } },
        });
      }

      return newSale;
    });

    await createAuditLog(req.user!.id, 'CREATE', 'Sale', sale.id, { total, items: data.items.length });

    res.status(201).json(sale);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const cancelSale = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const sale = await prisma.sale.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!sale) {
      res.status(404).json({ message: 'Venda não encontrada' });
      return;
    }

    if (sale.status === 'CANCELADA') {
      res.status(400).json({ message: 'Venda já está cancelada' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.sale.update({ where: { id }, data: { status: 'CANCELADA' } });

      // Restore stock
      for (const item of sale.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { quantidade: { increment: item.quantidade } },
        });
      }
    });

    await createAuditLog(req.user!.id, 'CANCEL', 'Sale', id);

    res.json({ message: 'Venda cancelada com sucesso' });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
