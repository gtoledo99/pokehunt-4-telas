// Assistente "Proximo passo": regras fixas (sem IA, sem internet).
// Usa SO o que o Gabriel digita no formulario. Nao le nada do jogo.
(() => {
  const GINASIOS = [
    { nome: 'Brock', tipo: 'Pedra', leve: 'Planta, Água ou Luta' },
    { nome: 'Misty', tipo: 'Água', leve: 'Planta ou Elétrico' },
    { nome: 'Lt. Surge', tipo: 'Elétrico', leve: 'Terra (é imune a elétrico)' },
    { nome: 'Erika', tipo: 'Planta', leve: 'Fogo, Voador ou Psíquico' },
    { nome: 'Koga', tipo: 'Veneno', leve: 'Psíquico ou Terra' },
    { nome: 'Sabrina', tipo: 'Psíquico', leve: 'Inseto ou ataque físico forte' },
    { nome: 'Blaine', tipo: 'Fogo', leve: 'Água, Terra ou Pedra' },
    { nome: 'Giovanni', tipo: 'Terra', leve: 'Água, Planta ou Gelo' },
    { nome: 'a Liga (Elite 4 + Campeão)', tipo: 'Gelo, Luta, Fantasma e Dragão', leve: 'Elétrico, Psíquico, Gelo e Pedra' },
  ];
  // Quem levar, pensando no time-alvo de cada conta.
  const QUEM = [
    ['Bulbasaur/Ivysaur', 'Bulbasaur/Ivysaur e Pikachu', 'Geodude', 'Pidgeotto e Abra/Kadabra', 'Kadabra/Alakazam e Graveler', 'Snorlax e Golem', 'Lapras ou Gyarados e Golem', 'Venusaur e Lapras', 'Raichu, Alakazam, Lapras e Golem'],
    ['Mankey/Primeape', 'Nidoran/Nidorino (Charmander sofre aqui)', 'Nidorino/Nidoking (Terra)', 'Charmeleon/Charizard e Pidgeotto', 'Nidoking', 'Primeape (golpe físico) e Pidgeot', 'Nidoking', 'Pidgeot e Charizard (evite levar só fogo)', 'Nidoking, Charizard e Pidgeot'],
    ['Squirtle', 'Oddish/Bellsprout', 'Squirtle (aguenta) e Oddish/Bellsprout', 'Pidgeotto', 'Pidgeot', 'Pidgeot (físico)', 'Wartortle/Blastoise', 'Blastoise e Gloom/Weepinbell', 'Blastoise e o que tiver de Elétrico'],
    ['Squirtle', 'Pikachu ou Oddish/Bellsprout', 'Squirtle e Oddish/Bellsprout', 'Pidgeotto', 'Pidgeot', 'Pidgeot (físico)', 'Wartortle/Blastoise', 'Blastoise e Vileplume/Victreebel', 'Blastoise e Raichu'],
  ];

  const hoje = () => new Date().toLocaleDateString('pt-BR');

  // Campos do formulario por conta. tipo: num, texto, sim (checkbox), lista.
  const comuns = [
    { id: 'email', rotulo: 'E-mail desta conta já confirmado', tipo: 'sim' },
    { id: 'oak', rotulo: 'Já peguei o presente do Carvalho hoje', tipo: 'sim', diario: true },
    { id: 'cidade', rotulo: '"Ficar na cidade" está LIGADO', tipo: 'sim' },
    { id: 'premio', rotulo: 'Tem prêmio de nível para resgatar', tipo: 'sim' },
    { id: 'nivel', rotulo: 'Nível do treinador', tipo: 'num', min: 0 },
    { id: 'insignias', rotulo: 'Insígnias', tipo: 'num', min: 0, max: 8 },
    { id: 'rota', rotulo: 'Caçada onde o time está', tipo: 'texto', dica: 'ex.: Route 22' },
    { id: 'resultado', rotulo: 'No resumo da caçada, o time…', tipo: 'lista', opcoes: [
      ['', '(escolha)'], ['folga', 'venceu tudo com folga'], ['apertado', 'venceu, mas alguém desmaiou'], ['perdeu', 'perdeu / o time caiu'],
    ] },
    { id: 'ovos', rotulo: 'Ovos prontos para chocar', tipo: 'num', min: 0 },
    { id: 'doces', rotulo: 'Doces Raros na mochila', tipo: 'num', min: 0 },
    { id: 'achou', rotulo: 'Achou algo raro?', tipo: 'lista', opcoes: [
      ['', 'nada'], ['shiny', 'shiny'], ['tierS', 'Tier S'], ['tierAforte', 'Tier A forte (Dragonite, Gyarados, Alakazam, Gengar, Lapras, Snorlax)'],
      ['tierA', 'Tier A comum'], ['tierCD', 'só Tier C/D enchendo o PC'], ['lendario', 'lendário'], ['bilhete', 'Bilhete Místico'],
    ] },
  ];
  const CAMPOS = [
    [...comuns],
    [...comuns,
      { id: 'nivelCacada', rotulo: 'Nível da caçada', tipo: 'num', min: 0 },
      { id: 'umGolpe', rotulo: 'O time mata quase tudo de um golpe', tipo: 'sim' },
      { id: 'abates', rotulo: 'Abates desta caçada (para comparar rotas)', tipo: 'num', min: 0, registra: true },
    ],
    [...comuns,
      { id: 'evento', rotulo: 'Tem evento relâmpago raro agora', tipo: 'sim' },
      { id: 'ficar', rotulo: 'Agora você vai…', tipo: 'lista', opcoes: [['sair', 'sair / fechar o jogo'], ['ficar', 'ficar no computador']] },
      { id: 'teste', rotulo: 'O mato alto vale com o jogo fechado?', tipo: 'lista', opcoes: [['', 'ainda não sei'], ['sim', 'sim, vale'], ['nao', 'não vale']] },
      { id: 'temGrama', rotulo: 'Já tenho Oddish ou Bellsprout', tipo: 'sim' },
    ],
    [...comuns,
      { id: 'temGrama', rotulo: 'Já tenho Pikachu ou Oddish/Bellsprout', tipo: 'sim' },
      { id: 'temPidgey', rotulo: 'Já tenho Pidgey', tipo: 'sim' },
      { id: 'gold', rotulo: 'PokeGold que tenho agora', tipo: 'num', min: 0 },
      { id: 'ganho', rotulo: 'PokeGold ganho nesta caçada (para comparar rotas)', tipo: 'num', min: 0, registra: true },
      { id: 'precos', rotulo: 'Já anotei os preços do Mercado hoje', tipo: 'sim', diario: true },
    ],
  ];

  const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

  // Guarda o numero de abates/PokeGold da rota atual para comparar depois.
  function registrar(k, e) {
    const campo = k === 1 ? 'abates' : k === 3 ? 'ganho' : null;
    if (!campo) return;
    const v = num(e[campo]);
    if (v == null || !e.rota) return;
    e.historico = e.historico || [];
    e.historico.push({ rota: e.rota.trim(), v, d: hoje() });
    e.historico = e.historico.slice(-60);
    e[campo] = '';
  }
  function melhorRota(e) {
    const soma = {};
    (e.historico || []).forEach((h) => {
      const r = h.rota.toLowerCase();
      soma[r] = soma[r] || { rota: h.rota, t: 0, n: 0 };
      soma[r].t += h.v;
      soma[r].n += 1;
    });
    const lista = Object.values(soma).map((s) => ({ rota: s.rota, media: Math.round(s.t / s.n) }))
      .sort((a, b) => b.media - a.media);
    return lista;
  }

  function calcular(k, e, ctx) {
    const passos = [];
    const p = (t) => passos.push(t);
    const rota = (e.rota || '').trim() || 'a rota atual';
    const ins = Math.min(8, Math.max(0, num(e.insignias) || 0));
    const g = GINASIOS[ins];
    const quem = QUEM[k][ins];
    const NIVEL_MIN = [8, 15, 22, 30, 40, 50, 60, 70, 0];
    const nivel = num(e.nivel);
    const falta = nivel != null && ins < 8 && nivel < NIVEL_MIN[ins] ? NIVEL_MIN[ins] : 0;
    const ginasio = (inicio) => (falta
      ? `${inicio}${g.nome} pede treinador Nv ${NIVEL_MIN[ins]} (você está no ${nivel}). Continue caçando até lá.`
      : `${inicio}${g.nome} (${g.tipo}): leve ${quem}. O jogo mostra a chance de vitória; acima de 80% o piloto desafia sozinho.`);

    if (!e.email) p('Confirme o e-mail desta conta. Sem isso não dá para negociar nem trocar.');
    if (e.cidade) p('Desligue "Ficar na cidade". Com ela ligada e o jogo fechado, o time para de caçar (ela liga sozinha depois de 3 quedas seguidas).');
    if (!e.oak) p('Pegue o presente diário do Carvalho.');
    if (e.premio) p('Resgate o prêmio de nível do treinador. O piloto nunca resgata sozinho.');

    // Conta 3: evento vem antes de tudo.
    if (k === 2 && e.evento) p('PRIORIDADE: vá agora para o evento relâmpago raro (shiny 1 em 780). O resto pode esperar.');

    // Raridades
    const raro = {
      shiny: 'Achou shiny: NÃO solte. Na 1ª semana só anote o preço de shinies iguais no Mercado; depois anuncie começando alto.',
      tierS: 'Achou Tier S: guarde. Se for de espécie forte, é para o time principal; senão, anuncie caro no Mercado.',
      tierAforte: k === 0 ? 'Achou Tier A forte: coloque no time desta conta.' : 'Achou Tier A forte: guarde para vender (ou para a Conta 1, se o suporte liberar troca).',
      tierA: 'Achou Tier A comum: anuncie barato no Mercado (depois da 1ª semana).',
      tierCD: 'Tier C ou D: use Reciclar Pokémons (voltam como Doce Raro).',
      lendario: 'Achou lendário: guarde. Compare o preço no Mercado antes de decidir vender ou usar na Liga.',
      bilhete: 'Bilhete Místico: use com Ultra Ball (2%). Master Ball custa dinheiro de verdade: só compre se o lendário no Mercado pagar a bola com folga.',
    }[e.achou];
    if (raro) p(raro);

    const ovos = num(e.ovos);
    if (ovos) p(`Choque os ${ovos} ovo${ovos > 1 ? 's' : ''}.`);
    const doces = num(e.doces);
    if (doces) {
      p(k === 0
        ? `Use os ${doces} Doces Raros no pokémon mais fraco do time desta conta.`
        : `Use os ${doces} Doces Raros no atacante principal desta conta (não troque com a Conta 1 até o suporte liberar).`);
    }

    // Rota e ginasio por papel
    if (k === 0) {
      if (e.resultado === 'folga') {
        if (ins < 8) p(ginasio('O time está sobrando. Próximo ginásio: '));
        else p('Você tem as 8 insígnias e o time está sobrando: desafie a Liga com Raichu, Alakazam, Lapras e Golem. Perdeu, espera 1 hora.');
        p(`No Town Map, escolha a caçada seguinte a ${rota}.`);
      } else if (e.resultado === 'apertado') {
        p(`Fique em ${rota}. Ainda não desafie ginásio.`);
      } else if (e.resultado === 'perdeu') {
        p(`No Town Map, desça uma caçada (abaixo de ${rota}) até o time vencer sem perder ninguém.`);
      }
    }

    if (k === 1) {
      const nv = num(e.nivelCacada);
      if (nv != null) {
        const bola = nv < 20 ? 'Poké Ball' : nv < 40 ? 'Great Ball' : nv < 100 ? 'Ultra Ball' : 'Ultra Ball (ou a melhor que tiver)';
        p(`Caçada nível ${nv}: use ${bola}.`);
      }
      if (e.resultado === 'perdeu') p(`No Town Map, desça duas caçadas abaixo de ${rota}. Aqui o time não mata de um golpe.`);
      else if (e.resultado === 'apertado' || (e.resultado && !e.umGolpe)) p(`No Town Map, desça uma caçada abaixo de ${rota}. Nesta conta o time precisa matar tudo de um golpe.`);
      const lista = melhorRota(e);
      if (lista.length < 3) {
        const ja = lista.map((x) => x.rota).join(', ');
        p(`Comparar caçadas: anote os abates de cada caçada. ${ja ? `Já testou: ${ja}. ` : ''}Faltam ${3 - lista.length} caçada(s) diferente(s) para saber a melhor.`);
      } else if (e.resultado === 'folga' && e.umGolpe) {
        p(`A caçada com mais abates até agora é ${lista[0].rota} (média ${lista[0].media} por caçada). Deixe o time lá.`);
      }
      if (e.resultado === 'folga' && e.umGolpe && ins < 8) p(ginasio('Ginásio só se precisar para liberar caçada nova. '));
    }

    if (k === 2) {
      if (!e.temGrama) p('Capture um Oddish ou Bellsprout para vencer a Misty.');
      if (!e.evento) {
        if (e.ficar === 'ficar') p('Vai ficar no computador: leve o time para o mato alto de uma cidade (shiny 1 em 1.300) e deixe a aba aberta.');
        else if (e.teste === 'sim') p('Vai sair: deixe no mato alto da cidade, que vale com o jogo fechado.');
        else if (e.teste === 'nao') p(`Vai sair: deixe numa rota normal que o time vença com folga (ex.: ${rota}).`);
        else p('Teste desta vez: deixe no mato alto e feche o jogo. Na próxima visita veja no resumo se ele continuou caçando lá, e marque a resposta acima.');
      }
      if (e.resultado === 'perdeu') p(`O time está perdendo: desça de rota ou volte para uma cidade mais fácil.`);
      if (e.resultado === 'folga' && ins < 8) p(ginasio('Quando quiser avançar, próximo ginásio: '));
    }

    if (k === 3) {
      if (!e.temPidgey) p('Capture um Pidgey na Rota 1.');
      if (!e.temGrama) p('Capture Pikachu (Viridian Forest) ou Oddish/Bellsprout. Squirtle sozinho sofre contra a Misty.');
      if (!e.precos) p('Abra o Mercado e anote os preços de hoje: shiny, Tier A, Tier S e casas. Não venda nada barato.');
      if (e.resultado === 'perdeu') p(`No Town Map, desça uma caçada abaixo de ${rota}. Esta conta precisa vencer sem atenção.`);
      const lista = melhorRota(e);
      if (lista.length < 3) {
        const ja = lista.map((x) => x.rota).join(', ');
        p(`Comparar caçadas: anote o PokeGold de cada caçada. ${ja ? `Já testou: ${ja}. ` : ''}Na próxima, deixe numa caçada diferente. Faltam ${3 - lista.length}.`);
      } else if (e.resultado !== 'perdeu') {
        p(`A caçada que mais dá PokeGold até agora é ${lista[0].rota} (média ${lista[0].media} por caçada). Deixe o time lá.`);
      }
      const gold = num(e.gold);
      if (gold != null) {
        if (gold >= 250000) p(`Você tem ${gold.toLocaleString('pt-BR')} de PokeGold: dá para 1 bilhete do Safari (250 mil = 30 capturas de espécies diferentes, sem XP). Chave de Casa (50 mil) só depois de saber quanto vale uma casa rara.`);
        else p(`Guarde o PokeGold. Faltam ${(250000 - gold).toLocaleString('pt-BR')} para o bilhete do Safari. Não gaste em outra coisa.`);
      }
      if (e.resultado === 'folga' && ins < 8) p(ginasio('Quando quiser avançar, próximo ginásio: '));
    }

    if (!e.resultado) p('Escolha acima como foi a caçada para eu dizer se é para subir, ficar ou descer de rota.');
    p(`Por último: confira que o time está caçando e pode fechar. ${ctx.proxima ? `Próxima visita às ${ctx.proxima}.` : ''}`);
    return passos;
  }

  window.Assistente = { CAMPOS, calcular, registrar, hoje };
})();
