import { useQuery } from '@tanstack/react-query';
import {
  DollarSign,
  ShoppingCart,
  Package,
  Users,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api from '../services/api';
import { DashboardSummary } from '../types';
import { StatCard } from '../components/ui/StatCard';
import { formatCurrency } from '../utils/format';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function Dashboard() {
  const { data: summary, isLoading } = useQuery<DashboardSummary>({
    queryKey: ['dashboard-summary'],
    queryFn: () => api.get('/dashboard/summary').then((r) => r.data),
    refetchInterval: 60000,
  });

  const { data: chartData } = useQuery({
    queryKey: ['sales-chart'],
    queryFn: () => api.get('/dashboard/sales-chart?days=30').then((r) => r.data),
  });

  const { data: categoryData } = useQuery({
    queryKey: ['category-sales'],
    queryFn: () => api.get('/dashboard/category-sales').then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-28 bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral do seu negócio</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Faturamento Hoje"
          value={formatCurrency(summary?.faturamentoHoje || 0)}
          icon={DollarSign}
          iconColor="text-green-600"
          iconBg="bg-green-100"
          subtitle={`${summary?.vendasHoje || 0} vendas hoje`}
        />
        <StatCard
          title="Faturamento do Mês"
          value={formatCurrency(summary?.faturamentoMes || 0)}
          icon={TrendingUp}
          iconColor="text-blue-600"
          iconBg="bg-blue-100"
          subtitle={`${summary?.vendasMes || 0} vendas no mês`}
        />
        <StatCard
          title="Ticket Médio"
          value={formatCurrency(summary?.ticketMedio || 0)}
          icon={ShoppingCart}
          iconColor="text-purple-600"
          iconBg="bg-purple-100"
        />
        <StatCard
          title="Produtos Cadastrados"
          value={summary?.totalProdutos || 0}
          icon={Package}
          iconColor="text-orange-600"
          iconBg="bg-orange-100"
          subtitle={`${summary?.usuariosAtivos || 0} usuários ativos`}
        />
      </div>

      {/* Low Stock Alert */}
      {(summary?.estoqueBaixo ?? 0) > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
          <div>
            <p className="font-medium text-amber-800">
              {summary?.estoqueBaixo} produto(s) com estoque baixo
            </p>
            <p className="text-sm text-amber-600">
              Verifique a página de Estoque para mais detalhes
            </p>
          </div>
          <a href="/estoque" className="ml-auto btn-secondary text-amber-700 border-amber-300 bg-amber-100 hover:bg-amber-200 text-sm">
            Ver Estoque
          </a>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-900 mb-4">Vendas nos últimos 30 dias</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartData || []}>
              <defs>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => {
                  const d = new Date(v);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
                tick={{ fontSize: 11, fill: '#9ca3af' }}
              />
              <YAxis
                tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11, fill: '#9ca3af' }}
              />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), 'Faturamento']}
                labelFormatter={(label) => {
                  const d = new Date(label);
                  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#colorTotal)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Category Pie */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Vendas por Categoria</h3>
          {categoryData && categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="total"
                  nameKey="categoryName"
                  cx="50%"
                  cy="45%"
                  outerRadius={80}
                  label={false}
                >
                  {categoryData.map((_: unknown, index: number) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend iconSize={10} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-gray-400 text-sm">
              Nenhuma venda no mês atual
            </div>
          )}
        </div>
      </div>

      {/* Top Products */}
      {summary?.topProdutos && summary.topProdutos.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Produtos Mais Vendidos</h3>
          <div className="space-y-3">
            {summary.topProdutos.map((produto, index) => (
              <div key={produto.productId} className="flex items-center gap-4">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-primary-700">{index + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{produto.nome}</p>
                  <p className="text-xs text-gray-400">{produto.totalVendido} unidades vendidas</p>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {formatCurrency(produto.totalFaturado)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Nova Venda', href: '/vendas/nova', color: 'bg-green-600', icon: ShoppingCart },
          { label: 'Novo Produto', href: '/produtos', color: 'bg-blue-600', icon: Package },
          { label: 'Novo Cliente', href: '/clientes', color: 'bg-purple-600', icon: Users },
          { label: 'Relatórios', href: '/relatorios', color: 'bg-orange-600', icon: TrendingUp },
        ].map((action) => (
          <a
            key={action.href}
            href={action.href}
            className={`${action.color} text-white rounded-xl p-4 flex flex-col items-center gap-2 hover:opacity-90 transition-opacity`}
          >
            <action.icon className="w-6 h-6" />
            <span className="text-sm font-medium">{action.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
