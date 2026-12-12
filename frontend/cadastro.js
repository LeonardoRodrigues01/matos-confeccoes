const API_URL = 'http://localhost:3000';

const formCadastro = document.getElementById('form-cadastro-cliente');
const mensagemFeedback = document.getElementById('mensagem-feedback');

formCadastro.addEventListener('submit', async (event) => {
  event.preventDefault();

  mensagemFeedback.textContent = 'Salvando cadastro...';
  mensagemFeedback.style.color = '#333';

  const dadosCliente = {
    nome: document.getElementById('nome').value.trim(),
    cpf: document.getElementById('cpf').value.trim(),
    email: document.getElementById('email').value.trim(),
    senha: document.getElementById('senha').value
  };

  try {
    const resposta = await fetch(`${API_URL}/clientes/cadastro`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dadosCliente)
    });

    const resultado = await resposta.json();

    if (resposta.ok) {
      mensagemFeedback.textContent = `Cliente ${resultado.nome} cadastrado com sucesso!`;
      mensagemFeedback.style.color = 'green';
      formCadastro.reset();
    } else {
      mensagemFeedback.textContent = resultado.erro || 'Erro ao cadastrar cliente.';
      mensagemFeedback.style.color = 'red';
    }
  } catch (erro) {
    console.error('Erro de conexão:', erro);
    mensagemFeedback.textContent = 'Erro: Não foi possível conectar ao servidor.';
    mensagemFeedback.style.color = 'red';
  }
});
