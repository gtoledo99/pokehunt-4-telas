const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('telas', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  getGuia: () => ipcRenderer.invoke('guia:get'),
  setGuia: (g) => ipcRenderer.invoke('guia:set', g),
  avisar: (texto) => ipcRenderer.invoke('lembrete:avisar', texto),
  versao: () => ipcRenderer.invoke('app:versao'),
  estadoAtualizacao: () => ipcRenderer.invoke('atualizacao:estado'),
  atualizarAgora: () => ipcRenderer.invoke('atualizacao:agora'),
  aoAtualizar: (fn) => ipcRenderer.on('atualizacao', (_e, d) => fn(d)),
  aoAtalho: (fn) => ipcRenderer.on('atalho', (_e, t) => fn(t)),
  setPainel: (i, dados) => ipcRenderer.invoke('config:setPainel', i, dados),
});
