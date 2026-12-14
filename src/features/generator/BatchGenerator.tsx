import React, { useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { Download, FileSpreadsheet, LoaderCircle, Upload } from 'lucide-react';
import { zipSync } from 'fflate';
import { useGeneratorStore } from '../../stores/useGeneratorStore';

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_DATA_ROWS = 250;

interface CsvRow {
  rowNumber: number;
  values: string[];
}

const parseCsv = (source: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let isQuoted = false;
  let closedQuote = false;

  const finishValue = () => {
    row.push(value);
    value = '';
    closedQuote = false;
  };
  const finishRow = () => {
    finishValue();
    rows.push(row);
    row = [];
  };

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (isQuoted) {
      if (character === '"' && source[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        isQuoted = false;
        closedQuote = true;
      } else {
        value += character;
      }
      continue;
    }

    if (closedQuote && character !== ',' && character !== '\r' && character !== '\n' && character !== ' ' && character !== '\t') {
      throw new Error('The CSV has unexpected text after a quoted value.');
    }
    if (character === '"') {
      if (value.length > 0) throw new Error('The CSV contains a quote in an unquoted value.');
      isQuoted = true;
    } else if (character === ',') {
      finishValue();
    } else if (character === '\r' || character === '\n') {
      finishRow();
      if (character === '\r' && source[index + 1] === '\n') index += 1;
    } else if (!closedQuote) {
      value += character;
    }
  }

  if (isQuoted) throw new Error('The CSV contains an unclosed quoted value.');
  if (value.length > 0 || row.length > 0 || closedQuote) finishRow();
  return rows;
};

const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
};

