import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, ExternalLink, Lock, Printer } from 'lucide-react';
import type { Finca, InternalLang, OriginLot, RoastLot } from '../types/granum';
import { ApprovalStatusLabel } from './StatusIndicator';

interface QrStickerPanelProps {
  roastLot: RoastLot;
  originLot: OriginLot | null;
  finca: Finca | null;
  unlocked: boolean;
  lang: InternalLang;
  onOpenPublicPage: (publicId: string) => void;
}

export const QrStickerPanel: React.FC<QrStickerPanelProps> = ({
  roastLot,
  originLot,
  finca,
  unlocked,
  lang,
  onOpenPublicPage,
}) => {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [pngDataUrl, setPngDataUrl] = useState<string>('');
  const publicUrl = `${window.location.origin}/q/${roastLot.publicId}`;

  useEffect(() => {
    if (!unlocked) {
      setSvgMarkup('');
      setPngDataUrl('');
      return;
    }

    let cancelled = false;
    QRCode.toString(publicUrl, {
      type: 'svg',
      margin: 1,
      width: 240,
      color: { dark: '#14261F', light: '#FFFFFF' },
    }).then((svg) => {
      if (!cancelled) setSvgMarkup(svg);
    });

    QRCode.toDataURL(publicUrl, {
      margin: 2,
      width: 600,
      color: { dark: '#14261F', light: '#FFFFFF' },
    }).then((url) => {
      if (!cancelled) setPngDataUrl(url);
    });

    return () => {
      cancelled = true;
    };
  }, [publicUrl, unlocked]);

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `granum-sticker-${roastLot.publicId}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    if (!pngDataUrl) return;
    // Compose clean branded sticker PNG on canvas
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#164F3E';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    ctx.fillStyle = '#164F3E';
    ctx.fillRect(24, 24, canvas.width - 48, 128);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px Montserrat, sans-serif';
    ctx.fillText('GRANUM', 64, 92);
    ctx.font = '500 22px sans-serif';
    ctx.fillStyle = '#D8F0E4';
    ctx.fillText('by Certivo', 64, 126);

    const qrImg = new Image();
    await new Promise<void>((resolve) => {
      qrImg.onload = () => resolve();
      qrImg.src = pngDataUrl;
    });
    ctx.drawImage(qrImg, 210, 200, 480, 480);

    ctx.fillStyle = '#14261F';
    ctx.font = 'bold 34px Montserrat, sans-serif';
    ctx.fillText(finca?.name || originLot?.parcelName || 'Lote de Especialidad', 64, 750);

    ctx.fillStyle = '#5C6B66';
    ctx.font = '500 24px sans-serif';
    ctx.fillText(
      `${originLot?.parcelName || ''} · ${originLot?.varieties || ''} · ${roastLot.roasteryName}`,
      64,
      798
    );

    ctx.fillStyle = '#1B5E4A';
    ctx.font = '600 24px monospace';
    ctx.fillText(`${roastLot.originLotCode} / ${roastLot.publicId}`, 64, 864);

    ctx.fillStyle = '#5C6B66';
    ctx.font = '400 20px sans-serif';
    ctx.fillText(
      lang === 'pt'
        ? 'Escaneie para conhecer a história real da finca até a xícara'
        : 'Escanea para conocer la historia real de la finca a la taza',
      64,
      940
    );

    const finalUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = finalUrl;
    link.download = `granum-sticker-${roastLot.publicId}.png`;
    link.click();
  };

  if (!unlocked) {
    return (
      <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-[#FBF5E8] p-2.5 text-[#B8892D]">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-sm font-bold text-[#14261F]">
              {lang === 'pt' ? 'Sticker QR bloqueado até dupla aprovação' : 'Sticker QR bloqueado hasta doble aprobación'}
            </h3>
            <p className="text-xs text-[#5C6B66] leading-relaxed">
              {lang === 'pt'
                ? 'O download e a página pública só são liberados quando o lote de origem e o lote de torra estiverem aprovados pelo Admin.'
                : 'La descarga del sticker y la página pública solo se habilitan cuando el lote de origen y el lote de tostación cuentan con aprobación del Admin.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[rgba(20,38,31,0.08)]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#5C6B66]">{lang === 'pt' ? 'Origem' : 'Origen'}</span>
            <ApprovalStatusLabel status={originLot?.approvalStatus ?? 'pending'} lang={lang} />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#5C6B66]">{lang === 'pt' ? 'Torra' : 'Tostación'}</span>
            <ApprovalStatusLabel status={roastLot.approvalStatus} lang={lang} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h3 className="font-display text-sm font-bold text-[#14261F]">
            {lang === 'pt' ? 'Sticker QR pronto para impressão' : 'Sticker QR listo para impresión'}
          </h3>
          <p className="text-xs text-[#5C6B66] font-mono mt-0.5">/q/{roastLot.publicId}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(20,38,31,0.14)] bg-white px-3 py-2 text-xs font-medium text-[#14261F] hover:bg-[#F4F5F3] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(20,38,31,0.14)] bg-white px-3 py-2 text-xs font-medium text-[#14261F] hover:bg-[#F4F5F3] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-3 py-2 text-xs font-medium text-white hover:bg-[#1B5E4A] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{lang === 'pt' ? 'Imprimir' : 'Imprimir'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPublicPage(roastLot.publicId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E86AB]/30 bg-[#EBF5F9] px-3 py-2 text-xs font-medium text-[#2E86AB] hover:bg-[#dceef5] transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{lang === 'pt' ? 'Abrir página QR' : 'Abrir página QR'}</span>
          </button>
        </div>
      </div>

      {/* Printable sticker card */}
      <div className="print-only-sheet max-w-sm mx-auto rounded-xl border-2 border-[#164F3E] bg-white overflow-hidden">
        <div className="bg-[#164F3E] px-5 py-3 flex items-center justify-between text-white">
          <span className="font-display text-base font-bold tracking-tight">GRANUM</span>
          <span className="text-xs text-[#D8F0E4]">by Certivo</span>
        </div>
        <div className="p-5 flex flex-col items-center text-center space-y-3">
          {svgMarkup && (
            <div
              className="w-44 h-44 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          )}
          <div className="space-y-1">
            <div className="font-display text-sm font-bold text-[#14261F]">
              {finca?.name || originLot?.parcelName}
            </div>
            <div className="text-xs text-[#5C6B66]">
              {originLot?.parcelName} · {originLot?.varieties} · {roastLot.roasteryName}
            </div>
            <div className="text-xs font-mono text-[#1B5E4A] pt-1">
              {roastLot.originLotCode} / {roastLot.publicId}
            </div>
          </div>
          <p className="text-[11px] text-[#5C6B66] border-t border-[rgba(20,38,31,0.09)] pt-2.5 w-full">
            {lang === 'pt'
              ? 'Escaneie para explorar a origem e esta torra (ES / EN)'
              : 'Escanea para explorar el origen y este tueste (ES / EN)'}
          </p>
        </div>
      </div>
    </div>
  );
};
