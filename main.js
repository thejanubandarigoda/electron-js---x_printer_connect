const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const { PosPrinter } = require('electron-pos-printer');

let mainWindow;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

// List available printers to the renderer for troubleshooting
ipcMain.handle('get-printers', async (event) => {
  try {
    const printers = await event.sender.getPrintersAsync();
    return { success: true, printers };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// Simple text-only test print to validate connectivity and permissions
ipcMain.handle('print-test', async (_event, printerName) => {
  try {
    const options = {
      preview: false,
      margin: '0 0 0 0',
      copies: 1,
      silent: true,
      pageSize: '80mm'
    };
    if (typeof printerName === 'string' && printerName.trim()) {
      options.printerName = printerName.trim();
    }

    const data = [
      { type: 'text', value: 'Test Print - Sonata Communication', style: { textAlign: 'center', fontSize: '18px', fontWeight: '700' } },
      { type: 'text', value: new Date().toLocaleString(), style: { textAlign: 'center', marginTop: '6px' } }
    ];

    await PosPrinter.print(data, options);
    return { success: true };
  } catch (error) {
    return { success: false, message: `Test print failed: ${error.message}` };
  }
});

ipcMain.handle('print-bill', async (_event, billData) => {
  try {
    const formatCurrency = (amount) => `Rs. ${Number(amount).toFixed(2)}`;
    // If a specific template is requested, build using that layout
    if (billData && billData.template === 'invoice1') {
      const data = buildInvoiceTemplateOne(billData, formatCurrency);
      const options = buildPrinterOptions(billData);
      await PosPrinter.print(data, options);
      return { success: true, message: 'Bill printed successfully' };
    }

    // Default simple layout
    const data = [
      {
        type: 'image',
        path: path.join(__dirname, 'logo', 'Bill logo.jpg'),
        position: 'center',
        width: '160px',
        height: '160px'
      },
      {
        type: 'text',
        value: 'Sonata Communication',
        style: { fontWeight: '700', textAlign: 'center', fontSize: '24px' }
      },
      {
        type: 'text',
        value: 'No. 123, Galle Road, Colombo 03',
        style: { textAlign: 'center' }
      },
      {
        type: 'text',
        value: '011-2223334',
        style: { textAlign: 'center', marginBottom: '10px' }
      },
      {
        type: 'text',
        value: `Bill No: ${billData.billNo}`,
        style: { textAlign: 'left' }
      },
      {
        type: 'text',
        value: `Date: ${new Date().toLocaleString()}`,
        style: { textAlign: 'left', marginBottom: '10px' }
      },
      {
        type: 'table',
        tableHeader: ['Item', 'QTY', 'Price', 'Total'],
        tableBody: billData.items.map((item) => [
          item.name,
          String(item.qty),
          formatCurrency(item.price),
          formatCurrency(item.qty * item.price)
        ]),
        tableFooter: ['Sub Total', '', '', formatCurrency(billData.subTotal)],
        styles: {
          border: '1px solid #ddd',
          tableHeader: { fontWeight: 'bold' }
        }
      },
      {
        type: 'text',
        value: `Grand Total: ${formatCurrency(billData.grandTotal)}`,
        style: { fontWeight: '700', textAlign: 'right', fontSize: '20px', marginTop: '10px' }
      },
      {
        type: 'text',
        value: 'Thank You, Come Again!',
        style: { textAlign: 'center', fontStyle: 'italic', marginTop: '15px' }
      }
    ];

    const options = buildPrinterOptions(billData);

    await PosPrinter.print(data, options);
    return { success: true, message: 'Bill printed successfully' };
  } catch (error) {
    return { success: false, message: `Failed to print bill: ${error.message}` };
  }
});

function buildPrinterOptions(billData) {
  const options = {
    preview: false,
    margin: '0 0 0 0',
    copies: 1,
    silent: true,
    pageSize: '80mm'
  };
  const uiPrinter = billData && typeof billData.__printerName === 'string' ? billData.__printerName.trim() : '';
  const explicitPrinter = billData && typeof billData.printerName === 'string' ? billData.printerName.trim() : '';
  const chosenPrinter = explicitPrinter || uiPrinter;
  if (chosenPrinter) options.printerName = chosenPrinter;
  return options;
}

function buildInvoiceTemplateOne(bill, formatCurrency) {
  const line = '------------------------------------------------';
  const thick = '================================================';
  const small = (v) => ({ type: 'text', value: v, style: { textAlign: 'center', fontSize: '12px' } });
  const left = (v) => ({ type: 'text', value: v, style: { textAlign: 'left', fontSize: '12px' } });
  const right = (v) => ({ type: 'text', value: v, style: { textAlign: 'right', fontSize: '12px' } });

  return [
    // Header Section
    { type: 'text', value: 'Sales Invoice', style: { textAlign: 'center', fontSize: '14px' } },
    { type: 'text', value: bill.shopName || 'Manan Agency', style: { textAlign: 'center', fontSize: '18px', fontWeight: '700' } },
    { type: 'text', value: bill.shopAddressLine1 || 'A/12, Shrenik Park, Opp. Jain Temple, Akota,', style: { textAlign: 'center' } },
    { type: 'text', value: bill.shopAddressLine2 || 'Vadodara, Ph. 9727955514', style: { textAlign: 'center' } },
    { type: 'text', value: bill.shopEmail || 'E Mail : softwareketan@gmail.com', style: { textAlign: 'center' } },
    { type: 'text', value: `GSTIN = ${bill.shopGST || '24AKPPP1343N1ZR'}`, style: { textAlign: 'center' } },
    small(line),

    // Bill Info
    {
      type: 'table',
      tableHeader: ['Bill No.:', bill.billNo || '17', 'Date:', bill.date || new Date().toLocaleDateString()],
      tableBody: [['Time:', bill.time || new Date().toLocaleTimeString(), '', '']],
      styles: { fontSize: '12px' }
    },
    small(line),

    // Customer
    left(`To, ${bill.customerName || 'Mamta Kulkarni'}`),
    left(bill.customerAddress1 || 'Add Line 1, Ass Line 2, City name, Ph: 9898989898'),
    left(`GSTIN : ${bill.customerGST || 'test gstin'}`),
    small(line),

    // Item Table
    {
      type: 'table',
      tableHeader: ['Sr.', 'Description', 'Qty', 'Rate', 'Amount'],
      tableBody: (bill.items || []).map((it, idx) => [
        String(idx + 1),
        it.name,
        String(it.qty),
        formatCurrency(it.price),
        formatCurrency(it.qty * it.price)
      ]),
      styles: { fontSize: '12px' }
    },
    small(line),

    // Totals
    left(`Total Qty                  ${bill.totalQty || (bill.items || []).reduce((a, b) => a + (b.qty || 0), 0)}`),
    right(`Item Discount Inclusive   ${formatCurrency(bill.itemsDiscount || 571.43)}`),
    right(`Gross Amount After Discount   ${formatCurrency(bill.grossAfterDiscount || 7900)}`),
    right(`Bill Discount                 ${formatCurrency(bill.billDiscount || 790)}`),
    { type: 'text', value: 'Net Amount', style: { textAlign: 'left', fontWeight: '700', fontSize: '16px', marginTop: '6px' } },
    { type: 'text', value: formatCurrency(bill.netAmount || 7110), style: { textAlign: 'right', fontWeight: '700', fontSize: '22px', marginTop: '-18px' } },
    small(thick),

    // Amount in words
    { type: 'text', value: bill.amountInWords || 'Rupee Seven Thousand One Hundred Ten Only', style: { textAlign: 'left', fontStyle: 'italic' } },

    // Payment Info
    left('Tender Details.'),
    small(line),
    left(`Advance Amount      ${formatCurrency(bill.advanceAmount || 7110)}`),
    left(`Balance Amount      ${formatCurrency(bill.balanceAmount || 0)}`),
    small(line),
    left(bill.paymentBreakdown || 'Cash: 7,110.00; Credit Card: 0.00; Card Bank: 0.00; Wallet: 0.00; Cheque: 0.00'),
    small(line),

    // Footer
    { type: 'text', value: 'Have a Nice Day', style: { textAlign: 'center', marginTop: '6px' } },
    { type: 'text', value: 'Thanks for your Kind Visit', style: { textAlign: 'center' } },
    { type: 'text', value: 'DETAILS OF GST TAX', style: { textAlign: 'center', fontWeight: '700', marginTop: '6px' } },
    {
      type: 'table',
      tableHeader: ['Taxable', 'CSGST %', 'CSGST Amt', 'SSGST %', 'SSGST Amt'],
      tableBody: bill.taxRows || [[formatCurrency(7252.85), '2.5%', formatCurrency(188.09), '2.5%', formatCurrency(188.09)]],
      styles: { fontSize: '11px' }
    },
    small(line)
  ];
}

 

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

