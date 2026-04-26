import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Users, Package, TrendingUp } from 'lucide-react';
import api from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import { SaleStatusBadge } from '../components/ui/Badge';

type ReportType = 'period' | 'seller' | 'product';

export function Reports() {
  const [activeReport, setActiveReport] = useState<ReportType>('period');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const { data: periodData, isLoading: loadingPeriod } = useQuery({
    queryKey: ['report-period', startDate, endDate],
    queryFn: () =>
      api.get('/reports/sales-by-period', { params: { startDate, endDate } }).then((r) => r.data),
    enabled: activeReport === 'period',
  });

  const { data: sellerData, isLoading: loadingSeller } = useQuery({
    queryKey: ['report-seller', startDate, endDate],
    queryFn: () =>
      api.get('/reports/sales-by-seller', { params: { startDate, endDate } }).then((r) => r.data),
    enabled: activeReport === 'seller',
  });

  const { data: productData, isLoading: loadingProduct } = useQuery({
    queryKey: ['report-product', startDate, endDate],
    queryFn: () =>
      api.get('/reports/sales-by-product', { params: { startDate, endDate } }).then((r) => r.data),
    enabled: activeReport === 'product',
  });

  const tabs = [
    { key: 'period' as ReportType, label: 'Por Período', icon: BarChart3 },
    { key: 'seller' as ReportType, label: 'Por Vendedor', icon: Users },
    { key: 'product' as ReportType, label: 'Por Produto', icon: Package },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
        <p className="text-sm text-gray-500 mt-1">Análise detalhada das vendas</p>
      </div>

      {/* Filters */}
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

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveReport(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeReport === tab.key
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Period Report */}
      {activeReport === 'period' && (
        <div className="space-y-4">
          {periodData?.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Total de Vendas', value: periodData.summary.count },
                { label: 'Faturamento', value: formatCurrency(periodData.summary.total) },
                { label: 'Ticket Médio', value: formatCurrency(periodData.summary.ticketMedio) },
                { label: 'Total Descontos', value: formatCurrency(periodData.summary.totalDesconto) },
              ].map((stat) => (
                <div key={stat.label} className="card">
                  <p className="text-xs text-gray-500">{stat.label}</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{stat.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Vendas no Período</h3>
            {loadingPeriod ? (
              <div className="py-8 text-center text-gray-400">Carregando...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-3 text-left font-medium text-gray-600">Data</th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">Cliente</th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">Vendedor</th>
                      <th className="px-4 py-3 text-right font-medium text-gray-600">Total</th>
                      <th className="px-4 py-3 text-center font-medium text-gray-600">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodData?.sales?.map((sale: { id: string; createdAt: string; client?: { nome: string }; user?: { nome: string }; total: number; status: 'PENDENTE' | 'CONCLUIDA' | 'CANCELADA' }) => (
                      <tr key={sale.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-600">{formatDateTime(sale.createdAt)}</td>
                        <td className="px-4 py-3 text-gray-900">{sale.client?.nome || '-'}</td>
                        <td className="px-4 py-3 text-gray-900">{sale.user?.nome || '-'}</td>
                        <td className="px-4 py-3 text-right font-semibold">{formatCurrency(sale.total)}</td>
                        <td className="px-4 py-3 text-center"><SaleStatusBadge status={sale.status} /></td>
                      </tr>
                    ))}
                    {(!periodData?.sales || periodData.sales.length === 0) && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Nenhuma venda no período</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Seller Report */}
      {activeReport === 'seller' && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary-600" />
            Desempenho por Vendedor
          </h3>
          {loadingSeller ? (
            <div className="py-8 text-center text-gray-400">Carregando...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left font-medium text-gray-600">Vendedor</th>
                    <th className="px-4 py-3 text-center font-medium text-gray-600">Vendas</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-600">Faturamento</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-600">Ticket Médio</th>
                  </tr>
                </thead>
                <tbody>
                  {sellerData?.map((s: { id: string; nome: string; role: string; totalVendas: number; totalFaturado: number; ticketMedio: number }, i: number) => (
                    <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-xs">
                            {i + 1}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{s.nome}</p>
                            <p className="text-xs text-gray-400">{s.role}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-medium">{s.totalVendas}</td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(s.totalFaturado)}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(s.ticketMedio)}</td>
                    </tr>
                  ))}
                  {(!sellerData || sellerData.length === 0) && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Nenhum dado disponível</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Product Report */}
      {activeReport === 'product' && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-600" />
            Produtos Mais Vendidos
          </h3>
          {loadingProduct ? (
            <div className="py-8 text-center text-gray-400">Carregando...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left font-medium text-gray-600">Produto</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-600">Categoria</th>
                    <th className="px-4 py-3 text-center font-medium text-gray-600">Qtd Vendida</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-600">Faturamento</th>
                  </tr>
                </thead>
                <tbody>
                  {productData?.map((p: { productId: string; nome: string; sku?: string; categoria?: string; totalVendido: number; totalFaturado: number }, i: number) => (
                    <tr key={p.productId} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 text-xs font-bold flex-shrink-0">
                            {i + 1}
                          </span>
                          <div>
                            <p className="font-medium text-gray-900">{p.nome}</p>
                            <p className="text-xs text-gray-400">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{p.categoria || '-'}</td>
                      <td className="px-4 py-3 text-center font-medium">{p.totalVendido} un</td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(p.totalFaturado)}</td>
                    </tr>
                  ))}
                  {(!productData || productData.length === 0) && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Nenhum dado disponível</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
