// PokeHunt 4 Telas - apenas um visualizador.
// Nao automatiza nada, nao injeta scripts no site e nao altera user agent.
// Cada painel usa uma "partition" persistente propria, entao cada um guarda
// os cookies/login de uma conta diferente.
const { app, BrowserWindow, ipcMain, Menu, shell, Notification, net } = require('electron');
const { spawn } = require('child_process');
const atualizador = require('./atualizador');
const sessoes = require('./sessoes');
const path = require('path');
const fs = require('fs');

const SITE = 'https://pokehunt.com.br/';

// As 4 telas continuam carregando com a janela minimizada, atras de outra
// (Alt+Tab) ou sem foco: desliga as pausas do Chromium para segundo plano.
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion,IntensiveWakeUpThrottling');

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

const configPath = () => path.join(app.getPath('userData'), 'config.json');

function readConfig() {
  const padrao = {
    paineis: [1, 2, 3, 4].map((n) => ({ nome: `Conta ${n}`, zoom: 0.8, mudo: true })),
    janela: { width: 1400, height: 900, maximized: true },
  };
  try {
    const salvo = JSON.parse(fs.readFileSync(configPath(), 'utf8'));
    return { ...padrao, ...salvo };
  } catch {
    return padrao;
  }
}

function writeConfig(cfg) {
  try {
    fs.mkdirSync(path.dirname(configPath()), { recursive: true });
    fs.writeFileSync(configPath(), JSON.stringify(cfg, null, 2));
  } catch (e) {
    console.error('Nao consegui salvar config', e);
  }
}

let config;
let win;

function createWindow() {
  const j = config.janela || {};
  win = new BrowserWindow({
    width: j.width || 1400,
    height: j.height || 900,
    x: j.x,
    y: j.y,
    minWidth: 800,
    minHeight: 500,
    title: 'PokeHunt 4 Telas',
    backgroundColor: '#1b1d23',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      backgroundThrottling: false,
    },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => {
    if (j.maximized) win.maximize();
    win.show();
  });

  const salvarJanela = () => {
    if (!win || win.isDestroyed()) return;
    const maximized = win.isMaximized();
    const b = maximized ? (config.janela || {}) : win.getBounds();
    config.janela = { x: b.x, y: b.y, width: b.width, height: b.height, maximized };
    writeConfig(config);
  };
  win.on('close', salvarJanela);
  win.on('focus', () => win.flashFrame(false));
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

// Janelas que o proprio site abrir (ex.: pagamento) abrem numa janela normal
// usando a MESMA sessao do painel, para continuar logado na conta certa.
// Os 4 paineis nunca sao pausados, mesmo cobertos ou com a janela minimizada.
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (_ev, prefs) => { prefs.backgroundThrottling = false; });
});

app.on('web-contents-created', (_e, wc) => {
  // Atalho F2 (mostrar/esconder guia) funciona mesmo com o clique dentro do
  // jogo. So olha se a tecla e F2; nao le nem muda nada da pagina.
  wc.on('before-input-event', (ev, input) => {
    if (input.type === 'keyDown' && input.key === 'F2' && win && !win.isDestroyed()) {
      ev.preventDefault();
      win.webContents.send('atalho', 'F2');
    }
  });
  if (wc.getType() !== 'webview') return;
  wc.setWindowOpenHandler(({ url }) => {
    if (!/^https?:/i.test(url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        autoHideMenuBar: true,
        webPreferences: { session: wc.session },
      },
    };
  });
});

// Guia de estrategia: texto e checklists do proprio programa. Nao le nem
// mexe no jogo; so guarda o que o Gabriel marca e escreve.
ipcMain.handle('guia:get', () => config.guia || null);
ipcMain.handle('guia:set', (_e, guia) => {
  config.guia = guia;
  writeConfig(config);
});
// Lembrete de visita: notificacao do Windows + icone piscando na barra.
ipcMain.handle('lembrete:avisar', (_e, texto) => {
  try {
    if (Notification.isSupported()) {
      const n = new Notification({ title: 'PokeHunt 4 Telas', body: texto });
      n.on('click', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
      n.show();
    }
  } catch (e) { console.error(e); }
  if (win && !win.isDestroyed() && !win.isFocused()) win.flashFrame(true);
});

ipcMain.handle('config:get', () => ({ site: SITE, paineis: config.paineis }));
ipcMain.handle('config:setPainel', (_e, i, dados) => {
  if (i >= 0 && i < config.paineis.length) {
    config.paineis[i] = { ...config.paineis[i], ...dados };
    writeConfig(config);
  }
});

if (process.platform === 'win32') app.setAppUserModelId('br.pokehunt.quatrotelas');

// ---- Atualizacao automatica do programa ----
let atualizacao = null; // { versao, arquivo }
let instalando = false;

function avisarTela(dados) {
  if (win && !win.isDestroyed()) win.webContents.send('atualizacao', dados);
}

async function verificarAtualizacao() {
  if (!app.isPackaged || process.platform !== 'win32' || atualizacao) return;
  try {
    const info = await atualizador.procurar({ versaoAtual: app.getVersion(), fetchFn: net.fetch });
    if (!info) return;
    avisarTela({ estado: 'baixando', versao: info.versao });
    const arquivo = await atualizador.baixar(info, net.fetch);
    atualizacao = { versao: info.versao, arquivo };
    avisarTela({ estado: 'pronta', versao: info.versao });
  } catch (e) {
    console.error('Atualizacao falhou', e);
    avisarTela({ estado: 'erro' });
  }
}

function instalarAtualizacao(reabrir) {
  if (!atualizacao || instalando) return false;
  instalando = true;
  const args = ['/S'];
  if (reabrir) args.push('/REABRIR');
  spawn(atualizacao.arquivo, args, { detached: true, stdio: 'ignore' }).unref();
  return true;
}

ipcMain.handle('app:versao', () => app.getVersion());
ipcMain.handle('atualizacao:estado', () => (atualizacao ? { estado: 'pronta', versao: atualizacao.versao } : null));
ipcMain.handle('atualizacao:agora', () => {
  if (instalarAtualizacao(true)) app.quit();
});
// Se fechar o programa com uma versao nova ja baixada, ela instala sozinha.
app.on('will-quit', () => instalarAtualizacao(false));

app.whenReady().then(() => {
  sessoes.iniciar();
  config = readConfig();
  createWindow();
  win.webContents.once('did-finish-load', () => setTimeout(verificarAtualizacao, 5000));
  setInterval(verificarAtualizacao, 4 * 60 * 60 * 1000);
});

app.on('window-all-closed', () => app.quit());
