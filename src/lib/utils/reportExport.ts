import { SavedExperimentSession } from '@/src/types/biolab';

export interface LabReportPayload {
  title: string;
  experimentType: string;
  objective: string;
  parameters: Record<string, string | number>;
  procedureSteps: string[];
  results: Record<string, string | number>;
  tableHeaders?: string[];
  tableRows?: (string | number)[][];
  interpretation: string;
  limitationsNote: string;
}

function downloadBlob(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportCsv(payload: LabReportPayload) {
  const lines: string[] = [];
  lines.push(`"Experiment Title","${payload.title.replace(/"/g, '""')}"`);
  lines.push(`"Category","${payload.experimentType}"`);
  lines.push(`"Generated At","${new Date().toISOString()}"`);
  lines.push(`"Objective","${payload.objective.replace(/"/g, '""')}"`);
  lines.push('');
  lines.push('"PARAMETER","VALUE"');
  for (const [k, v] of Object.entries(payload.parameters)) {
    lines.push(`"${k.replace(/"/g, '""')}","${String(v).replace(/"/g, '""')}"`);
  }
  lines.push('');
  lines.push('"RESULT METRIC","VALUE"');
  for (const [k, v] of Object.entries(payload.results)) {
    lines.push(`"${k.replace(/"/g, '""')}","${String(v).replace(/"/g, '""')}"`);
  }

  if (payload.tableHeaders && payload.tableRows && payload.tableRows.length > 0) {
    lines.push('');
    lines.push(
      payload.tableHeaders.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
    );
    for (const row of payload.tableRows) {
      lines.push(row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','));
    }
  }

  lines.push('');
  lines.push(`"Scientific Interpretation","${payload.interpretation.replace(/"/g, '""')}"`);
  lines.push(`"Model Assumptions & Limitations","${payload.limitationsNote.replace(/"/g, '""')}"`);

  const slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  downloadBlob(`biolab-report-${slug}.csv`, lines.join('\n'), 'text/csv;charset=utf-8;');
}

export function exportPrintableHtmlReport(payload: LabReportPayload) {
  const escapeHtml = (str: string | number) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const paramRows = Object.entries(payload.parameters)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:600;">${escapeHtml(v)}</td></tr>`,
    )
    .join('');

  const resultRows = Object.entries(payload.results)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:600;">${escapeHtml(v)}</td></tr>`,
    )
    .join('');

  const dataTable =
    payload.tableHeaders && payload.tableRows
      ? `
      <h2 style="font-size:16px;margin:24px 0 8px;color:#101B2B;">Experimental Data Table</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#F5F8FC;">
            ${payload.tableHeaders
              .map(
                (h) =>
                  `<th style="text-align:left;padding:8px 12px;border-bottom:2px solid #cbd5e1;color:#101B2B;">${escapeHtml(h)}</th>`,
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          ${payload.tableRows
            .map(
              (r) =>
                `<tr>${r
                  .map(
                    (c) =>
                      `<td style="padding:7px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;">${escapeHtml(c)}</td>`,
                  )
                  .join('')}</tr>`,
            )
            .join('')}
        </tbody>
      </table>`
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(payload.title)} — BioLab Interactive Report</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;color:#101B2B;max-width:860px;margin:40px auto;padding:0 24px;line-height:1.6;">
  <div style="border-bottom:2px solid #101B2B;padding-bottom:16px;margin-bottom:24px;">
    <div style="font-size:12px;color:#2563EB;font-weight:600;letter-spacing:0.04em;">BIOLAB INTERACTIVE — SCIENTIFIC LABORATORY REPORT</div>
    <h1 style="margin:6px 0 4px;font-size:24px;">${escapeHtml(payload.title)}</h1>
    <div style="font-size:13px;color:#64748b;">Module: ${escapeHtml(payload.experimentType)} · Generated: ${escapeHtml(new Date().toLocaleString())}</div>
  </div>

  <h2 style="font-size:16px;margin:20px 0 6px;">1. Experimental Objective</h2>
  <p style="margin:0 0 16px;color:#334155;">${escapeHtml(payload.objective)}</p>

  <h2 style="font-size:16px;margin:20px 0 6px;">2. Configured Parameters</h2>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">${paramRows}</table>

  <h2 style="font-size:16px;margin:20px 0 6px;">3. Procedure Summary</h2>
  <ol style="margin:0 0 16px;padding-left:20px;color:#334155;">
    ${payload.procedureSteps.map((s) => `<li style="margin-bottom:4px;">${escapeHtml(s)}</li>`).join('')}
  </ol>

  <h2 style="font-size:16px;margin:20px 0 6px;">4. Quantitative Results</h2>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">${resultRows}</table>

  ${dataTable}

  <h2 style="font-size:16px;margin:24px 0 6px;">5. Scientific Interpretation</h2>
  <p style="margin:0 0 16px;color:#334155;">${escapeHtml(payload.interpretation)}</p>

  <div style="background:#F5F8FC;border:1px solid #cbd5e1;padding:12px 16px;border-radius:8px;font-size:12px;color:#475569;margin-top:24px;">
    <strong>Educational Model Limitations:</strong> ${escapeHtml(payload.limitationsNote)}
  </div>
</body>
</html>`;

  const slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  downloadBlob(`biolab-report-${slug}.html`, html, 'text/html;charset=utf-8;');
}

export function exportSessionsJson(sessions: SavedExperimentSession[]) {
  downloadBlob(
    `biolab-sessions-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(sessions, null, 2),
    'application/json;charset=utf-8;',
  );
}
