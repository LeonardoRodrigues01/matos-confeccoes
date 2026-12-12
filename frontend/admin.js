const API_ADMIN = 'http://localhost:3000';
const IMG_PADRAO_ADMIN = 'https://placehold.co';

const telaLoginAdmin = document.getElementById('tela-login-admin');
const painelPrincipal = document.getElementById('painel-principal');
const erroLoginAdmin = document.getElementById('erro-login-admin');
const formProduto = document.getElementById('form-produto');
const tabelaProdutosEl = document.getElementById('tabela-produtos-admin');
const tabelaPedidosEl = document.getElementById('tabela-pedidos-admin');

let intervaloMonitoramento = null;
let audioCtxGlobal = null;

const getTokenAdmin = () => sessionStorage.getItem('tokenAdminMatos') || '';

function getHeadersAuth(json = true) {
  const h = { 'Authorization': 'Bearer ' + getTokenAdmin() };
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

const formatarMoeda = (valor) => Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// 1. ÁUDIO E BANNER DE ALERTA
function desbloquearAudio() {
  try {
    if (!audioCtxGlobal) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtxGlobal = new AudioCtx();
    }
    if (audioCtxGlobal.state === 'suspended') audioCtxGlobal.resume();
  } catch (e) {}
}
document.addEventListener('click', desbloquearAudio);

function tocarCampainhaVenda() {
  try {
    desbloquearAudio();
    if (!audioCtxGlobal) return;
    [659.25, 880.00].forEach((freq, idx) => {
      const osc = audioCtxGlobal.createOscillator();
      const gain = audioCtxGlobal.createGain();
      const inicio = audioCtxGlobal.currentTime + (idx * 0.18);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, inicio);
      gain.gain.setValueAtTime(0.3, inicio);
      gain.gain.exponentialRampToValueAtTime(0.001, inicio + 0.45);
      osc.connect(gain);
      gain.connect(audioCtxGlobal.destination);
      osc.start(inicio);
      osc.stop(inicio + 0.45);
    });
  } catch (e) {}
}

function mostrarBannerAlerta(mensagem) {
  let banner = document.getElementById('banner-novo-pedido');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'banner-novo-pedido';
    banner.style.cssText = 'position:fixed; top:20px; right:20px; background:#27ae60; color:#fff; padding:16px 22px; border-radius:10px; box-shadow:0 8px 24px rgba(0,0,0,0.25); z-index:9999; font-weight:600; font-size:14px;';
    document.body.appendChild(banner);
  }
  banner.innerHTML = mensagem;
  banner.style.display = 'block';
  setTimeout(() => { banner.style.display = 'none'; }, 7000);
}

// 2. LOGIN / LOGOUT ADMIN
function verificarSessaoAdmin() {
  if (getTokenAdmin()) {
    telaLoginAdmin.style.display = 'none';
    painelPrincipal.style.display = 'block';
    carregarProdutosAdmin();
    carregarPedidosAdmin(false);
    if (intervaloMonitoramento) clearInterval(intervaloMonitoramento);
    intervaloMonitoramento = setInterval(() => carregarPedidosAdmin(true), 3000);
    window.addEventListener('focus', () => carregarPedidosAdmin(true));
  } else {
    telaLoginAdmin.style.display = 'block';
    painelPrincipal.style.display = 'none';
    if (intervaloMonitoramento) clearInterval(intervaloMonitoramento);
  }
}

