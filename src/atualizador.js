// Atualizacao automatica do PROGRAMA (nao tem nada a ver com o jogo).
// Pergunta ao GitHub se existe versao nova em
// github.com/gtoledo99/pokehunt-4-telas/releases, baixa o instalador,
// confere o SHA-256 informado pelo GitHub e instala em silencio quando o
// programa fecha (ou na hora, se o Gabriel clicar em "Atualizar agora").
// Os logins ficam no AppData\Roaming e nao sao tocados pelo instalador.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const REPO = 'gtoledo99/pokehunt-4-telas';
const ASSET = 'PokeHunt-4-Telas-Instalador.exe';

function maior(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

// fetchFn: fetch do Electron (net.fetch) ou o fetch do Node (testes).
async function procurar({ versaoAtual, fetchFn, repo = REPO }) {
  const r = await fetchFn(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'PokeHunt-4-Telas' },
  });
  if (!r.ok) return null; // sem internet, repo ainda nao existe, etc.
  const rel = await r.json();
  if (!rel || rel.draft || rel.prerelease || !maior(rel.tag_name, versaoAtual)) return null;
  const a = (rel.assets || []).find((x) => x.name === ASSET);
  if (!a) return null;
  let sha256 = /^sha256:[0-9a-f]{64}$/.test(a.digest || '') ? a.digest.slice(7) : null;
  if (!sha256) {
    // reserva: arquivo .sha256 publicado junto com o instalador
    const s = (rel.assets || []).find((x) => x.name === ASSET + '.sha256');
    if (!s) return null;
    const rs = await fetchFn(s.browser_download_url, { headers: { 'User-Agent': 'PokeHunt-4-Telas' } });
    const m = rs.ok && (await rs.text()).match(/[0-9a-f]{64}/i);
    if (!m) return null;
    sha256 = m[0].toLowerCase();
  }
  return {
    versao: String(rel.tag_name).replace(/^v/, ''),
    url: a.browser_download_url,
    sha256,
    tamanho: a.size,
  };
}

async function baixar(info, fetchFn, pasta = path.join(os.tmpdir(), 'pokehunt-4-telas-update')) {
  if (!/^https:\/\/github\.com\//.test(info.url)) throw new Error('endereco inesperado');
  fs.mkdirSync(pasta, { recursive: true });
  const destino = path.join(pasta, `Instalador-${info.versao}.exe`);
  if (fs.existsSync(destino) && hash(destino) === info.sha256) return destino;
  const r = await fetchFn(info.url, { headers: { 'User-Agent': 'PokeHunt-4-Telas' } });
  if (!r.ok) throw new Error(`download falhou: ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const h = crypto.createHash('sha256').update(buf).digest('hex');
  if (h !== info.sha256) throw new Error('arquivo baixado nao confere com o GitHub');
  fs.writeFileSync(destino + '.part', buf);
  fs.renameSync(destino + '.part', destino);
  return destino;
}

function hash(arq) {
  return crypto.createHash('sha256').update(fs.readFileSync(arq)).digest('hex');
}

module.exports = { procurar, baixar, maior, REPO, ASSET };
