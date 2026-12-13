import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CloudOff,
  Copy,
  MapPin,
  Plus,
  RefreshCw,
  Sprout,
  UploadCloud,
} from 'lucide-react';
import {
  granumStore,
  isEffectiveOnline,
  offlineSyncService,
  subscribeStore,
} from '../services/granumService';
import { internalCopy } from '../i18n/translations';
import {
  findForbiddenComplianceTerm,
  type Finca,
  type GranumUser,
  type InternalLang,
  type OfflineQueueItem,
  type OriginLot,
} from '../types/granum';
import { ApprovalStatusLabel, SyncStatusLabel } from './StatusIndicator';
import { PhotoPreview } from './PhotoPreview';

export type ProducerTab = 'overview' | 'fincas' | 'originLots' | 'offlineQueue';

interface ProducerWorkspaceProps {
  user: GranumUser;
  lang: InternalLang;
  activeTab: ProducerTab;
  onSelectTab: (tab: ProducerTab) => void;
  online: boolean;
}

export const ProducerWorkspace: React.FC<ProducerWorkspaceProps> = ({
  user,
  lang,
  activeTab,
  onSelectTab,
  online,
}) => {
  const copy = internalCopy[lang];
  const [fincas, setFincas] = useState<Finca[]>([]);
  const [originLots, setOriginLots] = useState<OriginLot[]>([]);
  const [queueItems, setQueueItems] = useState<OfflineQueueItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Finca form state
  const [showFincaForm, setShowFincaForm] = useState(false);
  const [fincaName, setFincaName] = useState('');
  const [country, setCountry] = useState('Colombia');
  const [region, setRegion] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [altitudeMasl, setAltitudeMasl] = useState('1750');
  const [totalAreaHa, setTotalAreaHa] = useState('8.5');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [shadeType, setShadeType] = useState('');
  const [waterCare, setWaterCare] = useState('');
  const [respNotes, setRespNotes] = useState('');
  const [respNotesEn, setRespNotesEn] = useState('');
  const [fincaFiles, setFincaFiles] = useState<File[]>([]);

  // Origin Lot form state
  const [showLotForm, setShowLotForm] = useState(false);
  const [selectedFincaId, setSelectedFincaId] = useState('');
  const [parcelName, setParcelName] = useState('');
  const [harvestSeason, setHarvestSeason] = useState('2026 · Principal');
  const [varieties, setVarieties] = useState('');
  const [processMethod, setProcessMethod] = useState('Lavado');
  const [harvestDate, setHarvestDate] = useState('2026-10-15');
  const [dryingMethod, setDryingMethod] = useState('');
  const [estimatedWeightKg, setEstimatedWeightKg] = useState('320');
  const [responsiblePractices, setResponsiblePractices] = useState('');
  const [story, setStory] = useState('');
  const [storyEn, setStoryEn] = useState('');
  const [lotFiles, setLotFiles] = useState<File[]>([]);

  const loadData = async () => {
    const syncedFincas = granumStore.getProducerFincas(user.id);
    const syncedLots = granumStore.getProducerOriginLots(user.id);
    const q = await offlineSyncService.listQueue(user.id);

    const queuedFincas = q
      .filter((item) => item.entityType === 'finca' && item.status !== 'synced')
      .map((item) => item.payload as Finca);
    const queuedLots = q
      .filter((item) => item.entityType === 'originLot' && item.status !== 'synced')
      .map((item) => item.payload as OriginLot);

    const mergedFincas = [
      ...queuedFincas,
      ...syncedFincas.filter((sf) => !queuedFincas.some((qf) => qf.id === sf.id)),
    ];
    const mergedLots = [
      ...queuedLots,
      ...syncedLots.filter((sl) => !queuedLots.some((ql) => ql.id === sl.id)),
    ];

    setFincas(mergedFincas);
    setOriginLots(mergedLots);
    setQueueItems(q);
    if (!selectedFincaId && mergedFincas.length > 0) {
      setSelectedFincaId(mergedFincas[0].id);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeStore(() => {
      loadData();
    });
    return () => {
      unsub();
    };
  }, [user.id]);

  // Automatic sync when connectivity returns
  useEffect(() => {
    if (online && queueItems.some((q) => q.status === 'queued' || q.status === 'failed')) {
      handleSyncNow();
    }
  }, [online]);

  const handleSyncNow = async () => {
    if (!isEffectiveOnline() || syncing) return;
    setSyncing(true);
    try {
      const result = await offlineSyncService.syncProducerQueue(user.id);
      if (result.syncedCount > 0) {
        setBannerMessage(
          lang === 'pt'
            ? `${result.syncedCount} registro(s) sincronizado(s) com sucesso.`
            : `${result.syncedCount} registro(s) sincronizado(s) correctamente.`
        );
      }
      await loadData();
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateFinca = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const forbidden = findForbiddenComplianceTerm(
      `${fincaName} ${shadeType} ${waterCare} ${respNotes} ${respNotesEn}`
    );
    if (forbidden) {
      setFormError(`${copy.complianceWarning} (${forbidden})`);
      return;
    }
    if (fincaFiles.length === 0) {
      setFormError(
        lang === 'pt'
          ? 'Adicione pelo menos 1 foto da finca (salva como File offline no IndexedDB).'
          : 'Agrega al menos 1 foto de la finca (se guarda como archivo offline en IndexedDB).'
      );
      return;
    }

    const parsedLat = lat.trim() ? Number(lat) : undefined;
    const parsedLng = lng.trim() ? Number(lng) : undefined;

    const { syncedImmediately } = await offlineSyncService.saveFincaWithOfflineSupport(
      {
        producerId: user.id,
        producerName: user.name,
        name: fincaName.trim(),
        country: country.trim(),
        region: region.trim(),
        municipality: municipality.trim(),
        altitudeMasl: Number(altitudeMasl) || 1600,
        totalAreaHa: Number(totalAreaHa) || 5,
        coordinates:
          parsedLat !== undefined &&
          parsedLng !== undefined &&
          !Number.isNaN(parsedLat) &&
          !Number.isNaN(parsedLng)
            ? { lat: parsedLat, lng: parsedLng }
            : undefined,
        shadeType: shadeType.trim(),
        waterCare: waterCare.trim(),
        responsibleManagementNotes: respNotes.trim(),
        responsibleManagementNotesEn: respNotesEn.trim() || undefined,
      },
      fincaFiles
    );

    setShowFincaForm(false);
    setFincaName('');
    setRegion('');
    setMunicipality('');
    setShadeType('');
    setWaterCare('');
    setRespNotes('');
    setRespNotesEn('');
    setLat('');
    setLng('');
    setFincaFiles([]);
    setBannerMessage(
      syncedImmediately
        ? lang === 'pt'
          ? 'Finca registrada e sincronizada.'
          : 'Finca registrada y sincronizada.'
        : lang === 'pt'
          ? 'Sem rede: finca e fotos salvas na fila offline (IndexedDB).'
          : 'Sin red: finca y fotos guardadas en la cola offline (IndexedDB).'
    );
    await loadData();
  };

  const handleCreateOriginLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const targetFinca = fincas.find((f) => f.id === selectedFincaId);
    if (!targetFinca) {
      setFormError(
        lang === 'pt' ? 'Registre ou selecione uma finca primeiro.' : 'Registra o selecciona una finca primero.'
      );
      return;
    }
    const forbidden = findForbiddenComplianceTerm(
      `${parcelName} ${varieties} ${processMethod} ${dryingMethod} ${responsiblePractices} ${story} ${storyEn}`
    );
    if (forbidden) {
      setFormError(`${copy.complianceWarning} (${forbidden})`);
      return;
    }
    if (lotFiles.length === 0) {
      setFormError(
        lang === 'pt'
          ? 'Adicione pelo menos 1 foto do lote ou colheita.'
          : 'Agrega al menos 1 foto del lote o cosecha.'
      );
      return;
    }

    const { lot, syncedImmediately } = await offlineSyncService.saveOriginLotWithOfflineSupport(
      {
        fincaId: targetFinca.id,
        producerId: user.id,
        producerName: user.name,
        parcelName: parcelName.trim(),
        harvestSeason: harvestSeason.trim(),
        varieties: varieties.trim(),
        processMethod: processMethod.trim(),
        harvestDate,
        dryingMethod: dryingMethod.trim(),
        estimatedWeightKg: Number(estimatedWeightKg) || 100,
        responsiblePractices: responsiblePractices.trim(),
        story: story.trim(),
        storyEn: storyEn.trim() || undefined,
      },
      lotFiles,
      targetFinca.name
    );

    setShowLotForm(false);
    setParcelName('');
    setVarieties('');
    setDryingMethod('');
    setResponsiblePractices('');
    setStory('');
    setStoryEn('');
    setLotFiles([]);
    setBannerMessage(
      syncedImmediately
        ? `${lang === 'pt' ? 'Lote sincronizado · Código:' : 'Lote sincronizado · Código:'} ${lot.code}`
        : `${lang === 'pt' ? 'Salvo offline na fila · Código local:' : 'Guardado offline en cola · Código:'} ${lot.code}`
    );
    await loadData();
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const pendingSyncCount = queueItems.filter((q) => q.status !== 'synced').length;

  return (
    <div className="space-y-6">
      {bannerMessage && (
        <div className="rounded-xl border border-[#2F9B6D]/30 bg-[#E7F3EE] px-4 py-3 text-xs font-medium text-[#164F3E] flex items-center justify-between gap-4">
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="text-[#164F3E] underline shrink-0"
          >
            {lang === 'pt' ? 'Fechar' : 'Cerrar'}
          </button>
        </div>
      )}

      {/* Offline queue callout when offline or items queued */}
      {(!online || pendingSyncCount > 0) && (
        <div className="rounded-xl border border-[#B8892D]/35 bg-[#FBF5E8] px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CloudOff className="w-4 h-4 text-[#B8892D] shrink-0" />
            <div className="text-xs text-[#14261F]">
              <span className="font-semibold">
                {!online
                  ? lang === 'pt'
                    ? 'Modo campo offline ativo.'
                    : 'Modo campo offline activo.'
                  : lang === 'pt'
                    ? `${pendingSyncCount} item(ns) na fila aguardando envio.`
                    : `${pendingSyncCount} elemento(s) en cola listos para enviar.`}
              </span>{' '}
              <span className="text-[#5C6B66]">
                {lang === 'pt'
                  ? 'Fincas, lotes e fotos em File ficam protegidos no IndexedDB até a rede voltar.'
                  : 'Fincas, lotes y fotos en archivo quedan guardados en IndexedDB hasta recuperar señal.'}
              </span>
            </div>
          </div>
          {online && pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B5E4A] transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? copy.syncing : copy.syncNow}</span>
            </button>
          )}
        </div>
      )}

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Fincas registradas' : 'Fincas registradas'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#14261F] tabular-nums">
                {fincas.length}
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Lotes de origem' : 'Lotes de origen'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#14261F] tabular-nums">
                {originLots.length}
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Pendentes na fila offline' : 'Pendientes en cola offline'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#B8892D] tabular-nums">
                {pendingSyncCount}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#14261F]">
                  {lang === 'pt'
                    ? 'Códigos de origem para compartilhar com torradores'
                    : 'Códigos de origen para compartir con tostadores'}
                </h2>
                <p className="text-xs text-[#5C6B66] mt-0.5">
                  {lang === 'pt'
                    ? 'Um lote de origem corresponde a uma parcela e uma temporada. Entregue o código ao torrador.'
                    : 'Cada lote de origen corresponde a una parcela y una temporada. Entrega el código al tostador.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('originLots');
                  setShowLotForm(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'pt' ? 'Novo lote de origem' : 'Nuevo lote de origen'}</span>
              </button>
            </div>

            {originLots.length === 0 ? (
              <p className="text-sm text-[#5C6B66] py-6 text-center">
                {lang === 'pt' ? 'Nenhum lote cadastrado ainda.' : 'Aún no hay lotes registrados.'}
              </p>
            ) : (
              <div className="divide-y divide-[rgba(20,38,31,0.08)]">
                {originLots.map((lot) => (
                  <div
                    key={lot.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[#164F3E]">
                          {lot.code}
                        </span>
                        <span className="text-[#5C6B66]">·</span>
                        <span className="text-sm font-medium text-[#14261F]">{lot.parcelName}</span>
                        <span className="text-[#5C6B66]">·</span>
                        <span className="text-xs text-[#5C6B66]">{lot.harvestSeason}</span>
                      </div>
                      <div className="text-xs text-[#5C6B66]">
                        {lot.varieties} · {lot.processMethod} · {lot.estimatedWeightKg} kg
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <SyncStatusLabel status={lot.syncStatus} lang={lang} />
                      <ApprovalStatusLabel status={lot.approvalStatus} lang={lang} />
                      <button
                        type="button"
                        onClick={() => handleCopyCode(lot.code)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[rgba(20,38,31,0.14)] px-2.5 py-1.5 text-xs font-medium text-[#14261F] hover:bg-[#F4F5F3]"
                      >
                        {copiedCode === lot.code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#2F9B6D]" />
                            <span>{lang === 'pt' ? 'Copiado' : 'Copiado'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{lang === 'pt' ? 'Copiar código' : 'Copiar código'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'fincas' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14261F]">
                {copy.nav.fincas}
              </h2>
              <p className="text-xs text-[#5C6B66]">
                {lang === 'pt'
                  ? 'Cadastro da finca funciona com ou sem internet. Coordenadas exatas são opcionais.'
                  : 'El registro de finca funciona con o sin internet. Las coordenadas exactas son opcionales.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowFincaForm((v) => !v);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'pt' ? 'Registrar finca' : 'Registrar finca'}</span>
            </button>
          </div>

          {showFincaForm && (
            <form
              onSubmit={handleCreateFinca}
              className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4"
            >
              <h3 className="font-display text-sm font-bold text-[#14261F]">
                {lang === 'pt' ? 'Nova finca (suporte offline)' : 'Nueva finca (soporte offline)'}
              </h3>

              {formError && (
                <div className="rounded-lg border border-[#B43F3B]/30 bg-[#FCEEEE] p-3 text-xs text-[#B43F3B]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Nome da finca *' : 'Nombre de la finca *'}
                  </label>
                  <input
                    required
                    value={fincaName}
                    onChange={(e) => setFincaName(e.target.value)}
                    placeholder="Finca Santa Clara"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'País *' : 'País *'}
                  </label>
                  <input
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Região / Departamento *' : 'Región / Departamento *'}
                  </label>
                  <input
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Huila"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Município *' : 'Municipio *'}
                  </label>
                  <input
                    required
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    placeholder="Pitalito"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Altitude (msnm) *' : 'Altitud (msnm) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={400}
                    max={3000}
                    value={altitudeMasl}
                    onChange={(e) => setAltitudeMasl(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Área total (ha) *' : 'Área total (ha) *'}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={totalAreaHa}
                    onChange={(e) => setTotalAreaHa(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Tipo de sombra *' : 'Tipo de sombra *'}
                  </label>
                  <input
                    required
                    value={shadeType}
                    onChange={(e) => setShadeType(e.target.value)}
                    placeholder="Guamo y bosque nativo"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Gestão da água *' : 'Manejo del agua *'}
                  </label>
                  <input
                    required
                    value={waterCare}
                    onChange={(e) => setWaterCare(e.target.value)}
                    placeholder="Tratamiento de aguas mieles y protección de nacimientos"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Latitude (opcional)' : 'Latitud (opcional)'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    placeholder="1.8124"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Longitude (opcional)' : 'Longitud (opcional)'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    placeholder="-75.8912"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Notas de manejo responsável *' : 'Notas de manejo responsable *'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={respNotes}
                    onChange={(e) => setRespNotes(e.target.value)}
                    placeholder="Cobertura vegetal, poda selectiva y cuidado de suelos..."
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C6B66] mb-1">
                    {lang === 'pt'
                      ? 'Tradução manual em inglês (opcional — ou automática no QR)'
                      : 'Traducción manual al inglés (opcional — o automática en el QR)'}
                  </label>
                  <textarea
                    rows={3}
                    value={respNotesEn}
                    onChange={(e) => setRespNotesEn(e.target.value)}
                    placeholder="Optional English version..."
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                  {lang === 'pt' ? 'Fotos da finca (File) *' : 'Fotos de la finca (Archivo) *'}
                </label>
                <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#1B5E4A]/40 bg-[#E7F3EE]/50 px-4 py-2.5 text-xs font-medium text-[#164F3E] cursor-pointer hover:bg-[#E7F3EE]">
                  <Camera className="w-4 h-4" />
                  <span>
                    {fincaFiles.length > 0
                      ? `${fincaFiles.length} archivo(s) seleccionado(s)`
                      : lang === 'pt'
                        ? 'Selecionar fotos da câmera ou galeria'
                        : 'Seleccionar fotos de cámara o galería'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => setFincaFiles(Array.from(e.target.files ?? []))}
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFincaForm(false)}
                  className="rounded-lg border border-[rgba(20,38,31,0.14)] px-4 py-2 text-xs font-medium text-[#5C6B66]"
                >
                  {lang === 'pt' ? 'Cancelar' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
                >
                  {online
                    ? lang === 'pt'
                      ? 'Salvar e enviar'
                      : 'Guardar y enviar'
                    : lang === 'pt'
                      ? 'Salvar na fila offline'
                      : 'Guardar en cola offline'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {fincas.map((finca) => (
              <div
                key={finca.id}
                className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white overflow-hidden"
              >
                {finca.photos[0] && (
                  <PhotoPreview photo={finca.photos[0]} alt={finca.name} className="w-full h-44 object-cover" />
                )}
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#14261F]">
                        {finca.name}
                      </h3>
                      <p className="text-xs text-[#5C6B66]">
                        {finca.municipality}, {finca.region} · {finca.country} ·{' '}
                        <span className="font-mono tabular-nums">{finca.altitudeMasl} msnm</span>
                      </p>
                    </div>
                    <SyncStatusLabel status={finca.syncStatus} lang={lang} />
                  </div>

                  <p className="text-xs text-[#5C6B66] leading-relaxed">
                    {finca.responsibleManagementNotes}
                  </p>

                  {finca.coordinates && (
                    <div className="flex items-center gap-1.5 text-xs font-mono text-[#5C6B66] tabular-nums">
                      <MapPin className="w-3.5 h-3.5 text-[#1B5E4A]" />
                      <span>
                        {finca.coordinates.lat.toFixed(4)}, {finca.coordinates.lng.toFixed(4)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'originLots' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14261F]">
                {copy.nav.originLots}
              </h2>
              <p className="text-xs text-[#5C6B66]">
                {lang === 'pt'
                  ? '1 lote de origem = 1 parcela + 1 temporada. Vários torradores podem vincular o mesmo código.'
                  : '1 lote de origen = 1 parcela + 1 temporada. Varios tostadores pueden vincular el mismo código.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowLotForm((v) => !v);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'pt' ? 'Registrar lote de origem' : 'Registrar lote de origen'}</span>
            </button>
          </div>

          {showLotForm && (
            <form
              onSubmit={handleCreateOriginLot}
              className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4"
            >
              <h3 className="font-display text-sm font-bold text-[#14261F]">
                {lang === 'pt' ? 'Novo lote de origem' : 'Nuevo lote de origen'}
              </h3>

              {formError && (
                <div className="rounded-lg border border-[#B43F3B]/30 bg-[#FCEEEE] p-3 text-xs text-[#B43F3B]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">Finca *</label>
                  <select
                    required
                    value={selectedFincaId}
                    onChange={(e) => setSelectedFincaId(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3 py-2 text-sm"
                  >
                    {fincas.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Parcela *' : 'Parcela *'}
                  </label>
                  <input
                    required
                    value={parcelName}
                    onChange={(e) => setParcelName(e.target.value)}
                    placeholder="Parcela El Bosque"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Temporada / Safra *' : 'Temporada / Cosecha *'}
                  </label>
                  <input
                    required
                    value={harvestSeason}
                    onChange={(e) => setHarvestSeason(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Variedades *' : 'Variedades *'}
                  </label>
                  <input
                    required
                    value={varieties}
                    onChange={(e) => setVarieties(e.target.value)}
                    placeholder="Geisha, Sidra"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Benefício úmido / Processo *' : 'Beneficio húmedo / Proceso *'}
                  </label>
                  <input
                    required
                    value={processMethod}
                    onChange={(e) => setProcessMethod(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Data da colheita *' : 'Fecha de cosecha *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Método de secagem *' : 'Método de secado *'}
                  </label>
                  <input
                    required
                    value={dryingMethod}
                    onChange={(e) => setDryingMethod(e.target.value)}
                    placeholder="Camas elevadas 18 días"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'Peso estimado (kg pergaminho) *' : 'Peso estimado (kg pergamino) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={estimatedWeightKg}
                    onChange={(e) => setEstimatedWeightKg(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261F] mb-1">
                  {lang === 'pt' ? 'Práticas de manejo responsável *' : 'Prácticas de manejo responsable *'}
                </label>
                <textarea
                  required
                  rows={2}
                  value={responsiblePractices}
                  onChange={(e) => setResponsiblePractices(e.target.value)}
                  placeholder="Recolección selectiva, compostaje de pulpa..."
                  className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1">
                    {lang === 'pt' ? 'História do lote (ES/PT) *' : 'Historia del lote (ES) *'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={story}
                    onChange={(e) => setStory(e.target.value)}
                    placeholder="Qué hace especial esta parcela y temporada..."
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C6B66] mb-1">
                    {lang === 'pt' ? 'História em inglês (opcional)' : 'Historia en inglés (opcional)'}
                  </label>
                  <textarea
                    rows={3}
                    value={storyEn}
                    onChange={(e) => setStoryEn(e.target.value)}
                    placeholder="Optional English story..."
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                  {lang === 'pt' ? 'Fotos do lote / colheita (File) *' : 'Fotos del lote / cosecha (Archivo) *'}
                </label>
                <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#1B5E4A]/40 bg-[#E7F3EE]/50 px-4 py-2.5 text-xs font-medium text-[#164F3E] cursor-pointer hover:bg-[#E7F3EE]">
                  <Camera className="w-4 h-4" />
                  <span>
                    {lotFiles.length > 0
                      ? `${lotFiles.length} archivo(s) seleccionado(s)`
                      : lang === 'pt'
                        ? 'Selecionar fotos'
                        : 'Seleccionar fotos'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => setLotFiles(Array.from(e.target.files ?? []))}
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLotForm(false)}
                  className="rounded-lg border border-[rgba(20,38,31,0.14)] px-4 py-2 text-xs font-medium text-[#5C6B66]"
                >
                  {lang === 'pt' ? 'Cancelar' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
                >
                  {online
                    ? lang === 'pt'
                      ? 'Salvar e enviar lote'
                      : 'Guardar y enviar lote'
                    : lang === 'pt'
                      ? 'Salvar na fila offline'
                      : 'Guardar en cola offline'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {originLots.map((lot) => {
              const finca = fincas.find((f) => f.id === lot.fincaId);
              return (
                <div
                  key={lot.id}
                  className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white overflow-hidden flex flex-col"
                >
                  {lot.photos[0] && (
                    <PhotoPreview
                      photo={lot.photos[0]}
                      alt={lot.parcelName}
                      className="w-full h-44 object-cover"
                    />
                  )}
                  <div className="p-5 space-y-3 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-[#164F3E]">
                        {lot.code}
                      </span>
                      <div className="flex items-center gap-3">
                        <SyncStatusLabel status={lot.syncStatus} lang={lang} />
                        <ApprovalStatusLabel status={lot.approvalStatus} lang={lang} />
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-[#14261F]">
                        {lot.parcelName}
                      </h3>
                      <p className="text-xs text-[#5C6B66]">
                        {finca?.name} · {lot.harvestSeason} · {lot.varieties}
                      </p>
                    </div>

                    <p className="text-xs text-[#5C6B66] leading-relaxed">{lot.story}</p>

                    {lot.rejectionNote && (
                      <div className="rounded-lg bg-[#FCEEEE] px-3 py-2 text-xs text-[#B43F3B]">
                        {lot.rejectionNote}
                      </div>
                    )}
                  </div>
                  <div className="px-5 py-3 border-t border-[rgba(20,38,31,0.08)] flex items-center justify-between text-xs text-[#5C6B66]">
                    <span className="tabular-nums">{lot.estimatedWeightKg} kg</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(lot.code)}
                      className="inline-flex items-center gap-1 font-medium text-[#164F3E] hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>
                        {copiedCode === lot.code
                          ? lang === 'pt'
                            ? 'Copiado'
                            : 'Copiado'
                          : lang === 'pt'
                            ? 'Copiar código'
                            : 'Copiar código'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'offlineQueue' && (
        <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#14261F]">
                {lang === 'pt' ? 'Fila de sincronização offline (IndexedDB)' : 'Cola de sincronización offline (IndexedDB)'}
              </h2>
              <p className="text-xs text-[#5C6B66]">
                {lang === 'pt'
                  ? 'Armazena fincas, lotes e fotos como arquivos File reais até a conexão retornar.'
                  : 'Almacena fincas, lotes y fotos como archivos File reales hasta recuperar la conexión.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={!online || syncing || pendingSyncCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A] disabled:opacity-50"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{syncing ? copy.syncing : copy.syncNow}</span>
            </button>
          </div>

          {queueItems.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Sprout className="w-7 h-7 text-[#2F9B6D] mx-auto" />
              <p className="text-sm font-medium text-[#14261F]">
                {lang === 'pt'
                  ? 'Fila limpa. Todos os registros foram sincronizados.'
                  : 'Cola al día. Todos los registros están sincronizados.'}
              </p>
              <p className="text-xs text-[#5C6B66]">
                {lang === 'pt'
                  ? 'Use "Simular sem rede" no menu lateral para testar o envio offline.'
                  : 'Usa "Simular sin red" en la barra lateral para probar la captura sin conexión.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[rgba(20,38,31,0.08)]">
              {queueItems.map((item) => (
                <div
                  key={item.queueId}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-[#14261F]">
                      {item.entityType === 'finca'
                        ? `Finca: ${(item.payload as Finca).name}`
                        : `Lote ${(item.payload as OriginLot).code}: ${(item.payload as OriginLot).parcelName}`}
                    </div>
                    <div className="text-xs text-[#5C6B66] font-mono tabular-nums">
                      {item.mediaIds.length} archivo(s) en IndexedDB · intentos: {item.attempts}
                    </div>
                  </div>
                  <SyncStatusLabel
                    status={
                      item.status === 'queued'
                        ? 'local_queued'
                        : item.status === 'syncing'
                          ? 'syncing'
                          : item.status === 'failed'
                            ? 'sync_error'
                            : 'synced'
                    }
                    lang={lang}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
