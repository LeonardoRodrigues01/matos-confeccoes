// src/services/api.js
const BASE_URL = 'http://localhost:3000';

async function request(endpoint, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, config);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Erro ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

// ==========================================
// AÇÕES DE PRODUTOS
// ==========================================
export const listarProdutos = () => request('/produtos');
export const buscarProduto = (id) => request(`/produtos/${id}`);
export const criarProduto = (produto) =>
  request('/produtos', { method: 'POST', body: JSON.stringify(produto) });
export const atualizarProduto = (id, produto) =>
  request(`/produtos/${id}`, { method: 'PUT', body: JSON.stringify(produto) });
export const deletarProduto = (id) =>
  request(`/produtos/${id}`, { method: 'DELETE' });

// ==========================================
// AÇÕES DE PEDIDOS
// ==========================================
export const listarPedidos = () => request('/pedidos');
export const criarPedido = (pedido) =>
  request('/pedidos', { method: 'POST', body: JSON.stringify(pedido) });
