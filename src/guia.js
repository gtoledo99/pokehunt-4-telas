// Painel "Guia": mostra o plano de cada conta, checklists que o Gabriel marca
// a mao e lembrete nos horarios de visita. E conteudo do proprio programa:
// nao le, nao clica e nao injeta nada nas telas do jogo.
(async () => {
  const aside = document.getElementById('guia');
  const bGuia = document.getElementById('bGuia');
  const proxima = document.getElementById('proxima');
  const aviso = document.getElementById('aviso');

  const { paineis } = await window.telas.getConfig();
  const nomes = paineis.map((p) => p.nome);

  const item = (t) => ({ t, ok: false });
  const doPadrao = () => {
    const P = window.GUIA_PADRAO;
    return {
      versao: P.versao,
      aberto: true,
      aba: 0,
      lembrete: true,
      horarios: [...P.horarios],
      ultimoAviso: 0,
      ginasios: P.ginasios,
      automacoes: P.automacoes,
      guardar: P.guardar,
      contas: P.contas.map((c) => ({
        papel: c.papel,
        plano: c.plano,
        unicaVez: c.unicaVez.map(item),
        rotina: c.rotina.map(item),
      })),
    };
  };

  let guia = (await window.telas.getGuia()) || doPadrao();
  // Guia novo do programa: troca os textos e mantém o que já foi marcado.
  if ((guia.versao || 0) < window.GUIA_PADRAO.versao) {
    const novo = doPadrao();
    const juntar = (nova, velha) => nova.map((x) => ({ t: x.t, ok: !!((velha || []).find((v) => v.t === x.t) || {}).ok }));
    novo.contas.forEach((c, k) => {
      const v = (guia.contas || [])[k] || {};
      c.unicaVez = juntar(c.unicaVez, v.unicaVez);
      c.rotina = juntar(c.rotina, v.rotina);
      c.estado = v.estado;
    });
    ['aberto', 'lembrete', 'horarios', 'ultimoAviso'].forEach((ch) => { if (guia[ch] !== undefined) novo[ch] = guia[ch]; });
    novo.aba = Math.min(guia.aba || 0, 3);
    guia = novo;
  }
  const salvar = () => window.telas.setGuia(guia);
  salvar();

  // ---------- texto simples: "## titulo", "- item", **negrito** ----------
  const comNegrito = (el, texto) => {
    texto.split(/(\*\*[^*]+\*\*)/).forEach((parte) => {
      if (/^\*\*[^*]+\*\*$/.test(parte)) {
        const b = document.createElement('b');
        b.textContent = parte.slice(2, -2);
        el.append(b);
      } else if (parte) {
        el.append(document.createTextNode(parte));
      }
    });
    return el;
  };
  const textoFormatado = (texto) => {
    const div = document.createElement('div');
    div.className = 'texto';
    let ul = null;
    texto.split('\n').forEach((linha) => {
      const l = linha.trim();
      if (!l) { ul = null; return; }
      if (l.startsWith('## ')) {
        ul = null;
        div.append(comNegrito(document.createElement('h4'), l.slice(3)));
      } else if (l.startsWith('- ')) {
        if (!ul) { ul = document.createElement('ul'); div.append(ul); }
        ul.append(comNegrito(document.createElement('li'), l.slice(2)));
      } else {
        ul = null;
        div.append(comNegrito(document.createElement('p'), l));
      }
    });
    return div;
  };

  const el = (tag, cls, texto) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  };
  const botao = (texto, titulo, fn) => {
    const b = el('button', null, texto);
    if (titulo) b.title = titulo;
    b.onclick = fn;
    return b;
  };

  // ---------- checklist ----------
  const checklist = (lista) => {
    const ul = el('ul', 'check');
    lista.forEach((it) => {
      const li = el('li', it.ok ? 'feito' : '');
      const label = el('label');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.checked = it.ok;
      cb.onchange = () => {
        it.ok = cb.checked;
        li.className = it.ok ? 'feito' : '';
        salvar();
        desenharAbas();
      };
      label.append(cb, el('span', null, it.t));
      li.append(label);
      ul.append(li);
    });
    return ul;
  };
  const contagem = (lista) => `${lista.filter((x) => x.ok).length}/${lista.length}`;

  // ---------- edicao ----------
  let editando = false;
  const listaDeTexto = (texto, antiga) => texto.split('\n').map((t) => t.trim()).filter(Boolean)
    .map((t) => ({ t, ok: !!(antiga.find((a) => a.t === t) || {}).ok }));

  const campo = (rotulo, valor, linhas) => {
    const wrap = el('div', 'campo');
    wrap.append(el('div', 'rotulo', rotulo));
    const ta = el('textarea');
    ta.value = valor;
    ta.rows = linhas;
    wrap.append(ta);
    return { wrap, ta };
  };

  // ---------- abas ----------
  const abas = el('div', 'abas');
  const corpo = el('div', 'corpo');
  aside.append(abas, corpo);

  const nomesAbas = () => [...nomes, 'Ginásios', 'Automações', 'Guardar/vender', '⏰ Lembrete'];

  function desenharAbas() {
    abas.textContent = '';
    nomesAbas().forEach((n, k) => {
      const b = el('button', k === guia.aba ? 'ativo' : '');
      b.textContent = n;
      if (k < 4) {
        const c = guia.contas[k];
        const falta = c.rotina.filter((x) => !x.ok).length;
        if (falta) b.append(el('span', 'bolinha', String(falta)));
        b.title = `${c.papel}. Faltam ${falta} passos desta visita.`;
      }
      b.onclick = () => { guia.aba = k; editando = false; salvar(); desenhar(); };
      abas.append(b);
    });
    const fechar = el('button', 'fecharGuia');
    fechar.textContent = '✕ Esconder';
    fechar.title = 'Esconder o guia (tecla F2). Para mostrar de novo: botão 📋 Guia ou F2';
    fechar.onclick = () => mostrarGuia(false);
    abas.append(fechar);
  }

  // ---------- assistente "Proximo passo" (regras fixas, so o que voce digita) ----------
  const A = window.Assistente;
  function secaoAssistente(k) {
    const c = guia.contas[k];
    const e = c.estado = c.estado || {};
    if (e.dia !== A.hoje()) {
      A.CAMPOS[k].filter((f) => f.diario).forEach((f) => { e[f.id] = false; });
      e.dia = A.hoje();
    }
    const sec = el('section', 'assist');
    sec.append(el('div', 'titulo-sec', '🧭 Próximo passo'));
    sec.append(el('div', 'msg', 'Olhe o jogo, preencha o que vê e clique no botão. O programa não lê o jogo: usa só o que você escreve aqui.'));
    const form = el('div', 'form');
    A.CAMPOS[k].forEach((f) => {
      const linha = el('label', `f f-${f.tipo}`);
      let inp;
      if (f.tipo === 'lista') {
        inp = el('select');
        f.opcoes.forEach(([v, t]) => { const o = el('option', null, t); o.value = v; inp.append(o); });
        inp.value = e[f.id] || '';
        inp.onchange = () => { e[f.id] = inp.value; salvar(); };
      } else if (f.tipo === 'sim') {
        inp = el('input');
        inp.type = 'checkbox';
        inp.checked = !!e[f.id];
        inp.onchange = () => { e[f.id] = inp.checked; salvar(); };
      } else {
        inp = el('input');
        inp.type = f.tipo === 'num' ? 'number' : 'text';
        if (f.min != null) inp.min = f.min;
        if (f.max != null) inp.max = f.max;
        if (f.dica) inp.placeholder = f.dica;
        inp.value = e[f.id] ?? '';
        inp.oninput = () => { e[f.id] = inp.value; salvar(); };
      }
      if (f.tipo === 'sim') linha.append(inp, el('span', null, f.rotulo));
      else linha.append(el('span', null, f.rotulo), inp);
      form.append(linha);
    });
    sec.append(form);
    const res = el('ol', 'passos');
    const mostrar = () => {
      res.textContent = '';
      (e.passos || []).forEach((t) => res.append(el('li', null, t)));
    };
    sec.append(el('div', 'botoes'));
    sec.lastChild.append(botao('Qual o próximo passo?', null, () => {
      A.registrar(k, e);
      const pr = guia.lembrete && guia.horarios.length ? proximoHorario(new Date()) : null;
      e.passos = A.calcular(k, e, { proxima: pr ? hhmm(pr) : '' });
      salvar();
      desenhar();
      const alvo = corpo.querySelector('ol.passos');
      if (alvo) alvo.scrollIntoView({ block: 'nearest' });
    }));
    sec.append(res);
    mostrar();
    return sec;
  }

  function desenharConta(k) {
    const c = guia.contas[k];
    corpo.append(el('h3', null, nomes[k]), el('div', 'papel', c.papel));
    if (!editando) corpo.append(secaoAssistente(k));

    if (editando) {
      const fPapel = campo('Papel da conta', c.papel, 1);
      const fUnica = campo('Faça uma vez só (um passo por linha)', c.unicaVez.map((x) => x.t).join('\n'), 7);
      const fRotina = campo('A cada visita de 8h (um passo por linha)', c.rotina.map((x) => x.t).join('\n'), 7);
      const fPlano = campo('Plano (## título, - item, **negrito**)', c.plano, 16);
      corpo.append(fPapel.wrap, fUnica.wrap, fRotina.wrap, fPlano.wrap);
      corpo.append(el('div', 'botoes'));
      corpo.lastChild.append(
        botao('Salvar', null, () => {
          c.papel = fPapel.ta.value.trim() || c.papel;
          c.unicaVez = listaDeTexto(fUnica.ta.value, c.unicaVez);
          c.rotina = listaDeTexto(fRotina.ta.value, c.rotina);
          c.plano = fPlano.ta.value;
          editando = false;
          salvar();
          desenhar();
        }),
        botao('Cancelar', null, () => { editando = false; desenhar(); }),
      );
      return;
    }

    const secRot = el('section');
    const tRot = el('div', 'titulo-sec');
    tRot.append(el('span', null, `A cada visita de 8h (${contagem(c.rotina)})`),
      botao('Desmarcar', 'Começar uma visita nova, com tudo desmarcado', () => {
        c.rotina.forEach((x) => { x.ok = false; });
        salvar();
        desenhar();
      }));
    secRot.append(tRot, checklist(c.rotina));

    const secUnica = el('section');
    secUnica.append(el('div', 'titulo-sec', `Comece por aqui, uma vez só (${contagem(c.unicaVez)})`),
      checklist(c.unicaVez));

    const secPlano = el('section');
    secPlano.append(el('div', 'titulo-sec', 'Plano desta conta'), textoFormatado(c.plano));

    corpo.append(secUnica, secRot, secPlano);
    corpo.append(el('div', 'botoes'));
    corpo.lastChild.append(botao('✎ Editar esta conta', 'Mudar os textos e os passos', () => {
      editando = true;
      desenhar();
    }));
  }

  function desenharTexto(chave, titulo) {
    corpo.append(el('h3', null, titulo));
    if (editando) {
      const f = campo('Texto (## título, - item, **negrito**)', guia[chave], 22);
      corpo.append(f.wrap, el('div', 'botoes'));
      corpo.lastChild.append(
        botao('Salvar', null, () => { guia[chave] = f.ta.value; editando = false; salvar(); desenhar(); }),
        botao('Cancelar', null, () => { editando = false; desenhar(); }),
      );
      return;
    }
    corpo.append(textoFormatado(guia[chave]), el('div', 'botoes'));
    corpo.lastChild.append(botao('✎ Editar', null, () => { editando = true; desenhar(); }));
  }

  function desenharLembrete() {
    corpo.append(el('h3', null, 'Lembrete de visita'));
    corpo.append(textoFormatado([
      'O jogo caça sozinho por até 8 horas com a aba fechada. Nos horários abaixo o programa avisa que é hora de abrir cada conta e seguir a lista "A cada visita de 8h".',
      '- O aviso só aparece com o programa aberto (pode ficar minimizado).',
      '- Na hora do aviso, as listas "A cada visita de 8h" são desmarcadas para a visita nova.',
    ].join('\n')));

    const lab = el('label', 'linha');
    const cb = el('input');
    cb.type = 'checkbox';
    cb.checked = guia.lembrete;
    cb.onchange = () => { guia.lembrete = cb.checked; salvar(); atualizarProxima(); };
    lab.append(cb, el('span', null, 'Avisar nos horários de visita'));
    corpo.append(lab);

    const f = campo('Horários (separe com vírgula, ex.: 07:00, 15:00, 23:00)', guia.horarios.join(', '), 1);
    const msg = el('div', 'msg');
    corpo.append(f.wrap, el('div', 'botoes'), msg);
    corpo.lastChild.previousSibling.append(
      botao('Salvar horários', null, () => {
        const hs = f.ta.value.split(/[,;\s]+/).map((h) => h.trim()).filter(Boolean)
          .map((h) => (/^\d{1,2}$/.test(h) ? `${h}:00` : h));
        const ok = hs.filter((h) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(h))
          .map((h) => h.padStart(5, '0'));
        if (!ok.length) { msg.textContent = 'Não entendi os horários. Escreva assim: 07:00, 15:00, 23:00'; return; }
        guia.horarios = [...new Set(ok)].sort();
        guia.ultimoAviso = ultimoHorario(new Date()).getTime();
        salvar();
        desenhar();
        atualizarProxima();
      }),
      botao('Testar aviso', 'Mostra o aviso agora, sem desmarcar nada', () => {
        window.telas.avisar('Teste: é assim que o aviso de visita aparece.');
        mostrarAviso('Teste de aviso. Está funcionando.');
      }),
    );

    corpo.append(el('h3', null, 'Voltar ao guia original'));
    corpo.append(el('p', 'msg', 'Apaga as suas edições e marcações do guia. Os logins das contas não são afetados.'));
    corpo.append(el('div', 'botoes'));
    corpo.lastChild.append(botao('Restaurar guia original', null, (ev) => {
      const b = ev.currentTarget;
      if (b.dataset.confirma !== '1') {
        b.dataset.confirma = '1';
        b.textContent = 'Clique de novo para confirmar';
        return;
      }
      const aba = guia.aba;
      guia = doPadrao();
      guia.aba = aba;
      guia.ultimoAviso = ultimoHorario(new Date()).getTime();
      salvar();
      desenhar();
      atualizarProxima();
    }));
  }

  function desenhar() {
    desenharAbas();
    corpo.textContent = '';
    const reset = new Date(window.GUIA_PADRAO.reset);
    if (new Date() < reset) {
      corpo.append(el('div', 'alerta', 'Beta: tudo zera em 14/12 às 12h (Brasília). Time, pokémon, nível, dinheiro e itens das 4 contas somem; ficam a conta, o nome e os títulos. Até lá, use para aprender e testar.'));
    }
    const k = guia.aba;
    if (k < 4) desenharConta(k);
    else if (k === 4) desenharTexto('ginasios', 'Ginásios e Liga');
    else if (k === 5) desenharTexto('automacoes', 'Automações do jogo');
    else if (k === 6) desenharTexto('guardar', 'Guardar, vender ou soltar');
    else desenharLembrete();
    corpo.scrollTop = 0;
  }

  const mostrarGuia = (sim) => {
    guia.aberto = sim;
    aside.hidden = !sim;
    bGuia.classList.toggle('ativo', sim);
    salvar();
  };
  bGuia.onclick = () => mostrarGuia(aside.hidden);
  // F2 mostra/esconde o guia (o atalho vem do programa, nao do jogo).
  window.telas.aoAtalho((tecla) => { if (tecla === 'F2') mostrarGuia(aside.hidden); });
  window.abrirGuia = (i) => {
    guia.aba = i;
    editando = false;
    mostrarGuia(true);
    desenhar();
  };
  window.addEventListener('nome-mudou', (e) => {
    nomes[e.detail.i] = e.detail.nome;
    desenhar();
  });

  // ---------- lembrete ----------
  const horarioEm = (base, hhmm, diasAMais) => {
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date(base);
    d.setDate(d.getDate() + diasAMais);
    d.setHours(h, m, 0, 0);
    return d;
  };
  function ultimoHorario(agora) {
    let melhor = new Date(0);
    [-1, 0].forEach((dia) => guia.horarios.forEach((h) => {
      const d = horarioEm(agora, h, dia);
      if (d <= agora && d > melhor) melhor = d;
    }));
    return melhor;
  }
  function proximoHorario(agora) {
    let melhor = null;
    [0, 1].forEach((dia) => guia.horarios.forEach((h) => {
      const d = horarioEm(agora, h, dia);
      if (d > agora && (!melhor || d < melhor)) melhor = d;
    }));
    return melhor;
  }
  const hhmm = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  function atualizarProxima() {
    const p = guia.lembrete && guia.horarios.length ? proximoHorario(new Date()) : null;
    proxima.textContent = p ? `Próxima visita: ${hhmm(p)}` : 'Lembrete desligado';
  }

  function bip() {
    try {
      const ctx = new AudioContext();
      [0, 0.25].forEach((t) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = 880;
        g.gain.value = 0.15;
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + t);
        o.stop(ctx.currentTime + t + 0.15);
      });
      setTimeout(() => ctx.close(), 1000);
    } catch { /* sem som */ }
  }

  function mostrarAviso(texto) {
    aviso.textContent = '';
    aviso.append(el('span', null, texto),
      botao('Ver o que fazer', null, () => { aviso.hidden = true; window.abrirGuia(0); }),
      botao('✕', 'Fechar aviso', () => { aviso.hidden = true; }));
    aviso.hidden = false;
  }

  function verificarHorario(primeiraVez) {
    atualizarProxima();
    if (!guia.lembrete || !guia.horarios.length) return;
    const agora = new Date();
    const ultimo = ultimoHorario(agora).getTime();
    if (!guia.ultimoAviso) { guia.ultimoAviso = ultimo; salvar(); return; }
    if (ultimo <= guia.ultimoAviso) return;

    guia.ultimoAviso = ultimo;
    guia.contas.forEach((c) => {
      c.rotina.forEach((x) => { x.ok = false; });
      if (c.estado) {
        ['resultado', 'ovos', 'doces', 'achou', 'evento', 'passos'].forEach((id) => { delete c.estado[id]; });
      }
    });
    salvar();
    desenhar();
    const atrasado = agora.getTime() - ultimo > 10 * 60 * 1000;
    const texto = `Hora da visita das ${hhmm(new Date(ultimo))}: abra as 4 contas e siga "A cada visita de 8h".`;
    mostrarAviso(texto);
    if (!primeiraVez || !atrasado) {
      window.telas.avisar(texto);
      bip();
    }
  }

  aside.hidden = !guia.aberto;
  bGuia.classList.toggle('ativo', !!guia.aberto);
  desenhar();
  verificarHorario(true);
  setInterval(() => verificarHorario(false), 30 * 1000);
})();
