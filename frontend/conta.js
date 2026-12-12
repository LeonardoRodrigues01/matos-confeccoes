const API_CONTA = 'http://localhost:3000';

const modalConta = document.getElementById('modal-conta');
const areaUsuarioTopo = document.getElementById('area-usuario-topo');
const msgModal = document.getElementById('msg-modal');

const divLogin = document.getElementById('form-login');
const divCadastro = document.getElementById('form-cadastro');
const divRedefinir = document.getElementById('form-redefinir');

const drawerCesta = document.getElementById('drawer-cesta');
if (drawerCesta) {
  const btnAbrirCesta = document.getElementById('btn-abrir-cesta');
  const btnFecharCesta = document.getElementById('btn-fechar-cesta');
  if (btnAbrirCesta) {
    btnAbrirCesta.addEventListener('click', () => {
      drawerCesta.classList.add('aberta');
    });
  }
  if (btnFecharCesta) {
    btnFecharCesta.addEventListener('click', () => {
      drawerCesta.classList.remove('aberta');
    });
  }
  drawerCesta.addEventListener('click', (e) => {
    if (e.target === drawerCesta) drawerCesta.classList.remove('aberta');
  });
}

const iconeBoneco = `
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>
`;

function limparCamposConta() {
  const ids = [
    'login-email', 'login-senha',
    'cad-nome', 'cad-cpf', 'cad-email', 'cad-senha',
    'red-email', 'red-cpf', 'red-nova-senha'
  ];
  ids.forEach((id) => {
    const campo = document.getElementById(id);
    if (campo) campo.value = '';
  });
}

function mostrarMensagem(texto, cor = '#c0392b') {
  if (!msgModal) return;
  msgModal.textContent = texto;
  msgModal.style.color = cor;
}

function alternarTelaModal(tela) {
  mostrarMensagem('');
  limparCamposConta();
  divLogin.style.display = tela === 'login' ? 'block' : 'none';
  divCadastro.style.display = tela === 'cadastro' ? 'block' : 'none';
  divRedefinir.style.display = tela === 'redefinir' ? 'block' : 'none';
}

window.abrirModalLogin = function (aviso = '') {
  alternarTelaModal('login');
  if (aviso) mostrarMensagem(aviso, '#8c6d53');
  modalConta.style.display = 'flex';
};

function atualizarTopoUsuario() {
  const clienteSalvo = JSON.parse(localStorage.getItem('clienteMatos'));
  const statusCesta = document.getElementById('status-cliente-cesta');

  if (clienteSalvo) {
    const primeiroNome = clienteSalvo.nome.split(' ')[0];
    areaUsuarioTopo.innerHTML = `
      <button class="btn-icone-header" id="btn-sair-conta" title="Clique para sair">
        ${iconeBoneco}
        <span>Olá, ${primeiroNome}</span>
        <span style="font-size:11px; color:#8c6d53;">(Sair)</span>
      </button>
    `;
    if (statusCesta) {
      statusCesta.innerHTML = `Pedido para: <strong>${clienteSalvo.nome}</strong>`;
      statusCesta.style.color = '#2e6f40';
    }
    document.getElementById('btn-sair-conta').addEventListener('click', () => {
      localStorage.removeItem('clienteMatos');
      if (window.limparCestaAoSair) window.limparCestaAoSair();
      limparCamposConta();
      atualizarTopoUsuario();
    });
  } else {
    areaUsuarioTopo.innerHTML = `
      <button class="btn-icone-header" id="btn-abrir-login" title="Entrar ou Cadastrar">
        ${iconeBoneco}
      </button>
    `;
    if (statusCesta) {
      statusCesta.textContent = 'Faça login para finalizar o pedido.';
      statusCesta.style.color = '#7a7067';
    }
    document.getElementById('btn-abrir-login').addEventListener('click', () => {
      window.abrirModalLogin();
    });
  }
}

document.getElementById('fechar-modal').addEventListener('click', () => {
  limparCamposConta();
  modalConta.style.display = 'none';
});

document.getElementById('ir-cadastro').addEventListener('click', () => alternarTelaModal('cadastro'));
document.getElementById('ir-redefinir').addEventListener('click', () => alternarTelaModal('redefinir'));
document.querySelectorAll('.voltar-login').forEach((link) => {
  link.addEventListener('click', () => alternarTelaModal('login'));
});

