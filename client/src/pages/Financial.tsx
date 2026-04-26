import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DollarSign, TrendingUp, ShoppingCart, Percent, CreditCard } from 'lucide-react';
import api from '../services/api';
import { StatCard } from '../components/ui/StatCard';
import { formatCurrency } from '../utils/format';
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';

const PAYMENT_LABELS: Record<string, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
  BOLETO: 'Boleto',
};

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

export function Financial() {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const { data, isLoading } = useQuery({
    queryKey: ['financial', startDate, endDate],
    queryFn: () =>
      api.get('/reports/financial', { params: { startDate, endDate } }).then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Financeiro</h1>
        <p className="text-sm text-gray-500 mt-1">Análise financeira e rentabilidade</p>
      </div>

      {/* Date Filter */}
      <div className="card flex flex-col sm:flex-row items-end gap-3">
        <div>
          <label className="label">Data inicial</label>
          <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="label">Data final</label>
          <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-28 animate-pulse bg-gray-100" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Faturamento"
              value={formatCurrency(data?.faturamento || 0)}
              icon={DollarSign}
              iconColor="text-green-600"
              iconBg="bg-green-100"
              subtitle={`${data?.totalVendas || 0} vendas no período`}
            />
            <StatCard
              title="Custo Estimado"
              value={formatCurrency(data?.custoEstimado || 0)}
              icon={ShoppingCart}
              iconColor="text-red-600"
              iconBg="bg-red-100"
            />
            <StatCard
              title="Lucro Estimado"
              value={formatCurrency(data?.lucroEstimado || 0)}
              icon={TrendingUp}
              iconColor="text-blue-600"
              iconBg="bg-blue-100"
              subtitle={`Margem: ${(data?.margemLucro || 0).toFixed(1)}%`}
            />
            <StatCard
              title="Ticket Médio"
              value={formatCurrency(data?.ticketMedio || 0)}
              icon={Percent}
              iconColor="text-purple-600"
              iconBg="bg-purple-100"
              subtitle={`Descontos: ${formatCurrency(data?.totalDescontos || 0)}`}
            />
          </div>

          {/* Payment Methods */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary-600" />
                Formas de Pagamento
              </h3>
              {data?.porFormaPagamento && data.porFormaPagamento.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={data.porFormaPagamento.map((p: { metodoPagamento: string; total: number; count: number }) => ({
                        name: PAYMENT_LABELS[p.metodoPagamento] || p.metodoPagamento,
                        value: p.total,
                      }))}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      outerRadius={80}
                    >
                      {data.porFormaPagamento.map((_: unknown, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend iconSize={10} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[240px] flex items-center justify-center text-gray-400 text-sm">
                  Nenhuma venda no período
                </div>
              )}
            </div>

            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4">Detalhamento por Pagamento</h3>
              <div className="space-y-3">
                {data?.porFormaPagamento?.map((p: { metodoPagamento: string; total: number; count: number }, i: number) => (
                  <div key={p.metodoPagamento} className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <div className="flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-gray-900">{PAYMENT_LABELS[p.metodoPagamento]}</span>
                        <span className="text-gray-600">{formatCurrency(p.total)}</span>
                      </div>
                      <p className="text-xs text-gray-400">{p.count} transações</p>
                      <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: COLORS[i % COLORS.length],
                            width: `${data.faturamento > 0 ? (p.total / data.faturamento) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {(!data?.porFormaPagamento || data.porFormaPagamento.length === 0) && (
                  <p className="text-gray-400 text-sm text-center py-4">Nenhuma venda no período</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