document.getElementById('btn-login-admin').addEventListener('click', async () => {
  const senha = document.getElementById('senha-admin').value;
  erroLoginAdmin.textContent = '';
  desbloquearAudio();
  try {
    const res = await fetch(`${API_ADMIN}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senha })
    });
    const data = await res.json();
    if (res.ok && data.token) {
      sessionStorage.setItem('tokenAdminMatos', data.token);
      document.getElementById('senha-admin').value = '';
      verificarSessaoAdmin();
    } else {
      erroLoginAdmin.textContent = data.message || 'Senha incorreta.';
    }
  } catch (e) {
    erroLoginAdmin.textContent = 'Servidor offline. Verifique "node server.js".';
  }
});

document.getElementById('btn-sair-admin').addEventListener('click', () => {
  sessionStorage.removeItem('tokenAdminMatos');
  verificarSessaoAdmin();
});

// 3. CRUD DE PRODUTOS + INDICADOR DE ESTOQUE BAIXO
async function carregarProdutosAdmin() {
  try {
    const res = await fetch(`${API_ADMIN}/produtos`);
    const produtos = await res.json();

    const qtdEstoqueBaixo = produtos.filter(p => Number(p.estoque) <= 3).length;
    const kpiEstoque = document.getElementById('kpi-estoque-baixo');
    if (kpiEstoque) kpiEstoque.textContent = `${qtdEstoqueBaixo} ${qtdEstoqueBaixo === 1 ? 'item' : 'itens'}`;

    tabelaProdutosEl.innerHTML = produtos.map(p => {
      const img = (p.imagem_url && p.imagem_url.trim() !== '') ? p.imagem_url : IMG_PADRAO_ADMIN;
      return `
        <tr>
          <td><img src="${img}" class="thumb-admin" onerror="this.src='${IMG_PADRAO_ADMIN}'"></td>
          <td>${p.nome}</td>
          <td>${p.categoria}</td>
          <td>R$ ${Number(p.preco).toFixed(2)}</td>
          <td style="color:${p.estoque <= 3 ? '#e74c3c' : '#27ae60'}; font-weight:bold;">${p.estoque} un.</td>
          <td>
            <button class="btn-acao btn-editar" onclick="prepararEdicao(${p.id})">Editar</button>
            <button class="btn-acao btn-excluir" onclick="excluirProduto(${p.id})">Excluir</button>
          </td>
        </tr>`;
    }).join('');
  } catch (e) { console.error(e); }
}

formProduto.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('produto-id').value;
  const fd = new FormData();
  fd.append('nome', document.getElementById('prod-nome').value);
  fd.append('categoria', document.getElementById('prod-categoria').value);
  fd.append('preco', document.getElementById('prod-preco').value);
  fd.append('estoque', document.getElementById('prod-estoque').value);
  fd.append('imagem_url', document.getElementById('produto-imagem-atual').value);
  const foto = document.getElementById('prod-foto').files[0];
  if (foto) fd.append('foto', foto);

  try {
    const res = await fetch(id ? `${API_ADMIN}/produtos/${id}` : `${API_ADMIN}/produtos`, {
      method: id ? 'PUT' : 'POST',
      headers: getHeadersAuth(false),
      body: fd
    });
    if (res.status === 401) {
      sessionStorage.removeItem('tokenAdminMatos');
      return verificarSessaoAdmin();
    }
    if (!res.ok) return alert('Erro ao salvar produto.');
    resetarFormularioProduto();
    carregarProdutosAdmin();
  } catch (e) { alert('Erro de conexão.'); }
});

window.prepararEdicao = async function (id) {
  const res = await fetch(`${API_ADMIN}/produtos/${id}`);
  const p = await res.json();
  document.getElementById('produto-id').value = p.id;
  document.getElementById('prod-nome').value = p.nome;
  document.getElementById('prod-categoria').value = p.categoria;
  document.getElementById('prod-preco').value = p.preco;
  document.getElementById('prod-estoque').value = p.estoque;
  document.getElementById('produto-imagem-atual').value = p.imagem_url || '';
  document.getElementById('titulo-form-produto').textContent = `Editando Produto #${p.id}`;
  document.getElementById('btn-submit-produto').textContent = 'Atualizar Produto';
  document.getElementById('btn-cancelar-edicao').style.display = 'inline-block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

function resetarFormularioProduto() {
  formProduto.reset();
  document.getElementById('produto-id').value = '';
  document.getElementById('produto-imagem-atual').value = '';
  document.getElementById('titulo-form-produto').textContent = 'Cadastrar Novo Produto';
  document.getElementById('btn-submit-produto').textContent = 'Salvar Produto';
  document.getElementById('btn-cancelar-edicao').style.display = 'none';
}
document.getElementById('btn-cancelar-edicao').addEventListener('click', resetarFormularioProduto);

window.excluirProduto = async function (id) {
  if (!confirm('Deseja excluir este produto?')) return;
  const res = await fetch(`${API_ADMIN}/produtos/${id}`, { method: 'DELETE', headers: getHeadersAuth(false) });
  if (res.ok) carregarProdutosAdmin();
};

// 4. PEDIDOS + CARDS DE FATURAMENTO + STATUS EM TEMPO REAL
function atualizarCardsFaturamento(pedidos) {
  const validos = pedidos.filter(p => (p.status || 'Compra Aprovada') !== 'Cancelado');
  const faturamento = validos.reduce((soma, p) => soma + Number(p.valor_total || 0), 0);
  const ticketMedio = validos.length > 0 ? (faturamento / validos.length) : 0;

  const elFat = document.getElementById('kpi-faturamento');
  const elPed = document.getElementById('kpi-pedidos');
  const elTic = document.getElementById('kpi-ticket');

  if (elFat) elFat.textContent = formatarMoeda(faturamento);
  if (elPed) elPed.textContent = validos.length;
  if (elTic) elTic.textContent = formatarMoeda(ticketMedio);
}

async function carregarPedidosAdmin(verificarNovo = false) {
  try {
    const res = await fetch(`${API_ADMIN}/pedidos`, { headers: getHeadersAuth(false) });
    if (res.status === 401) {
      sessionStorage.removeItem('tokenAdminMatos');
      return verificarSessaoAdmin();
    }
    const pedidos = await res.json();
    atualizarCardsFaturamento(pedidos);

    if (pedidos.length > 0) {
      const maiorId = pedidos[0].id;
      const ultimoVisto = Number(localStorage.getItem('ultimoIdPedidoAdmin') || 0);
      if (verificarNovo && maiorId > ultimoVisto) {
        tocarCampainhaVenda();
        mostrarBannerAlerta(`🔔 Novo Pedido #${pedidos[0].id} de ${pedidos[0].cliente_nome} — ${formatarMoeda(pedidos[0].valor_total)}`);
        carregarProdutosAdmin();
      }
      localStorage.setItem('ultimoIdPedidoAdmin', String(maiorId));
    }

        const statusList = ['Compra Aprovada', 'Separando Pedido', 'No Carro de Envio', 'Entregue', 'Cancelado'];
    tabelaPedidosEl.innerHTML = pedidos.map(ped => {
      const stAtual = ped.status || 'Compra Aprovada';
      const opts = statusList.map(s => `<option value="${s}" ${s === stAtual ? 'selected' : ''}>${s}</option>`).join('');
      const dataFmt = new Date(ped.data_pedido).toLocaleString('pt-BR');

      return `
        <tr>
          <td><strong>#${ped.id}</strong></td>
          <td>${ped.cliente_nome}</td>
          <td>${ped.itens_resumo}</td>
          <td><strong>R$ ${Number(ped.valor_total).toFixed(2)}</strong></td>
          <td>
            <select onchange="alterarStatusPedido(${ped.id}, this.value)" style="padding:6px; border-radius:5px; border:1px solid #ccc; font-weight:600;">
              ${opts}
            </select>
          </td>
          <td>${dataFmt}</td>
        </tr>`;
    }).join('');
  } catch (e) {
    console.error(e);
  }
}

window.alterarStatusPedido = async function (id, novoStatus) {
  const res = await fetch(`${API_ADMIN}/pedidos/${id}/status`, {
    method: 'PUT',
    headers: getHeadersAuth(true),
    body: JSON.stringify({ status: novoStatus })
  });
  if (res.ok) {
    mostrarBannerAlerta(`✓ Pedido #${id} atualizado para "${novoStatus}"`);
    carregarPedidosAdmin(false);
  }
};

verificarSessaoAdmin();

