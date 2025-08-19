const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  printBill: (billData) => ipcRenderer.invoke('print-bill', billData),
  getPrinters: () => ipcRenderer.invoke('get-printers'),
  printTest: (printerName) => ipcRenderer.invoke('print-test', printerName)
});

