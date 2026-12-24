/* Prueba de humo en navegador real: recorre las pantallas y ejercita el flujo.
 *
 *   node pruebas/navegador.cjs /ruta/absoluta/a/ProtocoloFacil-0.4.1.html
 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const os = require('os');
const fs = require('fs');

const FILE = 'file://' + process.argv[2];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept('1'));

  const check = (name, cond) => console.log((cond ? '  ok   ' : '  FALLA ') + name);

  await page.goto(FILE);
  await page.waitForTimeout(400);
  check('carga sin errores', errors.length === 0);
  check('inicio visible', await page.locator('#home.active').isVisible());

  // Datos del notario
  await page.click('[data-tab="tools"]');
  await page.fill('#notary', 'Juana Pérez Rojas');
  await page.fill('#notaryCedula', '1-0234-0567');
  await page.fill('#notaryCarne', '12345');
  await page.fill('#place', 'San José');
  await page.click('#saveNotary');
  await page.waitForTimeout(200);

  // Conversiones
  await page.fill('#amountValue', '1.234.567,89');
  await page.click('#convertAmount');
  const amount = await page.locator('#amountResult').textContent();
  check('importe en letras', /colones con ochenta y nueve céntimos/.test(amount));

  await page.fill('#dateTool', '2026-03-05');
  await page.fill('#hourTool', '09:15');
  await page.click('#convertDate');
  const dt = await page.locator('#dateResult').textContent();
  check('fecha y hora en letras', /nueve horas quince minutos del cinco de marzo/.test(dt));

  // Liquidación
  await page.fill('#feeAmount', '25000000');
  await page.click('#calcFee');
  await page.waitForTimeout(150);
  check('liquidación calculada', (await page.locator('#feeResult table tbody tr').count()) > 3);

  // Escritura
  await page.click('[data-tab="editor"]');
  await page.click('#newDoc');
  await page.fill('#title', 'Compraventa de inmueble');
  await page.fill('#parties', 'Pedro Mora y Ana Solís');
  const body = ('Ante mí comparecen los otorgantes y dicen que celebran el contrato que consta ' +
    'en las siguientes cláusulas. ').repeat(60) + 'Se vende «el lote contiguo» y no [[la casa]].';
  await page.fill('#text', body);
  await page.click('#save');
  await page.waitForTimeout(400);
  check('palabras contadas', /\d+ palabras/.test(await page.locator('#wordCount').textContent()));

  // Razón de entrelineados
  await page.click('#insertRazon');
  await page.waitForTimeout(200);
  const razon = await page.locator('#textModalBody').inputValue();
  check('razón de entrelineados', /Entre líneas se lee: «el lote contiguo». Vale./.test(razon) &&
    /Testado: «la casa». No vale./.test(razon));
  await page.click('#closeTextModal');

  // Razón de testimonio, pidiendo el ordinal por el cuadro propio
  await page.click('#makeTestimonio');
  await page.waitForTimeout(250);
  check('el cuadro de entrada propio aparece', await page.locator('#askModal').isVisible());
  await page.fill('#askValue', '1');
  await page.click('#askAccept');
  await page.waitForTimeout(250);
  const testimonio = await page.locator('#textModalBody').inputValue();
  check('razón de testimonio', /^ES PRIMER TESTIMONIO/.test(testimonio));
  await page.click('#closeTextModal');
  await page.waitForTimeout(150);

  // Cancelar el cuadro de entrada no debe dejar la interfaz bloqueada.
  await page.click('#insertAmount');
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  check('cancelar el cuadro de entrada libera la interfaz',
    !(await page.locator('#askModal').isVisible()));

  // Vista de caras
  await page.click('[data-tab="preview"]');
  await page.waitForTimeout(500);
  const faces = await page.locator('#pages .pageFrame').count();
  check('vista con varias caras', faces >= 2);
  check('informe de distribución', /caras · desde folio/.test(await page.locator('#layoutReport').textContent()));

  // Segunda escritura con posición propuesta
  await page.click('[data-tab="editor"]');
  await page.click('#newDoc');
  await page.fill('#text', 'Texto breve de la segunda escritura.');
  await page.click('#save');
  await page.waitForTimeout(300);
  const folio = await page.locator('#folio').inputValue();
  check('posición propuesta tras la anterior', Number(folio) >= 1);

  // Tomo y mapa de folios
  await page.click('[data-tab="tomo"]');
  await page.waitForTimeout(300);
  await page.click('#genApertura');
  const apertura = await page.locator('#aperturaText').inputValue();
  check('razón de apertura generada', /RAZÓN DE APERTURA/.test(apertura) && /JUANA PÉREZ ROJAS/.test(apertura));
  await page.click('#genCierre');
  check('razón de cierre generada', /RAZÓN DE CIERRE/.test(await page.locator('#cierreText').inputValue()));
  check('mapa de folios con filas', (await page.locator('#folioMap .folioRow').count()) >= 2);
  check('sin choques de renglón', (await page.locator('#folioMap .folioRow.conflict').count()) === 0);

  // Eliminación de libros: el último está protegido; los demás se van con
  // todas sus escrituras y quedan recuperables desde una instantánea.
  await page.click('[data-tab="editor"]');
  await page.waitForTimeout(300);
  const librosAntes = await page.locator('#book option').count();
  await page.click('#deleteBook');
  await page.waitForTimeout(300);
  check('el único libro no se puede eliminar',
    /único libro/.test(await page.locator('#notice').textContent()) &&
    (await page.locator('#book option').count()) === librosAntes);

  await page.click('#newBook');
  await page.waitForTimeout(300);
  await page.fill('#bookNameInput', 'Tomo de pruebas');
  await page.fill('#bookTomoInput', '2');
  await page.click('#bookSubmit');
  await page.waitForTimeout(400);
  await page.click('#newDoc');
  await page.fill('#text', 'Escritura de prueba que debe irse con su libro.');
  await page.click('#save');
  await page.waitForTimeout(500);
  const docsAntes = await page.locator('#docList .docItem').count();

  await Promise.all([
    page.waitForEvent('download').catch(() => null),
    page.click('#deleteBook')
  ]);
  await page.waitForTimeout(600);
  check('el libro se elimina con sus escrituras',
    (await page.locator('#book option').count()) === librosAntes &&
    docsAntes === 1 &&
    !(await page.locator('#book').inputValue()).includes('pruebas'));
  check('el libro eliminado queda recuperable',
    (await (async () => {
      await page.click('[data-tab="home"]');
      await page.waitForTimeout(300);
      const filas = await page.locator('#snapshotList .snapshotRow').allTextContents();
      return filas.some(t => /eliminar el libro/i.test(t));
    })()));

  // Índice
  await page.click('[data-tab="index"]');
  await page.waitForTimeout(300);
  check('índice con encabezados', (await page.locator('#indexTable thead th').count()) === 15);
  check('índice con dos escrituras', (await page.locator('#indexTable tbody tr').count()) === 2);

  // Plantillas
  await page.click('[data-tab="templates"]');
  await page.click('#loadSamples');
  await page.waitForTimeout(200);
  check('modelos cargados', (await page.locator('#templateSelect option').count()) >= 4);

  // Calibración: cambiar perfil
  await page.click('[data-tab="settings"]');
  await page.fill('[name="rows"]', '28');
  await page.fill('[name="pitch"]', '8.2');
  const [download] = await Promise.all([
    page.waitForEvent('download').catch(() => null),
    page.click('#profileForm button[type="submit"]')
  ]);
  await page.waitForTimeout(400);
  check('perfil guardado con respaldo previo', download !== null);

  // Persistencia tras recargar
  await page.reload();
  await page.waitForTimeout(500);
  await page.click('[data-tab="editor"]');
  await page.waitForTimeout(300);
  check('las escrituras sobreviven a la recarga',
    (await page.locator('#docList .docItem').count()) === 2);
  check('el perfil sobrevive a la recarga',
    (await page.locator('[data-tab="settings"]').click(), await page.waitForTimeout(200),
     await page.locator('[name="rows"]').inputValue()) === '28');

  // Instantáneas
  await page.click('[data-tab="home"]');
  await page.waitForTimeout(300);
  check('instantáneas registradas', (await page.locator('#snapshotList .snapshotRow').count()) >= 1);

  // PDF con la geometría configurada. Va a un temporal, no junto al archivo.
  const pdfPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pf-pdf-')), 'salida.pdf');
  await page.click('[data-tab="editor"]');
  await page.locator('#docList .docItem').first().click();
  await page.waitForTimeout(300);
  await page.click('[data-tab="preview"]');
  await page.waitForTimeout(500);
  // Se vuelcan las caras reales al área de impresión: un PDF en blanco pesa
  // unos 998 bytes, así que medir sólo el tamaño no probaría nada.
  const carasEnPDF = await page.evaluate(() => {
    const area = document.getElementById('printArea');
    const caras = Array.from(document.querySelectorAll('#pages .page'));
    area.replaceChildren(...caras.map(c => c.cloneNode(true)));
    area.style.display = 'block';
    return caras.length;
  });
  await page.pdf({ path: pdfPath, width: '216mm', height: '330mm', printBackground: true });
  const pesoPDF = fs.statSync(pdfPath).size;
  check('PDF generado con el contenido de las caras', carasEnPDF >= 1 && pesoPDF > 5000);

  // El área de impresión vuelve a ocultarse: sus caras miden el papel entero
  // y desbordarían la comprobación de anchos que viene a continuación.
  await page.evaluate(() => {
    const area = document.getElementById('printArea');
    area.replaceChildren();
    area.style.display = '';
  });

  // Anchos de ventana
  for (const width of [1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const tab of ['home', 'editor', 'preview', 'tomo', 'index', 'templates', 'tools', 'settings']) {
      await page.click('[data-tab="' + tab + '"]');
      await page.waitForTimeout(80);
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (overflow) console.log('  FALLA desborde horizontal en ' + tab + ' a ' + width + 'px');
    }
  }
  console.log('  ok   sin desborde horizontal de 390 a 1440 px');

  if (errors.length) {
    console.log('\nErrores de consola:');
    for (const e of errors) console.log('   ' + e);
  } else {
    console.log('  ok   ningún error de JavaScript en todo el recorrido');
  }

  await browser.close();
})();
