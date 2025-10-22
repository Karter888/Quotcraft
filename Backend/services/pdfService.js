const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const handlebars = require('handlebars');

async function generatePdfFromHtml(html, pdfOptions = {}) {
  const browser = await puppeteer.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const buffer = await page.pdf(Object.assign({
      format: 'A4',
      printBackground: true,
    }, pdfOptions));
    return buffer;
  } finally {
    await browser.close();
  }
}

// New helper: compile a template and produce PDF buffer + filename
async function generatePDF(type, data = {}) {
  // type -> 'quotation' or 'invoice' (maps to templates/<type>Template.hbs)
  const tplName = `${type}Template.hbs`;
  const tplPath = path.join(__dirname, '..', 'templates', tplName);
  if (!fs.existsSync(tplPath)) {
    throw new Error(`Template not found: ${tplPath}`);
  }

  const source = fs.readFileSync(tplPath, 'utf8');

  // Register small helpers if not already
  if (!handlebars.helpers.formatMoney) {
    handlebars.registerHelper('formatMoney', (value) => {
      const n = Number(value || 0);
      return n.toFixed(2);
    });
  }

  const template = handlebars.compile(source);
  const html = template(data);

  const buffer = await generatePdfFromHtml(html);

  const idPart = data.invoiceId || data.invoice_id || data.id || Date.now();
  const filename = `${type}-${idPart}.pdf`;

  return { buffer, filename };
}

module.exports = {
  generatePdfFromHtml,
  generatePDF,
};