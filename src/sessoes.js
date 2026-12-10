// Cuida para os logins das 4 contas nao se perderem. So mexe nos dados que o
// proprio programa guarda (cookies e armazenamento de cada painel); nao le o
// conteudo das paginas e nao interfere no trafego do jogo.
//  - Cookies de sessao (sem validade) do PokeHunt viram cookies de 30 dias,
//    para o login sobreviver se o programa fechar ou for derrubado.
//  - Grava cookies e armazenamento no disco a cada minuto e ao fechar.
//  - Anota num diagnostico.log (sem valores de cookie) quando um cookie de
//    login some, quando uma tela trava e quando uma tela vai para o login.
const { app, session } = require('electron');
const fs = require('fs');
const path = require('path');

const DIAS = 30;
const ehDoJogo = (dominio) => /(^|\.)pokehunt\.com\.br$/i.test(String(dominio || '').replace(/^\./, ''));

function logPath() { return path.join(app.getPath('userData'), 'diagnostico.log'); }
function anotar(texto) {
  try {
    const p = logPath();
    if (fs.existsSync(p) && fs.statSync(p).size > 300 * 1024) fs.renameSync(p, p + '.antigo');
    fs.appendFileSync(p, `${new Date().toISOString()} ${texto}\n`);
  } catch { /* sem log, sem problema */ }
}

function tornarPersistente(ses, c) {
  const host = c.domain.replace(/^\./, '');
  const detalhes = {
    url: `https://${host}${c.path || '/'}`,
    name: c.name,
    value: c.value,
    path: c.path,
    secure: c.secure,
    httpOnly: c.httpOnly,
    expirationDate: Math.floor(Date.now() / 1000) + DIAS * 24 * 3600,
  };
  if (!c.hostOnly) detalhes.domain = c.domain;
  if (c.sameSite && c.sameSite !== 'unspecified') detalhes.sameSite = c.sameSite;
  return ses.cookies.set(detalhes).catch((e) => anotar(`erro ao guardar cookie ${c.name}: ${e.message}`));
}

function cuidarDaConta(n) {
  const ses = session.fromPartition(`persist:conta${n}`);
  ses.cookies.on('changed', (_e, c, causa, removido) => {
    if (!ehDoJogo(c.domain)) return;
    if (removido) {
      if (causa !== 'overwrite') anotar(`conta${n}: cookie ${c.name} removido (${causa})`);
      return;
    }
    if (c.session) tornarPersistente(ses, c);
  });
  // Cookies de sessao que ja existiam antes desta versao.
  ses.cookies.get({}).then((lista) => lista
    .filter((c) => c.session && ehDoJogo(c.domain))
    .forEach((c) => tornarPersistente(ses, c))).catch(() => {});
  return ses;
}

function gravar(sessoes) {
  for (const ses of sessoes) {
    ses.cookies.flushStore().catch(() => {});
    try { ses.flushStorageData(); } catch { /* ok */ }
  }
}

function iniciar() {
  const sessoes = [1, 2, 3, 4].map(cuidarDaConta);
  setInterval(() => gravar(sessoes), 60 * 1000);
  app.on('before-quit', () => gravar(sessoes));
  anotar(`programa aberto (versao ${app.getVersion()})`);

  app.on('web-contents-created', (_e, wc) => {
    if (wc.getType() !== 'webview') return;
    const qual = () => {
      const p = wc.session && wc.session.storagePath ? path.basename(wc.session.storagePath) : '?';
      return p;
    };
    wc.on('render-process-gone', (_ev, d) => {
      anotar(`tela ${qual()} travou (${d.reason}, codigo ${d.exitCode}); recarregando`);
      setTimeout(() => { if (!wc.isDestroyed()) wc.reload(); }, 1500);
    });
    wc.on('unresponsive', () => anotar(`tela ${qual()} parou de responder`));
    wc.on('did-navigate', (_ev, url) => {
      try {
        const u = new URL(url);
        if (ehDoJogo(u.hostname) && /login|entrar|signin|auth/i.test(u.pathname)) {
          anotar(`tela ${qual()} foi para a tela de login (${u.pathname})`);
        }
      } catch { /* ok */ }
    });
  });
}

module.exports = { iniciar, anotar, logPath };
