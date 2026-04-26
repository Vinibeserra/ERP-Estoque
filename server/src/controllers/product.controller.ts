import { Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { createAuditLog } from '../utils/audit';
import { AuthRequest } from '../middlewares/auth.middleware';

const productSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  descricao: z.string().optional(),
  preco: z.number().positive('Preço deve ser positivo'),
  custo: z.number().positive('Custo deve ser positivo'),
  quantidade: z.number().int().min(0, 'Quantidade não pode ser negativa'),
  estoqueMinimo: z.number().int().min(0).default(5),
  sku: z.string().min(1, 'SKU obrigatório'),
  codigoBarras: z.string().optional(),
  categoryId: z.string().min(1, 'Categoria obrigatória'),
  ativo: z.boolean().optional().default(true),
});

export const getProducts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, categoryId, lowStock, ativo, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { nome: { contains: search as string, mode: 'insensitive' } },
        { sku: { contains: search as string, mode: 'insensitive' } },
        { codigoBarras: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (categoryId) where.categoryId = categoryId;
    if (ativo !== undefined) where.ativo = ativo === 'true';

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: { select: { id: true, nome: true } } },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count({ where }),
    ]);

    let result = products.map((p) => ({
      ...p,
      estoquebaixo: p.quantidade <= p.estoqueMinimo,
    }));

    if (lowStock === 'true') {
      result = result.filter((p) => p.estoquebaixo);
    }

    res.json({ data: result, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getProductById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!product) {
      res.status(404).json({ message: 'Produto não encontrado' });
      return;
    }

    res.json(product);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const createProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const body = { ...req.body };
    if (body.preco) body.preco = parseFloat(body.preco);
    if (body.custo) body.custo = parseFloat(body.custo);
    if (body.quantidade !== undefined) body.quantidade = parseInt(body.quantidade);
    if (body.estoqueMinimo !== undefined) body.estoqueMinimo = parseInt(body.estoqueMinimo);

    const data = productSchema.parse(body);

    const existing = await prisma.product.findUnique({ where: { sku: data.sku } });
    if (existing) {
      res.status(400).json({ message: 'SKU já cadastrado' });
      return;
    }

    if (data.codigoBarras) {
      const existingBarcode = await prisma.product.findUnique({ where: { codigoBarras: data.codigoBarras } });
      if (existingBarcode) {
        res.status(400).json({ message: 'Código de barras já cadastrado' });
        return;
      }
    }

    const imagePath = req.file ? `/uploads/products/${req.file.filename}` : undefined;

    const product = await prisma.product.create({
      data: { ...data, imagem: imagePath },
      include: { category: { select: { id: true, nome: true } } },
    });

    await createAuditLog(req.user!.id, 'CREATE', 'Product', product.id, { nome: product.nome });

    res.status(201).json(product);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const updateProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const body = { ...req.body };
    if (body.preco) body.preco = parseFloat(body.preco);
    if (body.custo) body.custo = parseFloat(body.custo);
    if (body.quantidade !== undefined) body.quantidade = parseInt(body.quantidade);
    if (body.estoqueMinimo !== undefined) body.estoqueMinimo = parseInt(body.estoqueMinimo);

    const data = productSchema.partial().parse(body);

    if (data.sku) {
      const existing = await prisma.product.findFirst({ where: { sku: data.sku, NOT: { id } } });
      if (existing) {
        res.status(400).json({ message: 'SKU já cadastrado' });
        return;
      }
    }

    const imagePath = req.file ? `/uploads/products/${req.file.filename}` : undefined;
    const updateData = imagePath ? { ...data, imagem: imagePath } : data;

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { category: { select: { id: true, nome: true } } },
    });

    await createAuditLog(req.user!.id, 'UPDATE', 'Product', product.id, data);

    res.json(product);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const deleteProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await prisma.product.update({
      where: { id },
      data: { ativo: false },
    });

    await createAuditLog(req.user!.id, 'DELETE', 'Product', id);

    res.json({ message: 'Produto desativado com sucesso' });
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getLowStockProducts = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    // MongoDB aggregation to compare quantidade <= estoqueMinimo (field-to-field comparison)
    const products = await prisma.product.aggregateRaw({
      pipeline: [
        {
          $match: {
            ativo: true,
            $expr: { $lte: ['$quantidade', '$estoqueMinimo'] },
          },
        },
        {
          $project: {
            _id: 0,
            id: { $toString: '$_id' },
            nome: 1,
            quantidade: 1,
            estoqueMinimo: 1,
            sku: 1,
          },
        },
        { $sort: { quantidade: 1 } },
      ],
    });

    res.json(products);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
