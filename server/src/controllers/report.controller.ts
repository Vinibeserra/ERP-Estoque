import { Response } from 'express';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getSalesByPeriod = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;

    const where: Record<string, unknown> = { status: 'CONCLUIDA' };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) (where.createdAt as Record<string, unknown>).gte = new Date(startDate as string);
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        (where.createdAt as Record<string, unknown>).lte = end;
      }
    }

    const [sales, aggregate] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          client: { select: { nome: true } },
          user: { select: { nome: true } },
          items: { include: { product: { select: { nome: true, category: { select: { nome: true } } } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.sale.aggregate({
        where,
        _sum: { total: true, desconto: true },
        _count: { id: true },
        _avg: { total: true },
      }),
    ]);

    res.json({
      sales,
      summary: {
        total: Number(aggregate._sum.total || 0),
        totalDesconto: Number(aggregate._sum.desconto || 0),
        count: aggregate._count.id,
        ticketMedio: Number(aggregate._avg.total || 0),
      },
    });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getSalesBySeller = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter: Record<string, unknown> = {};
    if (startDate) dateFilter.gte = new Date(startDate as string);
    if (endDate) {
      const end = new Date(endDate as string);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }

    const sellers = await prisma.user.findMany({
      where: { role: { in: ['VENDEDOR', 'GERENTE', 'ADMIN'] } },
      select: {
        id: true,
        nome: true,
        role: true,
        sales: {
          where: {
            status: 'CONCLUIDA',
            ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
          },
          select: { total: true, createdAt: true },
        },
      },
    });

    const report = sellers.map((seller) => ({
      id: seller.id,
      nome: seller.nome,
      role: seller.role,
      totalVendas: seller.sales.length,
      totalFaturado: seller.sales.reduce((acc, s) => acc + Number(s.total), 0),
      ticketMedio: seller.sales.length > 0
        ? seller.sales.reduce((acc, s) => acc + Number(s.total), 0) / seller.sales.length
        : 0,
    }));

    res.json(report.sort((a, b) => b.totalFaturado - a.totalFaturado));
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getSalesByProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter: Record<string, unknown> = {};
    if (startDate) dateFilter.gte = new Date(startDate as string);
    if (endDate) {
      const end = new Date(endDate as string);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }

    const items = await prisma.saleItem.groupBy({
      by: ['productId'],
      where: {
        sale: {
          status: 'CONCLUIDA',
          ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
        },
      },
      _sum: { quantidade: true, subtotal: true },
      _count: { id: true },
      orderBy: { _sum: { subtotal: 'desc' } },
    });

    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { category: { select: { nome: true } } },
    });

    const report = items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return {
        productId: item.productId,
        nome: product?.nome || 'Produto',
        sku: product?.sku,
        categoria: product?.category.nome,
        totalVendido: item._sum.quantidade || 0,
        totalFaturado: Number(item._sum.subtotal || 0),
        numTransacoes: item._count.id,
      };
    });

    res.json(report);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getFinancialSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter: Record<string, unknown> = {};
    if (startDate) dateFilter.gte = new Date(startDate as string);
    if (endDate) {
      const end = new Date(endDate as string);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }

    const where = {
      status: 'CONCLUIDA' as const,
      ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
    };

    const [salesData, itemsData] = await Promise.all([
      prisma.sale.aggregate({
        where,
        _sum: { total: true, desconto: true },
        _count: { id: true },
        _avg: { total: true },
      }),
      prisma.saleItem.findMany({
        where: { sale: where },
        include: { product: { select: { custo: true } } },
      }),
    ]);

    const totalRevenue = Number(salesData._sum.total || 0);
    const totalCost = itemsData.reduce(
      (acc, item) => acc + Number(item.product.custo) * item.quantidade,
      0
    );
    const lucroEstimado = totalRevenue - totalCost;

    const byPayment = await prisma.sale.groupBy({
      by: ['metodoPagamento'],
      where,
      _sum: { total: true },
      _count: { id: true },
    });

    res.json({
      faturamento: totalRevenue,
      custoEstimado: totalCost,
      lucroEstimado,
      margemLucro: totalRevenue > 0 ? (lucroEstimado / totalRevenue) * 100 : 0,
      totalVendas: salesData._count.id,
      ticketMedio: Number(salesData._avg.total || 0),
      totalDescontos: Number(salesData._sum.desconto || 0),
      porFormaPagamento: byPayment.map((bp) => ({
        metodoPagamento: bp.metodoPagamento,
        total: Number(bp._sum.total || 0),
        count: bp._count.id,
      })),
    });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