document.getElementById('btn-executar-cadastro').addEventListener('click', async () => {
  const nome = document.getElementById('cad-nome').value.trim();
  const cpf = document.getElementById('cad-cpf').value.trim();
  const email = document.getElementById('cad-email').value.trim().toLowerCase();
  const senha = document.getElementById('cad-senha').value;
  const btnCad = document.getElementById('btn-executar-cadastro');

  if (!nome || !cpf || !email || !senha) return mostrarMensagem('Preencha todos os campos para cadastrar.');
  if (nome.length < 3) return mostrarMensagem('Informe seu nome completo.');
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
    return mostrarMensagem('Digite um e-mail completo com @ e domínio (ex: nome@gmail.com).');
  }
  if (senha.length < 6) return mostrarMensagem('A senha deve ter no mínimo 6 caracteres.');

  btnCad.disabled = true;
  btnCad.textContent = 'Cadastrando...';
  mostrarMensagem('Validando e salvando cadastro...', '#3d2e24');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${API_CONTA}/clientes/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, cpf, email, senha }),
      signal: controller.signal
    });

    const data = await res.json();
    if (res.ok) {
      mostrarMensagem('Cadastro realizado com sucesso!', '#2e6f40');
      localStorage.setItem('clienteMatos', JSON.stringify(data));
      if (window.carregarCestaAoEntrar) window.carregarCestaAoEntrar();
      setTimeout(() => {
        limparCamposConta();
        modalConta.style.display = 'none';
        atualizarTopoUsuario();
      }, 700);
    } else {
      mostrarMensagem(data.erro || 'Erro ao cadastrar.');
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      mostrarMensagem('O servidor demorou para responder. Verifique a conexão com o MySQL.');
    } else {
      mostrarMensagem('Servidor offline. Verifique se "node server.js" está rodando.');
    }
  } finally {
    clearTimeout(timeoutId);
    btnCad.disabled = false;
    btnCad.textContent = 'Finalizar Cadastro';
  }
});

document.getElementById('btn-executar-login').addEventListener('click', async () => {
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const senha = document.getElementById('login-senha').value;
  const btnEntrar = document.getElementById('btn-executar-login');

  if (!email || !senha) return mostrarMensagem('Informe seu e-mail e senha.');

  btnEntrar.disabled = true;
  btnEntrar.textContent = 'Entrando...';
  mostrarMensagem('');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${API_CONTA}/clientes/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }),
      signal: controller.signal
    });

    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('clienteMatos', JSON.stringify(data));
      if (window.carregarCestaAoEntrar) window.carregarCestaAoEntrar();
      limparCamposConta();
      modalConta.style.display = 'none';
      atualizarTopoUsuario();
    } else {
      mostrarMensagem(data.erro || 'E-mail ou senha inválidos.');
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      mostrarMensagem('O servidor demorou para responder. Verifique se o MySQL está ativo e DB_HOST=127.0.0.1.');
    } else {
      mostrarMensagem('Servidor offline. Verifique se "node server.js" está rodando.');
    }
  } finally {
    clearTimeout(timeoutId);
    btnEntrar.disabled = false;
    btnEntrar.textContent = 'Entrar';
  }
});

document.getElementById('btn-executar-redefinir').addEventListener('click', async () => {
  const email = document.getElementById('red-email').value.trim().toLowerCase();
  const cpf = document.getElementById('red-cpf').value.trim();
  const nova_senha = document.getElementById('red-nova-senha').value;

  if (!email || !cpf || !nova_senha) return mostrarMensagem('Preencha e-mail, CPF e a nova senha.');
  if (nova_senha.length < 6) return mostrarMensagem('A nova senha deve ter no mínimo 6 caracteres.');

  try {
    const res = await fetch(`${API_CONTA}/clientes/redefinir-senha`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, cpf, nova_senha })
    });

    const data = await res.json();
    if (res.ok) {
      mostrarMensagem(data.mensagem, '#2e6f40');
      setTimeout(() => alternarTelaModal('login'), 1000);
    } else {
      mostrarMensagem(data.erro || 'Erro ao redefinir senha.');
    }
  } catch (err) {
    mostrarMensagem('Erro de conexão com o servidor.');
  }
});

atualizarTopoUsuario();

