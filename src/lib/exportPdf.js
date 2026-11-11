// html2canvas + jsPDF dimuat saat dibutuhkan saja agar halaman awal tetap ringan.
// orientation: 'portrait' (210x297 mm) atau 'landscape' (297x210 mm)
export async function exportNodeToPdf(node, filename, orientation = 'portrait') {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  if (document.fonts?.ready) await document.fonts.ready;

  const canvas = await html2canvas(node, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
  });

  const [w, h] = orientation === 'landscape' ? [297, 210] : [210, 297];
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation, compress: true });
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, w, h);
  pdf.save(filename);
}
