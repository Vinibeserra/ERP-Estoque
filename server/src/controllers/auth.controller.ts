import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { comparePassword } from '../utils/hash';
import { signToken } from '../utils/jwt';
import { AuthRequest } from '../middlewares/auth.middleware';

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  senha: z.string().min(1, 'Senha obrigatória'),
});

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, senha } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.ativo) {
      res.status(401).json({ message: 'Credenciais inválidas ou usuário inativo' });
      return;
    }

    const passwordMatch = await comparePassword(senha, user.senha);
    if (!passwordMatch) {
      res.status(401).json({ message: 'Credenciais inválidas' });
      return;
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      role: user.role,
      nome: user.nome,
    });

    res.json({
      token,
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        role: user.role,
        ativo: user.ativo,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: error.errors[0].message });
      return;
    }
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, nome: true, email: true, role: true, ativo: true, createdAt: true },
    });

    if (!user) {
      res.status(404).json({ message: 'Usuário não encontrado' });
      return;
    }

    res.json(user);
  } catch {
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
};
