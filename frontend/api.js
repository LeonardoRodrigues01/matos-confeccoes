// frontend/api.js
const BASE_URL = 'http://localhost:3000';

async function request(endpoint, options = {}) {
  const token = sessionStorage.getItem('admin_token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(token && { Authorization: token }),
    ...(!isFormData && { 'Content-Type': 'application/json' }),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Erro ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

// LOGIN ADMIN
export const loginAdmin = (senha) =>
  request('/login', { method: 'POST', body: JSON.stringify({ senha }) });

// PRODUTOS (aceita FormData com arquivo de foto)
export const listarProdutos = () => request('/produtos');
export const criarProduto = (formData) =>
  request('/produtos', { method: 'POST', body: formData });
export const atualizarProduto = (id, formData) =>
  request(`/produtos/${id}`, { method: 'PUT', body: formData });
export const deletarProduto = (id) =>
  request(`/produtos/${id}`, { method: 'DELETE' });

// PEDIDOS
export const listarPedidos = () => request('/pedidos');
export const criarPedido = (pedido) =>
  request('/pedidos', { method: 'POST', body: JSON.stringify(pedido) });
