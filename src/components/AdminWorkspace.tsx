import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import { granumStore, subscribeStore } from '../services/granumService';
import type {
  ApprovalStatus,
  Finca,
  GranumUser,
  InternalLang,
  OriginLot,
  RoastLot,
} from '../types/granum';
import { ApprovalStatusLabel } from './StatusIndicator';
import { PhotoPreview } from './PhotoPreview';

export type AdminTab = 'overview' | 'approvalsOrigin' | 'approvalsRoast';

interface AdminWorkspaceProps {
  user: GranumUser;
  lang: InternalLang;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onOpenPublicPage: (publicId: string) => void;
}

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({
  user,
  lang,
  activeTab,
  onSelectTab,
  onOpenPublicPage,
}) => {
  const [originLots, setOriginLots] = useState<OriginLot[]>([]);
  const [roastLots, setRoastLots] = useState<RoastLot[]>([]);
  const [fincas, setFincas] = useState<Finca[]>([]);
  const [filter, setFilter] = useState<'all' | ApprovalStatus>('all');
  const [rejectDraftId, setRejectDraftId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = () => {
    setOriginLots(granumStore.getAllOriginLots());
    setRoastLots(granumStore.getAllRoastLots());
    setFincas(granumStore.getAllFincas());
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeStore(loadData);
    return () => {
      unsub();
    };
  }, []);

  const filteredOrigins =
    filter === 'all' ? originLots : originLots.filter((o) => o.approvalStatus === filter);
  const filteredRoasts =
    filter === 'all' ? roastLots : roastLots.filter((r) => r.approvalStatus === filter);

  const pendingOrigins = originLots.filter((o) => o.approvalStatus === 'pending').length;
  const pendingRoasts = roastLots.filter((r) => r.approvalStatus === 'pending').length;
  const livePublicCount = roastLots.filter((r) =>
    granumStore.canDownloadQrSticker(
      r,
      originLots.find((o) => o.code === r.originLotCode)
    )
  ).length;

  const filterBar = (
    <div className="inline-flex items-center gap-1 p-1 bg-[#F4F5F3] rounded-lg">
      {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
        <button
          key={f}
          type="button"
          onClick={() => setFilter(f)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            filter === f
              ? 'bg-white text-[#14261F] shadow-xs'
              : 'text-[#5C6B66] hover:text-[#14261F]'
          }`}
        >
          {f === 'all'
            ? lang === 'pt'
              ? 'Todos'
              : 'Todos'
            : f === 'pending'
              ? lang === 'pt'
                ? 'Pendentes'
                : 'Pendientes'
              : f === 'approved'
                ? lang === 'pt'
                  ? 'Aprovados'
                  : 'Aprobados'
                : lang === 'pt'
                  ? 'Rejeitados'
                  : 'Rechazados'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Origens para revisar' : 'Orígenes por revisar'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#B8892D] tabular-nums">
                {pendingOrigins}
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Torras para revisar' : 'Tuestes por revisar'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#B8892D] tabular-nums">
                {pendingRoasts}
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Páginas QR no ar' : 'Páginas QR activas'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#2F9B6D] tabular-nums">
                {livePublicCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#14261F]">
                {lang === 'pt' ? 'Fila de lotes de origem' : 'Cola de lotes de origen'}
              </h2>
              <p className="text-xs text-[#5C6B66] leading-relaxed">
                {lang === 'pt'
                  ? 'Sem aprovação do lote de origem, nenhuma torra vinculada pode gerar sticker ou abrir página pública.'
                  : 'Sin aprobación del lote de origen, ningún tueste vinculado puede generar sticker ni abrir página pública.'}
              </p>
              <button
                type="button"
                onClick={() => onSelectTab('approvalsOrigin')}
                className="rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
              >
                {lang === 'pt' ? 'Revisar origens' : 'Revisar orígenes'} ({originLots.length})
              </button>
            </div>

            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#14261F]">
                {lang === 'pt' ? 'Fila de lotes de torra' : 'Cola de lotes de tostación'}
              </h2>
              <p className="text-xs text-[#5C6B66] leading-relaxed">
                {lang === 'pt'
                  ? 'Aprovando origem e torra, a rota /q/:id entra no ar imediatamente.'
                  : 'Al aprobar origen y tueste, la ruta /q/:id queda habilitada al público.'}
              </p>
              <button
                type="button"
                onClick={() => onSelectTab('approvalsRoast')}
                className="rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
              >
                {lang === 'pt' ? 'Revisar torras' : 'Revisar tuestes'} ({roastLots.length})
              </button>
            </div>
          </div>
        </>
      )}

      {activeTab === 'approvalsOrigin' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#14261F]">
              {lang === 'pt' ? 'Aprovação de Lotes de Origem' : 'Aprobación de Lotes de Origen'}
            </h2>
            {filterBar}
          </div>

          <div className="space-y-4">
            {filteredOrigins.map((lot) => {
              const finca = fincas.find((f) => f.id === lot.fincaId);
              return (
                <div
                  key={lot.id}
                  className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[#164F3E]">
                          {lot.code}
                        </span>
                        <span className="text-[#5C6B66]">·</span>
                        <span className="font-display text-base font-bold text-[#14261F]">
                          {finca?.name} — {lot.parcelName}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C6B66]">
                        {lot.producerName} · {finca?.municipality}, {finca?.region} ·{' '}
                        <span className="tabular-nums">{finca?.altitudeMasl} msnm</span> ·{' '}
                        {lot.varieties} · {lot.processMethod}
                      </p>
                    </div>
                    <ApprovalStatusLabel status={lot.approvalStatus} lang={lang} />
                  </div>

                  {lot.photos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {lot.photos.map((ph) => (
                        <PhotoPreview
                          key={ph.id}
                          photo={ph}
                          className="w-full h-28 object-cover rounded-lg border border-[rgba(20,38,31,0.08)]"
                        />
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#5C6B66]">
                    <div>
                      <span className="font-semibold text-[#14261F]">
                        {lang === 'pt' ? 'História:' : 'Historia:'}{' '}
                      </span>
                      {lot.story}
                    </div>
                    <div>
                      <span className="font-semibold text-[#14261F]">
                        {lang === 'pt' ? 'Manejo responsável:' : 'Manejo responsable:'}{' '}
                      </span>
                      {lot.responsiblePractices}
                    </div>
                  </div>

                  {lot.rejectionNote && (
                    <div className="rounded-lg bg-[#FCEEEE] px-3 py-2 text-xs text-[#B43F3B]">
                      {lot.rejectionNote}
                    </div>
                  )}

                  <div className="pt-3 border-t border-[rgba(20,38,31,0.08)] flex flex-wrap items-center justify-end gap-2">
                    {rejectDraftId === lot.id ? (
                      <div className="w-full flex flex-wrap items-center gap-2">
                        <input
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder={
                            lang === 'pt' ? 'Motivo interno da rejeição...' : 'Nota interna de rechazo...'
                          }
                          className="flex-1 min-w-[200px] rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            granumStore.reviewOriginLot(lot.id, 'rejected', user.name, rejectReason);
                            setRejectDraftId(null);
                            setRejectReason('');
                          }}
                          className="rounded-lg bg-[#B43F3B] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          {lang === 'pt' ? 'Confirmar rejeição' : 'Confirmar rechazo'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectDraftId(null)}
                          className="rounded-lg border border-[rgba(20,38,31,0.14)] px-3 py-1.5 text-xs text-[#5C6B66]"
                        >
                          {lang === 'pt' ? 'Cancelar' : 'Cancelar'}
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectDraftId(lot.id);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#B43F3B]/30 px-3 py-1.5 text-xs font-medium text-[#B43F3B] hover:bg-[#FCEEEE]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{lang === 'pt' ? 'Rejeitar' : 'Rechazar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => granumStore.reviewOriginLot(lot.id, 'approved', user.name)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#164F3E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'pt' ? 'Aprovar origem' : 'Aprobar origen'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'approvalsRoast' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#14261F]">
              {lang === 'pt' ? 'Aprovação de Lotes de Torra' : 'Aprobación de Lotes de Tostación'}
            </h2>
            {filterBar}
          </div>

          <div className="space-y-4">
            {filteredRoasts.map((lot) => {
              const origin = originLots.find((o) => o.code === lot.originLotCode);
              const finca = origin ? fincas.find((f) => f.id === origin.fincaId) : null;
              const isPublicLive = granumStore.canDownloadQrSticker(lot, origin);
              return (
                <div
                  key={lot.id}
                  className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#164F3E]">
                          {lot.originLotCode}
                        </span>
                        <span className="text-[#5C6B66]">/</span>
                        <span className="font-display text-base font-bold text-[#14261F]">
                          {lot.roasteryName} · {lot.roast.roastLevel}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C6B66]">
                        {finca?.name} ({origin?.parcelName}) · {lot.roasterName} ·{' '}
                        <span className="font-mono">/q/{lot.publicId}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-xs text-[#5C6B66] flex items-center gap-1.5">
                        <span>{lang === 'pt' ? 'Origem:' : 'Origen:'}</span>
                        <ApprovalStatusLabel
                          status={origin?.approvalStatus ?? 'pending'}
                          lang={lang}
                        />
                      </div>
                      <div className="text-xs text-[#5C6B66] flex items-center gap-1.5">
                        <span>{lang === 'pt' ? 'Torra:' : 'Tueste:'}</span>
                        <ApprovalStatusLabel status={lot.approvalStatus} lang={lang} />
                      </div>
                    </div>
                  </div>

                  {lot.photos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {lot.photos.map((ph) => (
                        <PhotoPreview
                          key={ph.id}
                          photo={ph}
                          className="w-full h-28 object-cover rounded-lg border border-[rgba(20,38,31,0.08)]"
                        />
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#5C6B66]">
                    <div>
                      <span className="font-semibold text-[#14261F]">
                        {lang === 'pt' ? 'Benefício seco:' : 'Beneficio seco:'}{' '}
                      </span>
                      <span className="tabular-nums">
                        {lot.dryMilling.moisturePct}% H₂O · aw {lot.dryMilling.waterActivity} ·{' '}
                        {lot.dryMilling.screenSize}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#14261F]">
                        {lang === 'pt' ? 'Torra:' : 'Tueste:'}{' '}
                      </span>
                      <span className="tabular-nums">
                        {lot.roast.dropTempC}°C · DTR {lot.roast.developmentTimePct}% ·{' '}
                        {lot.roast.batchWeightKg} kg
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#14261F]">
                        {lang === 'pt' ? 'Xícara:' : 'Cata:'}{' '}
                      </span>
                      {lot.cupping.tastingDescriptors.join(', ')}
                    </div>
                  </div>

                  {lot.rejectionNote && (
                    <div className="rounded-lg bg-[#FCEEEE] px-3 py-2 text-xs text-[#B43F3B]">
                      {lot.rejectionNote}
                    </div>
                  )}

                  <div className="pt-3 border-t border-[rgba(20,38,31,0.08)] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {isPublicLive && (
                        <button
                          type="button"
                          onClick={() => onOpenPublicPage(lot.publicId)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E86AB] hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'pt' ? 'Abrir página pública /q/' : 'Abrir página pública /q/'}
                            {lot.publicId}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {rejectDraftId === lot.id ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder={
                              lang === 'pt' ? 'Motivo interno da rejeição...' : 'Nota interna de rechazo...'
                            }
                            className="min-w-[200px] rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              granumStore.reviewRoastLot(lot.id, 'rejected', user.name, rejectReason);
                              setRejectDraftId(null);
                              setRejectReason('');
                            }}
                            className="rounded-lg bg-[#B43F3B] px-3 py-1.5 text-xs font-medium text-white"
                          >
                            {lang === 'pt' ? 'Confirmar rejeição' : 'Confirmar rechazo'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectDraftId(null)}
                            className="rounded-lg border border-[rgba(20,38,31,0.14)] px-3 py-1.5 text-xs text-[#5C6B66]"
                          >
                            {lang === 'pt' ? 'Cancelar' : 'Cancelar'}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectDraftId(lot.id);
                              setRejectReason('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#B43F3B]/30 px-3 py-1.5 text-xs font-medium text-[#B43F3B] hover:bg-[#FCEEEE]"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{lang === 'pt' ? 'Rejeitar' : 'Rechazar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => granumStore.reviewRoastLot(lot.id, 'approved', user.name)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#164F3E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{lang === 'pt' ? 'Aprovar tueste' : 'Aprobar tueste'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
