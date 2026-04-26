export type Role = 'ADMIN' | 'GERENTE' | 'VENDEDOR';
export type PaymentMethod = 'PIX' | 'CARTAO' | 'DINHEIRO' | 'BOLETO';
export type SaleStatus = 'PENDENTE' | 'CONCLUIDA' | 'CANCELADA';

export interface User {
  id: string;
  nome: string;
  email: string;
  role: Role;
  ativo: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  nome: string;
  createdAt: string;
  _count?: { products: number };
}

export interface Product {
  id: string;
  nome: string;
  descricao?: string;
  preco: number;
  custo: number;
  quantidade: number;
  estoqueMinimo: number;
  sku: string;
  codigoBarras?: string;
  imagem?: string;
  ativo: boolean;
  categoryId: string;
  category: Category;
  createdAt: string;
  updatedAt: string;
  estoquebaixo?: boolean;
}

export interface Client {
  id: string;
  nome: string;
  telefone?: string;
  email?: string;
  cpfCnpj?: string;
  endereco?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  produto?: Product;
  product?: { id: string; nome: string; sku: string; imagem?: string };
  quantidade: number;
  preco: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  clientId?: string;
  client?: { id: string; nome: string } | null;
  userId: string;
  user?: { id: string; nome: string; email: string };
  total: number;
  desconto: number;
  metodoPagamento: PaymentMethod;
  status: SaleStatus;
  observacao?: string;
  items: SaleItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  quantidade: number;
  preco: number;
}

export interface DashboardSummary {
  faturamentoHoje: number;
  vendasHoje: number;
  faturamentoMes: number;
  vendasMes: number;
  ticketMedio: number;
  totalProdutos: number;
  usuariosAtivos: number;
  estoqueBaixo: number;
  topProdutos: {
    productId: string;
    nome: string;
    imagem?: string;
    totalVendido: number;
    totalFaturado: number;
  }[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
}
