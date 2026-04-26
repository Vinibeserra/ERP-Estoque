import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, TrendingUp, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { toast } from '../store/toastStore';
import axios from 'axios';

interface LoginForm {
  email: string;
  senha: string;
}

export function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      await login(data.email, data.senha);
      toast.success('Login realizado com sucesso!');
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error(error.response?.data?.message || 'Credenciais inválidas');
      } else {
        toast.error('Erro ao fazer login');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-2xl mb-4 shadow-lg">
          <TrendingUp className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-white">StockPro ERP</h1>
        <p className="text-primary-300 mt-1">Gestão Inteligente de Estoque</p>
      </div>

      {/* Card */}
      <div className="bg-white rounded-2xl shadow-2xl p-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Bem-vindo de volta</h2>
        <p className="text-sm text-gray-500 mb-6">Entre com suas credenciais para continuar</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">E-mail</label>
            <input
              type="email"
              placeholder="seu@email.com"
              className={`input ${errors.email ? 'border-red-400 focus:ring-red-400' : ''}`}
              {...register('email', {
                required: 'E-mail obrigatório',
                pattern: { value: /^\S+@\S+$/i, message: 'E-mail inválido' },
              })}
            />
            {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
          </div>

          <div>
            <label className="label">Senha</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className={`input pr-10 ${errors.senha ? 'border-red-400 focus:ring-red-400' : ''}`}
                {...register('senha', { required: 'Senha obrigatória' })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.senha && <p className="mt-1 text-xs text-red-500">{errors.senha.message}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary justify-center py-2.5 text-base mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Entrando...
              </>
            ) : (
              'Entrar'
            )}
          </button>
        </form>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-xs font-semibold text-gray-500 mb-2">Credenciais de teste:</p>
          <div className="space-y-1 text-xs text-gray-600">
            <p><span className="font-medium text-gray-700">Admin:</span> admin@stockpro.com / Admin@123</p>
            <p><span className="font-medium text-gray-700">Gerente:</span> gerente@stockpro.com / Gerente@123</p>
            <p><span className="font-medium text-gray-700">Vendedor:</span> vendedor@stockpro.com / Vendedor@123</p>
          </div>
        </div>
      </div>

      <p className="text-center text-primary-400 text-sm mt-6">
        © 2024 StockPro ERP. Todos os direitos reservados.
      </p>
    </div>
  );
}
