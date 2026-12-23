import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
}

export function QrCodeDisplay({
  value,
  size = 112,
  className = '',
  alt = 'QR Access Pass',
}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#101828', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-xl border-2 border-ink bg-cream-50 text-[10px] font-bold text-slate-400 ${className}`}
      >
        QR…
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      className={`rounded-xl border-2 border-ink bg-white object-contain p-1 ${className}`}
    />
  );
}

export interface PrintablePassData {
  bookingRef: string;
  checkInCode: string;
  status: string;
  paymentStatus: string;
  workspaceName: string;
  address: string;
  city: string;
  buildingName?: string;
  floorName?: string;
  deskLabel?: string;
  zoneName?: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  totalFormatted: string;
  entryInstructions?: string;
  officeContact?: string;
}

export async function printDeskPassPdf(data: PrintablePassData): Promise<void> {
  const qrDataUrl = await QRCode.toDataURL(data.checkInCode || data.bookingRef, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#101828', light: '#FFFFFF' },
  });

  const escape = (s?: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>WORKVERSE Desk Pass — ${escape(data.bookingRef)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #FAF6EE;
      color: #101828;
    }
    .pass {
      max-width: 640px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 3px solid #101828;
      border-radius: 20px;
      padding: 28px;
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px dashed #CBD5E1;
      padding-bottom: 18px;
    }
    .brand { font-size: 12px; font-weight: 800; letter-spacing: 0.08em; color: #1D4ED8; }
    h1 { margin: 6px 0 4px; font-size: 24px; font-weight: 800; }
    .sub { margin: 0; font-size: 13px; color: #475569; }
    .badge {
      background: #2DD4BF;
      border: 2px solid #101828;
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 800;
      white-space: nowrap;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
      margin: 20px 0;
    }
    .label { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748B; }
    .val { font-size: 14px; font-weight: 700; margin-top: 2px; }
    .qr-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      background: #FFFDF8;
      border: 2px solid #101828;
      border-radius: 14px;
      padding: 16px;
    }
    .code { font-family: monospace; font-size: 20px; font-weight: 800; margin: 4px 0; }
    .note {
      margin-top: 16px;
      padding: 12px 14px;
      background: #FFD43B40;
      border: 2px solid #101828;
      border-radius: 12px;
      font-size: 12px;
      line-height: 1.5;
    }
    .qr-img { width: 140px; height: 140px; border: 2px solid #101828; border-radius: 10px; }
    @media print {
      body { background: #FFFFFF; padding: 12px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="pass">
    <div class="top">
      <div>
        <div class="brand">WORKVERSE · DESKSHARE ACCESS PASS</div>
        <h1>${escape(data.workspaceName)}</h1>
        <p class="sub">${escape(data.address)}, ${escape(data.city)}</p>
      </div>
      <div class="badge">${escape(data.status)}</div>
    </div>

    <div class="grid">
      <div><div class="label">Booking Ref</div><div class="val">${escape(data.bookingRef)}</div></div>
      <div><div class="label">Building</div><div class="val">${escape(data.buildingName || 'Main Tower')}</div></div>
      <div><div class="label">Floor</div><div class="val">${escape(data.floorName || 'Main Floor')}</div></div>
      <div><div class="label">Desk &amp; Zone</div><div class="val">${escape(data.deskLabel || 'Open Seat')}${data.zoneName ? ` · ${escape(data.zoneName)}` : ''}</div></div>
      <div><div class="label">Date</div><div class="val">${escape(data.bookingDate)}</div></div>
      <div><div class="label">Time (IST)</div><div class="val">${escape(data.startTime)} – ${escape(data.endTime)}</div></div>
    </div>

    <div class="qr-box">
      <div>
        <div class="label">QR Check-In / Exit Code</div>
        <div class="code">${escape(data.checkInCode)}</div>
        <p class="sub">Total: <strong>${escape(data.totalFormatted)}</strong> (${escape(data.paymentStatus)})</p>
        <p class="sub" style="margin-top:4px;font-size:11px;">Present this QR code and code above at reception with valid photo ID.</p>
      </div>
      <img class="qr-img" src="${qrDataUrl}" alt="Desk Pass QR Code" />
    </div>

    <div class="note">
      <strong>Entry Instructions:</strong> ${escape(data.entryInstructions || 'Present your QR Desk Pass at reception with a valid government photo ID.')}<br />
      <strong>Office Contact:</strong> ${escape(data.officeContact || 'Available via booking details')}
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:20px;">
    <button onclick="window.print()" style="background:#101828;color:#fff;border:none;border-radius:10px;padding:10px 20px;font-weight:700;cursor:pointer;">
      Print / Save as PDF
    </button>
  </div>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=760,height=900');
  if (!win) {
    // Fallback download as HTML pass if popup blocked
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workverse-pass-${data.bookingRef || 'desk'}.html`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
