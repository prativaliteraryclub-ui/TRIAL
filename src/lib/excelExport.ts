import ExcelJS from 'exceljs';
import type { Workbook, WorkbookProject, Worksheet } from '../types/sheetcraft';
import { evaluateCellValue, formatDisplayValue } from './formulaEngine';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportWorkbookToXlsx(workbook: Workbook, currency = 'USD'): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SheetCraft';
  wb.created = new Date();

  workbook.sheets.forEach((sheet, sIdx) => {
    const safeName = (sheet.name || `Sheet ${sIdx + 1}`).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
    const ws = wb.addWorksheet(safeName, {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    ws.columns = sheet.columns.map((col) => ({
      header: col.header,
      key: col.key || col.header,
      width: Math.max(12, Math.min(48, col.width || 18)),
    }));

    // Style header row
    const headerRow = ws.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FF14161E' }, name: 'Calibri', size: 11 };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF2EDE6' },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE8E5DF' } },
        bottom: { style: 'medium', color: { argb: 'FF302A27' } },
        left: { style: 'thin', color: { argb: 'FFE7E7ED' } },
        right: { style: 'thin', color: { argb: 'FFE7E7ED' } },
      };
    });

    sheet.rows.forEach((rowArr, rIdx) => {
      const excelRow = ws.addRow(
        sheet.columns.map((col, cIdx) => {
          const raw = rowArr[cIdx] ?? '';
          if (typeof raw === 'string' && raw.startsWith('=')) {
            const evaluated = evaluateCellValue(workbook.sheets, sIdx, rIdx, cIdx);
            return {
              formula: raw.slice(1),
              result: typeof evaluated === 'number' ? evaluated : undefined,
            };
          }
          const cleaned = String(raw).replace(/[$,\s]/g, '');
          if (cleaned && /^-?\d+(\.\d+)?$/.test(cleaned) && col.format !== 'text' && col.format !== 'date') {
            return Number(cleaned);
          }
          return raw;
        })
      );

      excelRow.height = 22;
      excelRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const colDef = sheet.columns[colNumber - 1];
        const cellKey = `${rIdx}:${colNumber - 1}`;
        const customStyle = sheet.cellStyles?.[cellKey];

        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE7E7ED' } },
          bottom: { style: 'thin', color: { argb: 'FFE7E7ED' } },
          left: { style: 'thin', color: { argb: 'FFE7E7ED' } },
          right: { style: 'thin', color: { argb: 'FFE7E7ED' } },
        };

        cell.font = {
          name: 'Calibri',
          size: 11,
          bold: Boolean(customStyle?.bold || String(rowArr[0] || '').toLowerCase() === 'total'),
          italic: Boolean(customStyle?.italic),
        };

        if (colDef?.format === 'currency') {
          const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
          cell.numFmt = `${symbol}#,##0.00`;
          cell.alignment = { vertical: 'middle', horizontal: customStyle?.align || 'right' };
        } else if (colDef?.format === 'percent') {
          cell.numFmt = '0.0%';
          cell.alignment = { vertical: 'middle', horizontal: customStyle?.align || 'right' };
        } else if (colDef?.format === 'number') {
          cell.numFmt = '#,##0.00';
          cell.alignment = { vertical: 'middle', horizontal: customStyle?.align || 'right' };
        } else {
          cell.alignment = { vertical: 'middle', horizontal: customStyle?.align || 'left' };
        }
      });
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const safeFile = workbook.filename.endsWith('.xlsx') ? workbook.filename : `${workbook.filename}.xlsx`;
  downloadBlob(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    safeFile
  );
}

export function exportSheetToCsv(sheets: Worksheet[], activeIdx: number, filename: string, currency = 'USD'): void {
  const sheet = sheets[activeIdx];
  if (!sheet) return;
  const escapeCsv = (v: string) => `"${String(v).replace(/"/g, '""')}"`;

  const lines: string[] = [
    sheet.columns.map((c) => escapeCsv(c.header)).join(','),
    ...sheet.rows.map((row, rIdx) =>
      sheet.columns
        .map((col, cIdx) => {
          const raw = row[cIdx] ?? '';
          const computed = raw.startsWith('=')
            ? formatDisplayValue(evaluateCellValue(sheets, activeIdx, rIdx, cIdx), col.format, currency)
            : raw;
          return escapeCsv(computed);
        })
        .join(',')
    ),
  ];

  const base = filename.replace(/\.xlsx$/i, '');
  const sheetSlug = sheet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' }), `${base}-${sheetSlug}.csv`);
}

export function exportWorkspaceSummaryCsv(projects: WorkbookProject[]): void {
  const headers = ['Title', 'Filename', 'Category', 'Sheets', 'Rows', 'Formulas', 'Updated At'];
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    headers.map(esc).join(','),
    ...projects.map((p) =>
      [p.title, p.filename, p.category, p.sheetCount, p.rowCount, p.formulaCount, p.updatedAt].map(esc).join(',')
    ),
  ];
  downloadBlob(
    new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' }),
    'sheetcraft-workspace-summary.csv'
  );
}
