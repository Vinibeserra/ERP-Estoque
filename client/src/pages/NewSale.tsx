import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Search, Plus, Minus, Trash2, ShoppingCart, Loader2, User } from 'lucide-react';
import api from '../services/api';
import { Product, Client, CartItem, PaymentMethod } from '../types';
import { formatCurrency } from '../utils/format';
import { toast } from '../store/toastStore';
import axios from 'axios';

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'PIX', label: 'Pix' },
  { value: 'CARTAO', label: 'Cartão' },
  { value: 'DINHEIRO', label: 'Dinheiro' },
  { value: 'BOLETO', label: 'Boleto' },
];

export function NewSale() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [discount, setDiscount] = useState(0);
  const [observation, setObservation] = useState('');
  const [showClientSearch, setShowClientSearch] = useState(false);

  const { data: productsData } = useQuery({
    queryKey: ['products-sale', productSearch],
    queryFn: () =>
      api.get('/products', { params: { search: productSearch, limit: 8, ativo: true } })
        .then((r) => r.data),
    enabled: productSearch.length > 0,
  });

  const { data: clientsData } = useQuery({
    queryKey: ['clients-sale', clientSearch],
    queryFn: () =>
      api.get('/clients', { params: { search: clientSearch, limit: 5 } }).then((r) => r.data),
    enabled: clientSearch.length > 1,
  });

  const createSaleMutation = useMutation({
    mutationFn: (data: object) => api.post('/sales', data),
    onSuccess: (response) => {
      toast.success('Venda realizada com sucesso!');
      navigate(`/vendas/${response.data.id}`);
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro ao criar venda');
    },
  });

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantidade >= product.quantidade) {
          toast.warning(`Estoque máximo: ${product.quantidade} unidades`);
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        );
      }
      if (product.quantidade === 0) {
        toast.error('Produto sem estoque');
        return prev;
      }
      return [...prev, { product, quantidade: 1, preco: product.preco }];
    });
    setProductSearch('');
  };

  const updateQuantity = (productId: string, qty: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        if (qty > item.product.quantidade) {
          toast.warning(`Máximo disponível: ${item.product.quantidade}`);
          return item;
        }
        return { ...item, quantidade: Math.max(1, qty) };
      })
    );
  };

  const updatePrice = (productId: string, price: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, preco: price } : item
      )
    );
  };

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.preco * item.quantidade, 0),
    [cart]
  );

  const total = Math.max(0, subtotal - discount);

  const handleFinalizeSale = () => {
    if (cart.length === 0) {
      toast.error('Adicione ao menos um produto');
      return;
    }

    createSaleMutation.mutate({
      clientId: selectedClient?.id || null,
      metodoPagamento: paymentMethod,
      desconto: discount,
      observacao: observation,
      items: cart.map((item) => ({
        productId: item.product.id,
        quantidade: item.quantidade,
        preco: item.preco,
      })),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nova Venda</h1>
        <p className="text-sm text-gray-500 mt-1">Ponto de venda (PDV)</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products */}
        <div className="lg:col-span-2 space-y-4">
          {/* Product Search */}
          <div className="card">
            <label className="label">Buscar produto</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Digite nome, SKU ou código de barras..."
                className="input pl-9"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
              />
            </div>

            {productSearch.length > 0 && productsData?.data && (
              <div className="mt-2 border border-gray-200 rounded-lg overflow-hidden divide-y divide-gray-100">
                {productsData.data.length === 0 ? (
                  <p className="p-3 text-sm text-gray-400 text-center">Nenhum produto encontrado</p>
                ) : (
                  productsData.data.map((product: Product) => (
                    <button
                      key={product.id}
                      onClick={() => addToCart(product)}
                      disabled={product.quantidade === 0}
                      className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 text-left disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm">{product.nome}</p>
                        <p className="text-xs text-gray-400">{product.sku} • Estoque: {product.quantidade}</p>
                      </div>
                      <span className="text-sm font-semibold text-primary-700">{formatCurrency(product.preco)}</span>
                      <Plus className="w-4 h-4 text-green-600 flex-shrink-0" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Cart Items */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary-600" />
              Itens da Venda ({cart.length})
            </h3>

            {cart.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p>Nenhum produto adicionado</p>
                <p className="text-sm">Use a busca acima para adicionar produtos</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm truncate">{item.product.nome}</p>
                      <p className="text-xs text-gray-400">{item.product.sku}</p>
                    </div>

                    {/* Price edit */}
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-400">R$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.preco}
                        onChange={(e) => updatePrice(item.product.id, parseFloat(e.target.value) || 0)}
                        className="w-20 text-sm text-right border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-400"
                      />
                    </div>

                    {/* Quantity */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateQuantity(item.product.id, item.quantidade - 1)}
                        className="w-7 h-7 flex items-center justify-center bg-white border border-gray-200 rounded-lg hover:bg-gray-100"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantidade}</span>
                      <button
                        onClick={() => updateQuantity(item.product.id, item.quantidade + 1)}
                        className="w-7 h-7 flex items-center justify-center bg-white border border-gray-200 rounded-lg hover:bg-gray-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="w-20 text-right text-sm font-semibold text-gray-900">
                      {formatCurrency(item.preco * item.quantidade)}
                    </span>

                    <button onClick={() => removeItem(item.product.id)} className="p-1 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Summary Panel */}
        <div className="space-y-4">
          {/* Client */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <User className="w-4 h-4" />
              Cliente
            </h3>
            {selectedClient ? (
              <div className="flex items-center justify-between p-3 bg-primary-50 rounded-xl border border-primary-200">
                <div>
                  <p className="font-medium text-primary-900">{selectedClient.nome}</p>
                  {selectedClient.telefone && <p className="text-xs text-primary-600">{selectedClient.telefone}</p>}
                </div>
                <button onClick={() => setSelectedClient(null)} className="text-primary-400 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Buscar cliente..."
                    className="input pl-9"
                    value={clientSearch}
                    onChange={(e) => { setClientSearch(e.target.value); setShowClientSearch(true); }}
                    onFocus={() => setShowClientSearch(true)}
                  />
                </div>
                {showClientSearch && clientSearch.length > 1 && clientsData?.data && (
                  <div className="mt-1 border border-gray-200 rounded-lg overflow-hidden">
                    {clientsData.data.map((client: Client) => (
                      <button
                        key={client.id}
                        onClick={() => { setSelectedClient(client); setClientSearch(''); setShowClientSearch(false); }}
                        className="w-full flex items-center gap-3 p-2.5 hover:bg-gray-50 text-left border-b border-gray-100 last:border-0"
                      >
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{client.nome}</p>
                          <p className="text-xs text-gray-400">{client.cpfCnpj || client.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-400 mt-2">Opcional — venda sem cliente identificado</p>
              </div>
            )}
          </div>

          {/* Payment & Summary */}
          <div className="card space-y-4">
            <h3 className="font-semibold text-gray-900">Resumo da Venda</h3>

            <div>
              <label className="label">Forma de pagamento</label>
              <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Desconto (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={subtotal}
                className="input"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <label className="label">Observação</label>
              <textarea
                className="input resize-none"
                rows={2}
                placeholder="Observações opcionais..."
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
              />
            </div>

            <div className="border-t border-gray-200 pt-4 space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-red-600">
                  <span>Desconto</span>
                  <span>-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-gray-900 pt-1">
                <span>Total</span>
                <span className="text-green-600">{formatCurrency(total)}</span>
              </div>
            </div>

            <button
              onClick={handleFinalizeSale}
              disabled={cart.length === 0 || createSaleMutation.isPending}
              className="btn-primary w-full justify-center py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createSaleMutation.isPending ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Finalizando...</>
              ) : (
                <><ShoppingCart className="w-5 h-5" /> Finalizar Venda</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
