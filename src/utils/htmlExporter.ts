import { DatasetMeta, MonthlyReferralRecord, PayerRecord } from '../data/referralData';

export interface HtmlSnapshotPayload {
  data: MonthlyReferralRecord[];
  payers: PayerRecord[];
  meta: DatasetMeta;
  lastSaved: string | null;
}

export async function downloadStandaloneHtml(snapshot: HtmlSnapshotPayload): Promise<void> {
  const response = await fetch('/BMCA_Dashboard.html', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Standalone HTML file could not be loaded.');
  }

  let html = await response.text();

  const hasData = snapshot.data.length > 0 || snapshot.payers.length > 0;
  const serialized = hasData
    ? JSON.stringify(snapshot).replace(/<\//g, '<\\/')
    : 'null';

  const placeholderRegex = /<script id="bmca-embedded-data" type="application\/json">[\s\S]*?<\/script>/;
  const replacement = `<script id="bmca-embedded-data" type="application/json">${serialized}</script>`;

  if (placeholderRegex.test(html)) {
    html = html.replace(placeholderRegex, () => replacement);
  } else {
    html = html.replace('</head>', () => `${replacement}\n</head>`);
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'BMCA_Alappuzha_Dashboard.html';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
