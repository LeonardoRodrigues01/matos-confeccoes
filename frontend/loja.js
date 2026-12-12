const API_LOJA = 'http://localhost:3000';
const WHATSAPP_LOJA = '5575999528273';

function obterChaveCesta() {
  const cliente = JSON.parse(localStorage.getItem('clienteMatos'));
  return cliente && cliente.email ? `cestaMatos_${cliente.email}` : 'cestaMatos_visitante';
}

let todosProdutos = [];
let cesta = JSON.parse(localStorage.getItem(obterChaveCesta())) || [];

const listaProdutosEl = document.getElementById('lista-produtos');
const listaCestaEl = document.getElementById('lista-cesta');
const qtdCestaEl = document.getElementById('qtd-cesta');
const valorTotalEl = document.getElementById('valor-total');
const avisoCestaEl = document.getElementById('aviso-cesta');

const IMG_PADRAO = 'https://placehold.co';

// Ao sair: zera apenas a tela (mantém salvo na conta do cliente)
window.limparCestaAoSair = function () {
  cesta = [];
  atualizarCesta(false);
};

// Ao entrar: restaura a cesta daquele cliente e mescla itens adicionados como visitante
window.carregarCestaAoEntrar = function () {
  const cestaCliente = JSON.parse(localStorage.getItem(obterChaveCesta())) || [];
  const cestaVisitante = JSON.parse(localStorage.getItem('cestaMatos_visitante')) || [];

  if (cestaVisitante.length > 0) {
    cesta = [...cestaCliente, ...cestaVisitante];
    localStorage.removeItem('cestaMatos_visitante');
    atualizarCesta(true);
  } else {
    cesta = cestaCliente;
    atualizarCesta(false);
  }
};

function gerarLinkWhatsApp(mensagem) {
  const textoCodificado = encodeURIComponent(mensagem);
  return ['https://', 'wa.me/', WHATSAPP_LOJA, '?text=', textoCodificado].join('');
}

function exibirNotificacao(texto, corFundo = '#3d2e24', tempo = 2000) {
  if (!avisoCestaEl) return;
  avisoCestaEl.textContent = texto;
  avisoCestaEl.style.backgroundColor = corFundo;
  avisoCestaEl.style.display = 'block';
  setTimeout(() => {
    avisoCestaEl.style.display = 'none';
  }, tempo);
}

const modalResumo = document.getElementById('modal-resumo-pedido');
if (modalResumo) {
  document.getElementById('fechar-resumo-pedido').addEventListener('click', () => {
    modalResumo.style.display = 'none';
  });
  document.getElementById('btn-ok-resumo').addEventListener('click', () => {
    modalResumo.style.display = 'none';
  });
}

function abrirResumoPedido(pedidoId, clienteNome, itensComprados, total) {
  if (!modalResumo) return;
  document.getElementById('resumo-id').textContent = `#${pedidoId}`;
  document.getElementById('resumo-cliente').textContent = clienteNome;
  document.getElementById('resumo-valor-total').textContent = total.toFixed(2);
  document.getElementById('resumo-lista-itens').innerHTML = itensComprados
    .map(
      (i) =>
        `<li style="display:flex; justify-content:space-between;"><span>• ${i.nome}</span><strong>R$ ${Number(
          i.preco
        ).toFixed(2)}</strong></li>`
    )
    .join('');
  modalResumo.style.display = 'flex';
}

async function carregarProdutos() {
  try {
    const resposta = await fetch(API_LOJA + '/produtos');
    if (!resposta.ok) throw new Error('Falha ao buscar produtos no servidor');
    todosProdutos = await resposta.json();
    renderizarProdutos(todosProdutos);
  } catch (erro) {
    console.error('Erro detalhado:', erro);
    listaProdutosEl.innerHTML = `<p style="color: #c0392b; font-weight: bold;">Não foi possível carregar os produtos.<br>Verifique se o terminal está rodando "node server.js".</p>`;
  }
}

