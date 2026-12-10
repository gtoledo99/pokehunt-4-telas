// Mostra no topo a versao do programa e o aviso de versao nova.
(async () => {
  const caixa = document.getElementById('atualizacao');
  const versao = document.getElementById('versao');
  versao.textContent = 'v' + (await window.telas.versao());

  const mostrar = (d) => {
    if (!d) return;
    caixa.textContent = '';
    if (d.estado === 'baixando') {
      caixa.append(`Baixando a versão ${d.versao}...`);
    } else if (d.estado === 'pronta') {
      const b = document.createElement('button');
      b.textContent = 'Atualizar agora';
      b.title = 'Fecha, atualiza e abre de novo (uns 20 segundos). Os logins continuam salvos.';
      b.onclick = () => { caixa.textContent = 'Atualizando...'; window.telas.atualizarAgora(); };
      const x = document.createElement('button');
      x.textContent = 'Depois';
      x.title = 'A atualização instala sozinha quando você fechar o programa';
      x.onclick = () => { caixa.hidden = true; };
      caixa.append(`Versão ${d.versao} pronta. `, b, x);
    } else {
      caixa.hidden = true;
      return;
    }
    caixa.hidden = false;
  };
  window.telas.aoAtualizar(mostrar);
  mostrar(await window.telas.estadoAtualizacao());
})();
