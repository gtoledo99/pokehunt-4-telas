// Interface da grade 2x2. So controla a exibicao (recarregar, zoom, som,
// maximizar). Nada aqui interage com o conteudo do site.
(async () => {
  const { site, paineis } = await window.telas.getConfig();
  const grade = document.getElementById('grade');

  paineis.forEach((cfg, i) => {
    const painel = document.createElement('div');
    painel.className = 'painel';

    const barra = document.createElement('div');
    barra.className = 'barra';

    const nome = document.createElement('span');
    nome.className = 'nome';
    nome.textContent = cfg.nome;
    nome.title = 'Clique para renomear';

    const estado = document.createElement('span');
    estado.className = 'estado';

    const espaco = document.createElement('span');
    espaco.className = 'espaco';

    const btn = (texto, titulo) => {
      const b = document.createElement('button');
      b.textContent = texto;
      b.title = titulo;
      return b;
    };
    const bVoltar = btn('◀', 'Voltar');
    const bInicio = btn('⌂', 'Ir para o início do PokeHunt');
    const bRecarregar = btn('⟳', 'Recarregar este painel');
    const bMenos = btn('−', 'Diminuir zoom');
    const bZoom = btn('', 'Voltar zoom para 100%');
    const bMais = btn('+', 'Aumentar zoom');
    const bSom = btn('', 'Ligar/desligar som');
    const bMax = btn('⛶', 'Maximizar / voltar para 4 telas');
    const bPlano = btn('📋', 'Ver o que fazer nesta conta');
    bPlano.onclick = () => window.abrirGuia && window.abrirGuia(i);

    barra.append(nome, espaco, estado, bVoltar, bInicio, bRecarregar,
      bMenos, bZoom, bMais, bSom, bMax, bPlano);

    const wv = document.createElement('webview');
    wv.setAttribute('partition', `persist:conta${i + 1}`);
    wv.setAttribute('allowpopups', '');
    wv.setAttribute('src', site);

    painel.append(barra, wv);
    grade.append(painel);

    let zoom = cfg.zoom || 1;
    let mudo = cfg.mudo !== false;
    const mostrarZoom = () => { bZoom.textContent = `${Math.round(zoom * 100)}%`; };
    const mostrarSom = () => {
      bSom.textContent = mudo ? '🔇' : '🔊';
      bSom.classList.toggle('ativo', !mudo);
    };
    mostrarZoom();
    mostrarSom();

    let pronto = false;
    wv.addEventListener('dom-ready', () => {
      pronto = true;
      wv.setZoomFactor(zoom);
      wv.setAudioMuted(mudo);
    });
    wv.addEventListener('did-start-loading', () => { estado.textContent = 'carregando…'; });
    wv.addEventListener('did-stop-loading', () => { estado.textContent = ''; });
    wv.addEventListener('did-fail-load', (e) => {
      if (e.errorCode !== -3) estado.textContent = 'sem conexão, clique em ⟳';
    });

    const mudarZoom = (z) => {
      zoom = Math.min(2, Math.max(0.3, Math.round(z * 10) / 10));
      if (pronto) wv.setZoomFactor(zoom);
      mostrarZoom();
      window.telas.setPainel(i, { zoom });
    };
    bMenos.onclick = () => mudarZoom(zoom - 0.1);
    bMais.onclick = () => mudarZoom(zoom + 0.1);
    bZoom.onclick = () => mudarZoom(1);

    bSom.onclick = () => {
      mudo = !mudo;
      if (pronto) wv.setAudioMuted(mudo);
      mostrarSom();
      window.telas.setPainel(i, { mudo });
    };

    bVoltar.onclick = () => { if (pronto && wv.canGoBack()) wv.goBack(); };
    bInicio.onclick = () => wv.loadURL(site);
    bRecarregar.onclick = () => wv.reload();

    bMax.onclick = () => {
      const jaMax = painel.classList.contains('max');
      document.querySelectorAll('.painel.max').forEach((p) => p.classList.remove('max'));
      document.querySelectorAll('button.max-on').forEach((b) => b.classList.remove('ativo', 'max-on'));
      if (!jaMax) {
        painel.classList.add('max');
        bMax.classList.add('ativo', 'max-on');
        grade.classList.add('um-so');
      } else {
        grade.classList.remove('um-so');
      }
    };

    nome.onclick = () => {
      const input = document.createElement('input');
      input.className = 'nome-input';
      input.value = nome.textContent;
      nome.replaceWith(input);
      input.focus();
      input.select();
      const salvar = (ok) => {
        const novo = input.value.trim();
        if (ok && novo) {
          nome.textContent = novo;
          window.telas.setPainel(i, { nome: novo });
          window.dispatchEvent(new CustomEvent('nome-mudou', { detail: { i, nome: novo } }));
        }
        input.replaceWith(nome);
      };
      input.onkeydown = (e) => {
        if (e.key === 'Enter') salvar(true);
        if (e.key === 'Escape') salvar(false);
      };
      input.onblur = () => salvar(true);
    };
  });
})();