const downloadZip = (files: Record<string, Uint8Array>): void => {
  const archive = zipSync(files, { level: 6 });
  const blob = new Blob([toArrayBuffer(archive)], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `qr-codes-${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const BatchGenerator: React.FC = () => {
  const { qrStyle } = useGeneratorStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [selectedColumn, setSelectedColumn] = useState(0);
  const [fileError, setFileError] = useState('');
  const [generationError, setGenerationError] = useState('');
  const [generationSummary, setGenerationSummary] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setFileName('');
    setHeaders([]);
    setRows([]);
    setSelectedColumn(0);
    setFileError('');
    setGenerationError('');
    setGenerationSummary('');
    setProgress(0);

    if (file.size > MAX_FILE_SIZE) {
      setFileError('CSV files must be 2 MB or smaller.');
      return;
    }

    try {
      const parsed = parseCsv((await file.text()).replace(/^\uFEFF/, ''))
        .filter((record) => record.some((value) => value.trim().length > 0));
      if (parsed.length < 2) {
        setFileError('The CSV needs a header row and at least one data row.');
        return;
      }

      const columnNames = parsed[0].map((name, index) => name.trim() || `Column ${index + 1}`);
      const dataRows = parsed.slice(1).map((values, index) => ({
        rowNumber: index + 2,
        values
      }));
      if (dataRows.length > MAX_DATA_ROWS) {
        setFileError(`The CSV has ${dataRows.length} rows. The limit is ${MAX_DATA_ROWS} data rows per batch.`);
        return;
      }

      setFileName(file.name);
      setHeaders(columnNames);
      setRows(dataRows);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'Could not read this CSV file.');
    }
  };

  const selectedRows = rows.map((row) => ({
    ...row,
    content: (row.values[selectedColumn] || '').trim()
  }));
  const validRows = selectedRows.filter((row) => row.content.length > 0);
  const missingRows = selectedRows.filter((row) => row.content.length === 0);

  const handleGenerate = async () => {
    if (validRows.length === 0) {
      setGenerationError('There are no non-empty values in the selected column.');
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    setGenerationError('');
    setGenerationSummary('');

    const images: Record<string, Uint8Array> = {};
    const failedRows: number[] = [];

    try {
      for (let index = 0; index < validRows.length; index += 1) {
        const row = validRows[index];
        try {
          const qrCode = new QRCodeStyling({
            width: qrStyle.width,
            height: qrStyle.height,
            margin: qrStyle.margin,
            data: row.content,
            image: qrStyle.logoUrl,
            dotsOptions: {
              color: qrStyle.dotsColor,
              type: qrStyle.dotsType
            },
            backgroundOptions: {
              color: qrStyle.backgroundColor
            },
            cornersSquareOptions: {
              color: qrStyle.cornersSquareColor,
              type: qrStyle.cornersSquareType
            },
            cornersDotOptions: {
              color: qrStyle.cornersDotColor,
              type: qrStyle.cornersDotType
            },
            imageOptions: {
              crossOrigin: 'anonymous',
              margin: qrStyle.logoMargin || 5
            },
            qrOptions: {
              errorCorrectionLevel: qrStyle.errorCorrectionLevel
            }
          });
          const imageData = await qrCode.getRawData('png');
          if (!imageData) throw new Error('QR image generation returned no data.');
          images[`qr-${String(row.rowNumber).padStart(4, '0')}.png`] = imageData instanceof Blob
            ? new Uint8Array(await imageData.arrayBuffer())
            : Uint8Array.from(imageData);
        } catch {
          failedRows.push(row.rowNumber);
        }

        setProgress(index + 1);
        if (index % 5 === 4) {
          await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        }
      }

      const generatedCount = Object.keys(images).length;
      if (generatedCount === 0) {
        throw new Error('No QR codes could be generated. Check the selected values and try again.');
      }

      downloadZip(images);
      setGenerationSummary(
        `Downloaded ${generatedCount} QR codes as a ZIP.${missingRows.length ? ` ${missingRows.length} empty row(s) were skipped.` : ''}`
      );
      if (failedRows.length > 0) {
        setGenerationError(`Could not generate QR codes for CSV row(s): ${failedRows.join(', ')}.`);
      }
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : 'Could not generate this batch.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="glass-panel space-y-5 rounded-3xl border border-slate-800 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-300">
          <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-semibold text-slate-100">Create QR codes from a CSV</h2>
          <p className="mt-1 text-sm leading-5 text-slate-400">
            Choose a column, review its values, and download up to {MAX_DATA_ROWS} QR codes in one ZIP. Everything stays in your browser.
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFile}
        className="sr-only"
        aria-label="Choose CSV file"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isGenerating}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-100 transition-colors hover:border-cyan-500/50 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        <Upload className="h-4 w-4 text-cyan-300" aria-hidden="true" />
        {fileName || 'Choose a CSV file'}
      </button>
      <p className="text-xs text-slate-500">First row must contain column names. Maximum file size: 2 MB.</p>

      {fileError && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{fileError}</p>}

      {headers.length > 0 && (
        <div className="space-y-4 border-t border-slate-800 pt-5">
          <div className="max-w-sm space-y-2">
            <label htmlFor="batch-column" className="text-sm font-medium text-slate-200">Column to encode</label>
            <select
              id="batch-column"
              value={selectedColumn}
              onChange={(event) => {
                setSelectedColumn(Number(event.target.value));
                setGenerationError('');
                setGenerationSummary('');
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100"
            >
              {headers.map((header, index) => <option key={`${header}-${index}`} value={index}>{header}</option>)}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
            <span>{validRows.length} ready</span>
            {missingRows.length > 0 && <span className="text-amber-300">{missingRows.length} empty value(s) will be skipped</span>}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800">
            <div className="border-b border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Preview · first {Math.min(3, selectedRows.length)} rows
            </div>
            <ul className="divide-y divide-slate-800">
              {selectedRows.slice(0, 3).map((row) => (
                <li key={row.rowNumber} className="flex gap-3 px-3 py-2.5 text-sm">
                  <span className="shrink-0 text-slate-500">Row {row.rowNumber}</span>
                  <span className={`min-w-0 break-all ${row.content ? 'text-slate-200' : 'text-amber-300'}`}>
                    {row.content || 'Empty — will be skipped'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {isGenerating && (
            <div role="status" className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-cyan-300">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating QR codes: {progress} / {validRows.length}
              </div>
              <progress className="h-2 w-full accent-cyan-400" value={progress} max={validRows.length} />
            </div>
          )}

          {generationError && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{generationError}</p>}
          {generationSummary && (
            <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              {generationSummary}
            </p>
          )}

          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={isGenerating || validRows.length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {isGenerating ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
            Generate {validRows.length} QR codes
          </button>
        </div>
      )}
    </section>
  );
};
