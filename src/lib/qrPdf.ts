import QRCode from 'qrcode';
import jsPDF from 'jspdf';
import type { CadetModel } from '../models/cadet';

function fileName(name: string): string {
  return name.trim().replace(/[^a-z0-9 -]+/gi, '').replace(/\s+/g, ' ') || 'cadet';
}

async function addCadetPage(pdf: jsPDF, cadet: CadetModel, code: string, first: boolean): Promise<void> {
  if (!first) pdf.addPage();
  const qr = await QRCode.toDataURL(code, { margin: 1, width: 512 });
  pdf.setFontSize(20);
  pdf.text(cadet.name, 105, 30, { align: 'center' });
  pdf.addImage(qr, 'PNG', 55, 45, 100, 100);
  pdf.setFontSize(12);
  pdf.text(cadet.regimentalNumber, 105, 160, { align: 'center' });
}

export async function downloadCadetQrPdf(cadet: CadetModel, code: string): Promise<void> {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  await addCadetPage(pdf, cadet, code, true);
  pdf.save(`${fileName(cadet.name)}.pdf`);
}

export async function downloadBulkQrPdf(
  cadets: CadetModel[],
  codes: Record<string, string>,
): Promise<void> {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  for (const [index, cadet] of cadets.entries()) {
    const code = codes[cadet.regimentalNumber.trim().toUpperCase()];
    if (!code) throw new Error(`No access code for ${cadet.regimentalNumber}.`);
    await addCadetPage(pdf, cadet, code, index === 0);
  }
  pdf.save('cadet-qr-codes.pdf');
}