function renderizarProdutos(produtos) {
  if (!produtos || produtos.length === 0) {
    listaProdutosEl.innerHTML = '<p>Nenhum produto cadastrado no momento.</p>';
    return;
  }

  listaProdutosEl.innerHTML = produtos
    .map((prod) => {
      const imagemBruta = prod.imagem_url || prod.imagem;
      const imagem = imagemBruta && imagemBruta.trim() !== '' ? imagemBruta : IMG_PADRAO;
      const semEstoque = prod.estoque <= 0;

      return `
      <div class="card">
        <div>
          <img src="${imagem}" alt="${prod.nome}" onerror="this.src='${IMG_PADRAO}'">
          <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #8c6d53; font-weight: 600;">${prod.categoria}</span>
          <h3 style="margin-top: 4px;">${prod.nome}</h3>
        </div>
        <div style="margin-top: 12px;">
          <p><strong>R$ ${Number(prod.preco).toFixed(2)}</strong></p>
          <p style="font-size: 12px; color: ${semEstoque ? '#c0392b' : '#2e6f40'}; margin-top: 2px;">${
        semEstoque ? 'Esgotado' : 'Disponível: ' + prod.estoque + ' un.'
      }</p>
          <div style="display: flex; gap: 8px; margin-top: 14px;">
            <button type="button" class="btn-comprar-agora" data-id="${prod.id}" ${
        semEstoque
          ? 'disabled style="flex:1; background:#e0dad1; color:#8c8279; border:none; padding:10px; border-radius:8px; cursor:not-allowed;"'
          : 'style="flex:1; background:#2e6f40; color:#fff; border:none; padding:10px; border-radius:8px; font-weight:600; cursor:pointer;"'
      }>
              ${semEstoque ? 'Esgotado' : 'Comprar'}
            </button>
            <button type="button" class="btn-adicionar" data-id="${prod.id}" title="Adicionar à cesta" ${
        semEstoque
          ? 'disabled style="background:#e0dad1; color:#8c8279; border:none; padding:10px 14px; border-radius:8px; cursor:not-allowed;"'
          : 'style="background:#faf8f5; color:#3d2e24; border:1px solid #d5c9bc; padding:10px 14px; border-radius:8px; font-weight:600; cursor:pointer;"'
      }>
              + 🧺
            </button>
          </div>
        </div>
      </div>
    `;
    })
    .join('');

  document.querySelectorAll('.btn-adicionar').forEach((btn) => {
    btn.addEventListener('click', () => adicionarNaCesta(Number(btn.getAttribute('data-id')), false));
  });
  document.querySelectorAll('.btn-comprar-agora').forEach((btn) => {
    btn.addEventListener('click', () => adicionarNaCesta(Number(btn.getAttribute('data-id')), true));
  });
}

document.querySelectorAll('.btn-filtro').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('.btn-filtro').forEach((b) => b.classList.remove('ativo'));
    botao.classList.add('ativo');
    const categoria = botao.getAttribute('data-categoria');
    renderizarProdutos(
      categoria === 'Todos'
        ? todosProdutos
        : todosProdutos.filter((p) => p.categoria.toLowerCase() === categoria.toLowerCase())
    );
  });
});

function adicionarNaCesta(id, abrirGaveta = false) {
  const produto = todosProdutos.find((p) => p.id === id);
  if (!produto) return;
  if (cesta.filter((item) => item.id === id).length >= produto.estoque) {
    alert('Estoque máximo atingido para "' + produto.nome + '".');
    return;
  }

  cesta.push(produto);
  atualizarCesta(true);
  exibirNotificacao('✓ Peça adicionada à sua cesta', '#3d2e24', 2000);

  if (abrirGaveta) {
    const clienteLogado = JSON.parse(localStorage.getItem('clienteMatos'));
    if (!clienteLogado && window.abrirModalLogin) {
      window.abrirModalLogin('Entre ou crie uma conta para concluir sua compra.');
      return;
    }
    const drawerCesta = document.getElementById('drawer-cesta');
    if (drawerCesta) drawerCesta.classList.add('aberta');
  }
}

function removerDaCesta(index) {
  cesta.splice(index, 1);
  atualizarCesta(true);
}

function atualizarCesta(salvar = true) {
  if (salvar) {
    localStorage.setItem(obterChaveCesta(), JSON.stringify(cesta));
  }
  qtdCestaEl.textContent = cesta.length;

  if (cesta.length === 0) {
    listaCestaEl.innerHTML =
      '<li style="color: #7a7067; text-align: center; padding: 20px 0;">Sua cesta está vazia.</li>';
    valorTotalEl.textContent = '0.00';
    return;
  }

  let total = 0;
  listaCestaEl.innerHTML = cesta
    .map((item, index) => {
      total += Number(item.preco);
      return `
      <li style="display:flex; justify-content:space-between; align-items:center; gap: 8px;">
        <div>
          <div style="font-weight: 600; color: #2c2520;">${item.nome}</div>
          <div style="font-size: 13px; color: #8c6d53;">R$ ${Number(item.preco).toFixed(2)}</div>
        </div>
        <button type="button" class="btn-remover" data-index="${index}" title="Remover item" style="background:none; color:#c0392b; border:1px solid #eae3da; border-radius:6px; padding:4px 8px; cursor:pointer; font-weight:bold;">&times;</button>
      </li>
    `;
    })
    .join('');

  valorTotalEl.textContent = total.toFixed(2);
  document.querySelectorAll('.btn-remover').forEach((btn) => {
    btn.addEventListener('click', () => removerDaCesta(Number(btn.getAttribute('data-index'))));
  });
}

