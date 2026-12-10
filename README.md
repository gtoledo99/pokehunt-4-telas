# PokeHunt 4 Telas

Programa para Windows que mostra 4 contas do PokeHunt lado a lado, cada uma com o próprio login.
É só um visualizador: não clica, não lê a página e não joga sozinho.

## Baixar
Pegue o `PokeHunt-4-Telas-Instalador.exe` na [última versão](../../releases/latest).
Depois de instalado, o programa se atualiza sozinho com as versões publicadas aqui.

## Publicar uma versão nova
1. Suba `version` no `package.json`.
2. `npm install`, `npx electron-builder --win dir --x64`, `cd installer && makensis -DVERSAO=x.y.z instalador.nsi`.
3. Envie para o main: quando a versão do package.json muda, o GitHub Actions monta o instalador e publica a release `vX.Y.Z` sozinho.
