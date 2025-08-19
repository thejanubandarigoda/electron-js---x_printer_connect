window.addEventListener('DOMContentLoaded', () => {
  const printBtn = document.getElementById('printBillBtn');
  const printTestBtn = document.getElementById('printTestBtn');
  const printSampleBtn = document.getElementById('printSampleBtn');
  const printerNameInput = document.getElementById('printerName');
  const payloadEl = document.getElementById('payload');
  const statusEl = document.getElementById('status');
  const refreshPrintersBtn = document.getElementById('refreshPrinters');
  const printersEl = document.getElementById('printers');

  const billDataForPrint = {
    billNo: 'INV-00123',
    items: [
      { name: 'Item A', qty: 2, price: 150.0 },
      { name: 'Item B', qty: 1, price: 400.0 },
      { name: 'Item C', qty: 5, price: 50.0 }
    ],
    subTotal: 950.0,
    grandTotal: 950.0
  };

  payloadEl.textContent = JSON.stringify(billDataForPrint, null, 2);

  const renderPrinters = (printers) => {
    if (!Array.isArray(printers) || printers.length === 0) {
      printersEl.textContent = 'No printers found.';
      return;
    }
    printersEl.innerHTML = '<strong>Detected Printers</strong><br/>' +
      printers.map(p => `${p.name}${p.isDefault ? ' (default)' : ''}`).join('<br/>');
  };

  const refreshPrinters = async () => {
    printersEl.textContent = 'Loading printers...';
    const result = await window.electronAPI.getPrinters();
    if (result.success) {
      renderPrinters(result.printers || []);
      const def = (result.printers || []).find(p => p.isDefault);
      if (def && !printerNameInput.value) printerNameInput.value = def.name;
    } else {
      printersEl.textContent = `Error: ${result.message}`;
    }
  };

  refreshPrintersBtn.addEventListener('click', refreshPrinters);
  refreshPrinters();

  printBtn.addEventListener('click', async () => {
    statusEl.textContent = 'Sending bill data to main process...';

    try {
      // Allow optional override of printer name by sending along with bill data
      const result = await window.electronAPI.printBill({
        ...billDataForPrint,
        __printerName: printerNameInput.value.trim()
      });

      if (result.success) {
        statusEl.textContent = 'Bill printed successfully';
        alert('Bill එක සාර්ථකව Print විය!');
      } else {
        statusEl.textContent = `Print failed: ${result.message}`;
        alert(`Print කිරීම අසාර්ථකයි: ${result.message}`);
      }
    } catch (error) {
      console.error('Error calling printBill:', error);
      statusEl.textContent = 'Error sending print request';
      alert('Print කිරීමේදී දෝෂයක් ඇතිවිය.');
    }
  });

  printTestBtn.addEventListener('click', async () => {
    statusEl.textContent = 'Sending test print...';
    try {
      const result = await window.electronAPI.printTest(printerNameInput.value.trim());
      if (result.success) {
        statusEl.textContent = 'Test print sent.';
        alert('Test print sent successfully.');
      } else {
        statusEl.textContent = `Test print failed: ${result.message}`;
        alert(`Test print failed: ${result.message}`);
      }
    } catch (e) {
      statusEl.textContent = 'Test print error.';
      alert('Test print error.');
    }
  });

  printSampleBtn.addEventListener('click', async () => {
    statusEl.textContent = 'Sending sample invoice...';
    const sample = {
      template: 'invoice1',
      __printerName: printerNameInput.value.trim(),
      shopName: 'Manan Agency',
      shopAddressLine1: 'A/12, Shrenik Park, Opp. Jain Temple, Akota,',
      shopAddressLine2: 'Vadodara, Ph. 9727955514',
      shopEmail: 'E Mail : softwareketan@gmail.com',
      shopGST: '24AKPPP1343N1ZR',
      billNo: '17',
      date: new Date().toLocaleDateString(),
      time: new Date().toLocaleTimeString(),
      customerName: 'Mamta Kulkarni',
      customerAddress1: 'Add Line 1, Ass Line 2, City name, Ph : 9898989898',
      customerGST: 'test gstin',
      items: [
        { name: 'Product B', qty: 10, price: 250 },
        { name: 'Product Name A', qty: 1, price: 1200 },
        { name: 'Product C', qty: 10, price: 450 }
      ],
      itemsDiscount: 571.43,
      grossAfterDiscount: 7900,
      billDiscount: 790,
      netAmount: 7110,
      advanceAmount: 7110,
      balanceAmount: 0,
      taxRows: [[ 'Rs. 7,252.85', '2.5%', 'Rs. 188.09', '2.5%', 'Rs. 188.09' ]]
    };

    try {
      const result = await window.electronAPI.printBill(sample);
      if (result.success) {
        statusEl.textContent = 'Sample invoice sent.';
        alert('Sample invoice sent to printer.');
      } else {
        statusEl.textContent = `Sample invoice failed: ${result.message}`;
        alert(`Sample invoice failed: ${result.message}`);
      }
    } catch (e) {
      statusEl.textContent = 'Sample invoice error.';
      alert('Sample invoice error.');
    }
  });
});

