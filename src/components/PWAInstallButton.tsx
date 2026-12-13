import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { InternalLang } from '../types/granum';

interface PWAInstallButtonProps {
  lang: InternalLang;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label =
    lang === 'pt'
      ? isIOS
        ? 'Instalar no iOS'
        : 'Instalar app offline'
      : isIOS
        ? 'Instalar en iOS'
        : 'Instalar app offline';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#1B5E4A]/25 bg-[#E7F3EE] px-3 py-2 text-xs font-medium text-[#164F3E] hover:bg-[#D8F0E4] transition-colors whitespace-nowrap"
      >
        {isIOS ? <Smartphone className="w-3.5 h-3.5 shrink-0" /> : <Download className="w-3.5 h-3.5 shrink-0" />}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[rgba(20,38,31,0.12)] bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-base font-bold text-[#14261F]">
                {lang === 'pt' ? 'Instalar GRANUM para uso offline' : 'Instalar GRANUM para uso offline'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-md p-1 text-[#5C6B66] hover:bg-[#F4F5F3]"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-3 text-sm text-[#5C6B66] leading-relaxed">
              {isIOS
                ? lang === 'pt'
                  ? '1. Toque em Compartilhar no Safari. 2. Selecione "Adicionar à Tela de Início" para capturar lotes em campo sem rede.'
                  : '1. Toca Compartir en Safari. 2. Selecciona "Añadir a pantalla de inicio" para capturar lotes en finca sin red.'
                : lang === 'pt'
                  ? 'Abra o menu do navegador e selecione "Instalar aplicativo" (ou "Adicionar à tela inicial") para habilitar o modo campo offline.'
                  : 'Abre el menú del navegador y selecciona "Instalar aplicación" para habilitar el trabajo en finca sin conexión.'}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#164F3E] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B5E4A] transition-colors"
            >
              {lang === 'pt' ? 'Entendi' : 'Entendido'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