document.getElementById('btn-finalizar').addEventListener('click', async () => {
  if (cesta.length === 0) return alert('Sua cesta está vazia!');

  const clienteLogado = JSON.parse(localStorage.getItem('clienteMatos'));
  if (!clienteLogado || !clienteLogado.token) {
    if (window.abrirModalLogin) window.abrirModalLogin('Faça login novamente para validar sua sessão.');
    else alert('Faça login para finalizar o pedido.');
    return;
  }

  const clienteNome = clienteLogado.nome;
  const valorTotal = cesta.reduce((acc, item) => acc + Number(item.preco), 0);
  const itensResumo = cesta.map((i) => `${i.nome} (R$ ${Number(i.preco).toFixed(2)})`).join(', ');
  const itensComprados = [...cesta];

  try {
    const resposta = await fetch(API_LOJA + '/pedidos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: clienteLogado.token,
      },
      body: JSON.stringify({
        cliente_nome: clienteNome,
        valor_total: valorTotal,
        itens_resumo: itensResumo,
        itens: itensComprados,
      }),
    });

    const dados = await resposta.json();
    if (!resposta.ok) {
      alert(dados.message || 'Erro ao finalizar pedido.');
      return;
    }

       cesta = [];
    localStorage.removeItem(obterChaveCesta());
    atualizarCesta(false);

    const drawerCesta = document.getElementById('drawer-cesta');
    if (drawerCesta) drawerCesta.classList.remove('aberta');

    abrirResumoPedido(dados.id, clienteNome, itensComprados, valorTotal);
    carregarProdutos();
  } catch (erro) {
    console.error('Erro ao enviar pedido:', erro);
    alert('Não foi possível conectar ao servidor para concluir o pedido.');
  }
});

// ==========================================
// CONTROLE DO WHATSAPP FLUTUANTE
// ==========================================
const btnWhatsFlutuante = document.getElementById('link-whatsapp-flutuante');
if (btnWhatsFlutuante) {
  btnWhatsFlutuante.addEventListener('click', () => {
    const link = gerarLinkWhatsApp('Olá! Vim pelo site da Matos Confecções.');
    window.open(link, '_blank', 'noopener,noreferrer');
  });
}

// ==========================================
// RASTREIO DO CLIENTE (MEUS PEDIDOS)
// ==========================================
const btnMeusPedidos = document.getElementById('btn-meus-pedidos');
const modalMeusPedidos = document.getElementById('modal-meus-pedidos');
const fecharMeusPedidos = document.getElementById('fechar-meus-pedidos');
const listaMeusPedidosEl = document.getElementById('lista-meus-pedidos');

if (fecharMeusPedidos && modalMeusPedidos) {
  fecharMeusPedidos.addEventListener('click', () => {
    modalMeusPedidos.style.display = 'none';
  });
}

if (btnMeusPedidos && modalMeusPedidos) {
  btnMeusPedidos.addEventListener('click', async () => {
    const clienteLogado = JSON.parse(localStorage.getItem('clienteMatos'));
    if (!clienteLogado || !clienteLogado.token) {
      if (window.abrirModalLogin) {
        window.abrirModalLogin('Entre na sua conta para acompanhar seus pedidos.');
      } else {
        alert('Faça login para ver seus pedidos.');
      }
      return;
    }

    modalMeusPedidos.style.display = 'flex';
    listaMeusPedidosEl.innerHTML = '<p style="text-align:center; color:#7a7067;">Buscando seus pedidos...</p>';

    try {
      const resposta = await fetch(API_LOJA + '/meus-pedidos', {
        headers: { Authorization: clienteLogado.token }
      });

      const pedidos = await resposta.json();
      if (!resposta.ok) {
        listaMeusPedidosEl.innerHTML = `<p style="color:#c0392b;">${pedidos.message || 'Erro ao carregar pedidos.'}</p>`;
        return;
      }

      if (!pedidos || pedidos.length === 0) {
        listaMeusPedidosEl.innerHTML = '<p style="text-align:center; color:#7a7067; padding: 20px 0;">Você ainda não realizou nenhum pedido.</p>';
        return;
      }

      listaMeusPedidosEl.innerHTML = pedidos.map(p => {
        const dataFormatada = new Date(p.data_pedido).toLocaleString('pt-BR', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        const corStatus = p.status === 'Entregue' ? '#2e6f40' : (p.status === 'Cancelado' ? '#c0392b' : '#2980b9');

        return `
          <div style="background: #faf8f5; border: 1px solid #eae3da; border-radius: 8px; padding: 12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 6px;">
              <strong>Pedido #${p.id}</strong>
              <span style="background: ${corStatus}; color: #fff; font-size: 11px; padding: 3px 10px; border-radius: 12px; font-weight: 600;">
                ${p.status || 'Compra Aprovada'}
              </span>
            </div>
            <p style="font-size: 13px; color: #5c4532; margin-bottom: 6px;">${p.itens_resumo}</p>
            <div style="display:flex; justify-content:space-between; font-size: 12px; color: #7a7067;">
              <span>${dataFormatada}</span>
              <strong style="color: #2c2520;">Total: R$ ${Number(p.valor_total).toFixed(2)}</strong>
            </div>
          </div>
        `;
      }).join('');
    } catch (erro) {
      listaMeusPedidosEl.innerHTML = '<p style="color:#c0392b;">Não foi possível conectar ao servidor.</p>';
    }
  });
}

// ==========================================
// INICIALIZAÇÃO DA LOJA
// ==========================================
atualizarCesta(false);
carregarProdutos();






