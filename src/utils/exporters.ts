import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { ClassRecord, InvoiceRecord, ReceiptRecord, StudentRecord } from '../types';
import { formatDateDisplay } from './formatters';

function formatInrPlain(amount: number): string {
  return `INR ${amount.toLocaleString('en-IN')}`;
}

export function exportToExcel<T extends Record<string, unknown>>(
  filename: string,
  sheetName: string,
  rows: T[],
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportReportToPdf(
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
  filename: string,
): void {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(16);
  doc.setTextColor(30, 64, 175);
  doc.text('ClassPay — Institutional Report', 14, 18);

  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, 27);

  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`${subtitle} • Generated on ${new Date().toLocaleDateString('en-IN')}`, 14, 34);

  autoTable(doc, {
    startY: 40,
    head: [columns],
    body: rows,
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function downloadInvoicePdf(
  invoice: InvoiceRecord,
  student: StudentRecord | undefined,
  classRecord: ClassRecord | undefined,
): void {
  const doc = new jsPDF();
  doc.setFillColor(30, 64, 175);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('ClassPay Fee Invoice', 14, 16);
  doc.setFontSize(10);
  doc.text(`Invoice No: ${invoice.id}`, 14, 24);
  doc.text(`Status: ${invoice.status.toUpperCase()}`, 160, 24);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('Billed To:', 14, 46);
  doc.setFontSize(10);
  doc.text(`${student?.name ?? invoice.studentId} (${invoice.studentId})`, 14, 53);
  doc.text(`Class: ${classRecord?.name ?? invoice.classId}`, 14, 59);
  doc.text(`Email: ${student?.email ?? '-'} | Phone: ${student?.mobile ?? '-'}`, 14, 65);

  doc.text(`Issued Date: ${formatDateDisplay(invoice.issuedDate)}`, 140, 53);
  doc.text(`Due Date: ${formatDateDisplay(invoice.dueDate)}`, 140, 59);

  autoTable(doc, {
    startY: 75,
    head: [['Fee Component', 'Amount']],
    body: invoice.items.map((item) => [item.label, formatInrPlain(item.amount)]),
    headStyles: { fillColor: [30, 64, 175] },
    styles: { fontSize: 10 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  doc.setFontSize(11);
  doc.text(`Total Invoice Amount: ${formatInrPlain(invoice.amount)}`, 14, finalY + 12);
  doc.text(`Paid Amount: ${formatInrPlain(invoice.paidAmount)}`, 14, finalY + 19);
  doc.text(`Pending Balance: ${formatInrPlain(Math.max(0, invoice.amount - invoice.paidAmount))}`, 14, finalY + 26);

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('This is a system-generated fee invoice from ClassPay.', 14, 280);
  doc.save(`${invoice.id}.pdf`);
}

export function downloadReceiptPdf(
  receipt: ReceiptRecord,
  student?: StudentRecord,
  classRecord?: ClassRecord,
): void {
  const doc = new jsPDF();
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('ClassPay Payment Receipt', 14, 16);
  doc.setFontSize(10);
  doc.text(`Receipt No: ${receipt.id}`, 14, 24);
  doc.text(`Date: ${formatDateDisplay(receipt.issuedDate)}`, 155, 24);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('Received From:', 14, 48);
  doc.setFontSize(10);
  doc.text(`${student?.name ?? receipt.studentId} (${receipt.studentId})`, 14, 55);
  doc.text(`Class: ${classRecord?.name ?? '-'}`, 14, 61);

  autoTable(doc, {
    startY: 72,
    head: [['Field', 'Details']],
    body: [
      ['Transaction ID', receipt.transactionId],
      ['Invoice Reference', receipt.invoiceId],
      ['Payment Method', receipt.method],
      ['Gateway / Bank Ref', receipt.referenceNo],
      ['Payment Date', formatDateDisplay(receipt.issuedDate)],
      ['Amount Paid', formatInrPlain(receipt.amount)],
    ],
    headStyles: { fillColor: [15, 118, 110] },
    styles: { fontSize: 10 },
  });

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('Verified electronic payment receipt issued by ClassPay.', 14, 275);
  doc.save(`${receipt.id}.pdf`);
}
