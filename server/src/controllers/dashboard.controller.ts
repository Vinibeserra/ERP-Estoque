import { Response } from 'express';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getSummary = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);

    const [
      todaySales,
      monthSales,
      totalProducts,
      activeUsers,
      topProducts,
    ] = await Promise.all([
      // Today's sales
      prisma.sale.aggregate({
        where: {
          createdAt: { gte: today, lte: todayEnd },
          status: 'CONCLUIDA',
        },
        _sum: { total: true },
        _count: { id: true },
      }),
      // Month's sales
      prisma.sale.aggregate({
        where: {
          createdAt: { gte: firstDayOfMonth, lte: lastDayOfMonth },
          status: 'CONCLUIDA',
        },
        _sum: { total: true },
        _count: { id: true },
      }),
      // Total active products
      prisma.product.count({ where: { ativo: true } }),
      // Active users
      prisma.user.count({ where: { ativo: true } }),
      // Top selling products
      prisma.saleItem.groupBy({
        by: ['productId'],
        _sum: { quantidade: true, subtotal: true },
        orderBy: { _sum: { subtotal: 'desc' } },
        take: 5,
      }),
    ]);

    // Low stock: field-to-field comparison requires aggregateRaw in MongoDB
    const lowStockResult = await prisma.product.aggregateRaw({
      pipeline: [
        {
          $match: {
            ativo: true,
            $expr: { $lte: ['$quantidade', '$estoqueMinimo'] },
          },
        },
        { $count: 'count' },
      ],
    }) as Array<{ count: number }>;

    const lowStockCount = lowStockResult.length > 0 ? lowStockResult[0].count : 0;

    const topProductIds = topProducts.map((p) => p.productId);
    const topProductDetails = await prisma.product.findMany({
      where: { id: { in: topProductIds } },
      select: { id: true, nome: true, imagem: true },
    });

    const topProductsFormatted = topProducts.map((tp) => {
      const detail = topProductDetails.find((p) => p.id === tp.productId);
      return {
        productId: tp.productId,
        nome: detail?.nome || 'Produto',
        imagem: detail?.imagem,
        totalVendido: tp._sum.quantidade || 0,
        totalFaturado: Number(tp._sum.subtotal || 0),
      };
    });

    const todayRevenue = Number(todaySales._sum.total || 0);
    const monthRevenue = Number(monthSales._sum.total || 0);
    const todayCount = todaySales._count.id;
    const monthCount = monthSales._count.id;
    const averageTicket = monthCount > 0 ? monthRevenue / monthCount : 0;

    res.json({
      faturamentoHoje: todayRevenue,
      vendasHoje: todayCount,
      faturamentoMes: monthRevenue,
      vendasMes: monthCount,
      ticketMedio: averageTicket,
      totalProdutos: totalProducts,
      usuariosAtivos: activeUsers,
      estoqueBaixo: lowStockCount,
      topProdutos: topProductsFormatted,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getSalesChart = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { days = '30' } = req.query;
    const daysNum = parseInt(days as string);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysNum);
    startDate.setHours(0, 0, 0, 0);

    const sales = await prisma.sale.aggregateRaw({
      pipeline: [
        {
          $match: {
            status: 'CONCLUIDA',
            createdAt: { $gte: { $date: startDate.toISOString() } },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            total: { $sum: '$total' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id',
            total: 1,
            count: 1,
          },
        },
      ],
    }) as Array<{ date: string; total: number; count: number }>;

    res.json(sales);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getCategorySales = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const firstDayOfMonth = new Date();
    firstDayOfMonth.setDate(1);
    firstDayOfMonth.setHours(0, 0, 0, 0);

    const categorySales = await prisma.saleItem.aggregateRaw({
      pipeline: [
        {
          $lookup: {
            from: 'sales',
            localField: 'saleId',
            foreignField: '_id',
            as: 'sale',
          },
        },
        { $unwind: '$sale' },
        {
          $match: {
            'sale.status': 'CONCLUIDA',
            'sale.createdAt': { $gte: { $date: firstDayOfMonth.toISOString() } },
          },
        },
        {
          $lookup: {
            from: 'products',
            localField: 'productId',
            foreignField: '_id',
            as: 'product',
          },
        },
        { $unwind: '$product' },
        {
          $lookup: {
            from: 'categories',
            localField: 'product.categoryId',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: '$category' },
        {
          $group: {
            _id: '$category._id',
            categoryName: { $first: '$category.nome' },
            total: { $sum: '$subtotal' },
            saleIds: { $addToSet: '$saleId' },
          },
        },
        {
          $project: {
            _id: 0,
            categoryId: { $toString: '$_id' },
            categoryName: 1,
            total: 1,
            count: { $size: '$saleIds' },
          },
        },
        { $sort: { total: -1 } },
      ],
    }) as Array<{ categoryId: string; categoryName: string; total: number; count: number }>;

    res.json(categorySales);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
