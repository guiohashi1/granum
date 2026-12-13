import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Languages,
  Link2,
  Plus,
  Search,
  WifiOff,
} from 'lucide-react';
import {
  granumStore,
  subscribeStore,
  translationService,
} from '../services/granumService';
import { internalCopy } from '../i18n/translations';
import {
  findForbiddenComplianceTerm,
  type Finca,
  type GranumUser,
  type InternalLang,
  type OriginLot,
  type RoastLot,
} from '../types/granum';
import { ApprovalStatusLabel } from './StatusIndicator';
import { QrStickerPanel } from './QrStickerPanel';

export type RoasterTab = 'overview' | 'linkOrigin' | 'roastLots' | 'stickers';

interface RoasterWorkspaceProps {
  user: GranumUser;
  lang: InternalLang;
  activeTab: RoasterTab;
  onSelectTab: (tab: RoasterTab) => void;
  online: boolean;
  onOpenPublicPage: (publicId: string) => void;
}

export const RoasterWorkspace: React.FC<RoasterWorkspaceProps> = ({
  user,
  lang,
  activeTab,
  onSelectTab,
  online,
  onOpenPublicPage,
}) => {
  const copy = internalCopy[lang];
  const [roastLots, setRoastLots] = useState<RoastLot[]>([]);
  const [originLots, setOriginLots] = useState<OriginLot[]>([]);
  const [fincas, setFincas] = useState<Finca[]>([]);
  const [selectedStickerId, setSelectedStickerId] = useState<string>('');

  // Link Origin & Create Roast form state
  const [codeQuery, setCodeQuery] = useState('GRN-26-ESP-01');
  const [lookupResult, setLookupResult] = useState<{ originLot: OriginLot; finca: Finca } | null>(
    null
  );
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  // Dry milling
  const [hullingDate, setHullingDate] = useState('2026-10-20');
  const [moisturePct, setMoisturePct] = useState('10.8');
  const [waterActivity, setWaterActivity] = useState('0.56');
  const [screenSize, setScreenSize] = useState('Malla 16–18');
  const [defectCount350g, setDefectCount350g] = useState('1');
  const [greenWeightKg, setGreenWeightKg] = useState('120');

  // Roast
  const [roastDate, setRoastDate] = useState('2026-11-05');
  const [roastLevel, setRoastLevel] = useState('Medio-Claro (Filtro)');
  const [batchWeightKg, setBatchWeightKg] = useState('15');
  const [dropTempC, setDropTempC] = useState('204');
  const [developmentTimePct, setDevelopmentTimePct] = useState('15.2');
  const [totalRoastTimeSec, setTotalRoastTimeSec] = useState('590');
  const [roastNotes, setRoastNotes] = useState('');
  const [roastNotesEn, setRoastNotesEn] = useState('');

  // Cupping
  const [scoreSca, setScoreSca] = useState('87.25');
  const [fragrance, setFragrance] = useState('');
  const [flavor, setFlavor] = useState('');
  const [acidity, setAcidity] = useState('');
  const [body, setBody] = useState('');
  const [aftertaste, setAftertaste] = useState('');
  const [tastingDescriptorsRaw, setTastingDescriptorsRaw] = useState('Cítricos, Panela, Jazmín');
  const [tastingNotes, setTastingNotes] = useState('');
  const [tastingNotesEn, setTastingNotesEn] = useState('');
  const [roastFiles, setRoastFiles] = useState<File[]>([]);

  const loadData = () => {
    const mine = granumStore.getRoasterLots(user.id);
    setRoastLots(mine);
    setOriginLots(granumStore.getAllOriginLots());
    setFincas(granumStore.getAllFincas());
    if (!selectedStickerId && mine.length > 0) {
      setSelectedStickerId(mine[0].id);
    }
  };

  useEffect(() => {
    loadData();
    setLookupResult(granumStore.lookupOriginLotByCode(codeQuery));
    const unsub = subscribeStore(loadData);
    return () => {
      unsub();
    };
  }, [user.id]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const found = granumStore.lookupOriginLotByCode(codeQuery);
    if (!found) {
      setLookupResult(null);
      setLookupError(
        lang === 'pt'
          ? 'Código de lote de origem não encontrado. Solicite o código ao productor.'
          : 'Código de lote de origen no encontrado. Solicita el código al productor.'
      );
      return;
    }
    setLookupResult(found);
  };

  const handleAutoTranslateNotes = async () => {
    setFormError(null);
    setTranslating(true);
    try {
      const { translations, error } = await translationService.translateFieldsToEnglish(
        `draft-${user.id}-${Date.now()}`,
        {
          roastNotes,
          tastingNotes,
        }
      );
      if (error) {
        setFormError(error);
      } else {
        if (translations.roastNotes) setRoastNotesEn(translations.roastNotes);
        if (translations.tastingNotes) setTastingNotesEn(translations.tastingNotes);
      }
    } finally {
      setTranslating(false);
    }
  };

  const handleCreateRoastLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!lookupResult) {
      setFormError(
        lang === 'pt' ? 'Valide um código de origem antes de salvar.' : 'Valida un código de origen primero.'
      );
      return;
    }
    const forbidden = findForbiddenComplianceTerm(
      `${roastNotes} ${roastNotesEn} ${tastingNotes} ${tastingNotesEn} ${tastingDescriptorsRaw}`
    );
    if (forbidden) {
      setFormError(`${copy.complianceWarning} (${forbidden})`);
      return;
    }

    try {
      const created = await granumStore.createRoastLotOnline(
        {
          roasterId: user.id,
          roasterName: user.name,
          roasteryName: user.organization,
          roasteryCity: user.city || 'Colombia',
          originLotCode: lookupResult.originLot.code,
          dryMilling: {
            hullingDate,
            moisturePct: Number(moisturePct),
            waterActivity: Number(waterActivity),
            screenSize: screenSize.trim(),
            defectCount350g: Number(defectCount350g),
            greenWeightKg: Number(greenWeightKg),
          },
          roast: {
            roastDate,
            roastLevel: roastLevel.trim(),
            batchWeightKg: Number(batchWeightKg),
            dropTempC: Number(dropTempC),
            developmentTimePct: Number(developmentTimePct),
            totalRoastTimeSec: Number(totalRoastTimeSec),
            roastNotes: roastNotes.trim(),
            roastNotesEn: roastNotesEn.trim() || undefined,
          },
          cupping: {
            scoreSca: scoreSca.trim() ? Number(scoreSca) : undefined,
            fragrance: fragrance.trim(),
            flavor: flavor.trim(),
            acidity: acidity.trim(),
            body: body.trim(),
            aftertaste: aftertaste.trim(),
            tastingDescriptors: tastingDescriptorsRaw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            tastingNotes: tastingNotes.trim(),
            tastingNotesEn: tastingNotesEn.trim() || undefined,
          },
        },
        roastFiles
      );

      setSelectedStickerId(created.id);
      setRoastNotes('');
      setRoastNotesEn('');
      setTastingNotes('');
      setTastingNotesEn('');
      setRoastFiles([]);
      onSelectTab('roastLots');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al guardar');
    }
  };

  const approvedCount = roastLots.filter((r) =>
    granumStore.canDownloadQrSticker(
      r,
      originLots.find((o) => o.code === r.originLotCode)
    )
  ).length;

  const selectedStickerLot = roastLots.find((r) => r.id === selectedStickerId) ?? roastLots[0] ?? null;
  const selectedOrigin = selectedStickerLot
    ? originLots.find((o) => o.code === selectedStickerLot.originLotCode) ?? null
    : null;
  const selectedFinca = selectedOrigin
    ? fincas.find((f) => f.id === selectedOrigin.fincaId) ?? null
    : null;

  return (
    <div className="space-y-6">
      {!online && (
        <div className="rounded-xl border border-[#B43F3B]/30 bg-[#FCEEEE] px-4 py-3.5 flex items-center gap-3 text-xs text-[#B43F3B]">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'pt'
              ? 'O módulo Tostador opera exclusivamente online. Restaure a conexão para vincular origens ou registrar torras.'
              : 'El módulo de Tostador opera exclusivamente en línea. Restaura la conexión para vincular orígenes o registrar tuestes.'}
          </span>
        </div>
      )}

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Lotes de torra vinculados' : 'Lotes de tostación vinculados'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#14261F] tabular-nums">
                {roastLots.length}
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Stickers QR liberados' : 'Stickers QR liberados'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#2F9B6D] tabular-nums">
                {approvedCount}
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#5C6B66]">
                {lang === 'pt' ? 'Aguardando aprovação' : 'En revisión'}
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#B8892D] tabular-nums">
                {roastLots.filter((r) => r.approvalStatus === 'pending').length}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#14261F]">
                  {lang === 'pt' ? 'Seus lotes de torra' : 'Tus lotes de tostación'}
                </h2>
                <p className="text-xs text-[#5C6B66]">
                  {lang === 'pt'
                    ? 'Cada QR é único por lote de torra e só ativa após dupla aprovação (origem + torra).'
                    : 'Cada QR es único por lote de tostación y solo se activa tras doble aprobación (origen + tueste).'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('linkOrigin')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{copy.nav.linkOrigin}</span>
              </button>
            </div>

            <div className="divide-y divide-[rgba(20,38,31,0.08)]">
              {roastLots.map((lot) => {
                const origin = originLots.find((o) => o.code === lot.originLotCode);
                const unlocked = granumStore.canDownloadQrSticker(lot, origin);
                return (
                  <div
                    key={lot.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#164F3E]">
                          {lot.originLotCode}
                        </span>
                        <span className="text-[#5C6B66]">/</span>
                        <span className="text-sm font-semibold text-[#14261F]">
                          {origin?.parcelName || 'Origen'} · {lot.roast.roastLevel}
                        </span>
                      </div>
                      <div className="text-xs text-[#5C6B66] tabular-nums">
                        {lot.roast.roastDate} · {lot.roast.batchWeightKg} kg · SCA{' '}
                        {lot.cupping.scoreSca ?? '—'}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-1.5 text-xs text-[#5C6B66]">
                        <span>{lang === 'pt' ? 'Origem:' : 'Origen:'}</span>
                        <ApprovalStatusLabel
                          status={origin?.approvalStatus ?? 'pending'}
                          lang={lang}
                        />
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#5C6B66]">
                        <span>{lang === 'pt' ? 'Torra:' : 'Tueste:'}</span>
                        <ApprovalStatusLabel status={lot.approvalStatus} lang={lang} />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStickerId(lot.id);
                          onSelectTab('stickers');
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                          unlocked
                            ? 'bg-[#164F3E] text-white hover:bg-[#1B5E4A]'
                            : 'border border-[rgba(20,38,31,0.14)] text-[#5C6B66]'
                        }`}
                      >
                        {unlocked
                          ? lang === 'pt'
                            ? 'Baixar sticker'
                            : 'Descargar sticker'
                          : lang === 'pt'
                            ? 'Ver bloqueio'
                            : 'Ver estado'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {activeTab === 'linkOrigin' && (
        <div className="space-y-5">
          {/* Step 1: Lookup origin code */}
          <form
            onSubmit={handleLookup}
            className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-base font-bold text-[#14261F]">
                {lang === 'pt' ? '1. Buscar código do lote de origem' : '1. Buscar código del lote de origen'}
              </h2>
              <p className="text-xs text-[#5C6B66] mt-0.5">
                {lang === 'pt'
                  ? 'Ex.: GRN-26-ESP-01 ou GRN-26-ESP-02. Vários torradores podem se vincular ao mesmo código.'
                  : 'Ej.: GRN-26-ESP-01 o GRN-26-ESP-02. Varios tostadores pueden vincularse al mismo código.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#5C6B66] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={codeQuery}
                  onChange={(e) => setCodeQuery(e.target.value)}
                  placeholder="GRN-26-ESP-01"
                  className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] pl-9 pr-3 py-2 text-sm font-mono uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={!online}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A] disabled:opacity-50"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{lang === 'pt' ? 'Validar código' : 'Validar código'}</span>
              </button>
            </div>

            {lookupError && (
              <div className="rounded-lg bg-[#FCEEEE] px-3.5 py-2.5 text-xs text-[#B43F3B]">
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <div className="rounded-lg border border-[#1B5E4A]/25 bg-[#E7F3EE]/60 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#14261F]">
                    <CheckCircle2 className="w-4 h-4 text-[#2F9B6D]" />
                    <span>
                      {lookupResult.finca.name} · {lookupResult.originLot.parcelName}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C6B66]">
                    {lookupResult.originLot.producerName} · {lookupResult.originLot.varieties} ·{' '}
                    {lookupResult.originLot.processMethod} ·{' '}
                    <span className="font-mono tabular-nums">
                      {lookupResult.finca.altitudeMasl} msnm
                    </span>
                  </p>
                </div>
                <ApprovalStatusLabel status={lookupResult.originLot.approvalStatus} lang={lang} />
              </div>
            )}
          </form>

          {/* Step 2: Dry milling, Roast & Cupping */}
          {lookupResult && (
            <form
              onSubmit={handleCreateRoastLot}
              className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-[#14261F]">
                  {lang === 'pt'
                    ? '2. Registrar benefício seco, torra e notas de xícara'
                    : '2. Registrar beneficio seco, tueste y notas de cata'}
                </h2>
                <button
                  type="button"
                  onClick={handleAutoTranslateNotes}
                  disabled={!online || translating || (!roastNotes.trim() && !tastingNotes.trim())}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E86AB]/30 bg-[#EBF5F9] px-3 py-1.5 text-xs font-medium text-[#2E86AB] hover:bg-[#dceef5] disabled:opacity-50"
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>
                    {translating
                      ? lang === 'pt'
                        ? 'Traduzindo...'
                        : 'Traduciendo...'
                      : lang === 'pt'
                        ? 'Traduzir notas para inglês'
                        : 'Traducir notas al inglés'}
                  </span>
                </button>
              </div>

              {formError && (
                <div className="rounded-lg bg-[#FCEEEE] px-3.5 py-2.5 text-xs text-[#B43F3B]">
                  {formError}
                </div>
              )}

              {/* Dry milling */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-[#1B5E4A] uppercase tracking-wider">
                  {lang === 'pt' ? 'Benefício seco' : 'Beneficio seco'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Data trilha *' : 'Fecha trilla *'}
                    </label>
                    <input
                      type="date"
                      required
                      value={hullingDate}
                      onChange={(e) => setHullingDate(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Umidade % *' : 'Humedad % *'}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={moisturePct}
                      onChange={(e) => setMoisturePct(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">aw *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={waterActivity}
                      onChange={(e) => setWaterActivity(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Peneira *' : 'Malla *'}
                    </label>
                    <input
                      required
                      value={screenSize}
                      onChange={(e) => setScreenSize(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Defeitos / 350g *' : 'Defectos / 350g *'}
                    </label>
                    <input
                      type="number"
                      required
                      value={defectCount350g}
                      onChange={(e) => setDefectCount350g(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Verde (kg) *' : 'Oro/Verde (kg) *'}
                    </label>
                    <input
                      type="number"
                      required
                      value={greenWeightKg}
                      onChange={(e) => setGreenWeightKg(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Roast Profile */}
              <div className="space-y-3 pt-4 border-t border-[rgba(20,38,31,0.08)]">
                <h3 className="text-xs font-bold text-[#1B5E4A] uppercase tracking-wider">
                  {lang === 'pt' ? 'Perfil de torra' : 'Perfil de tostación'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Data torra *' : 'Fecha tueste *'}
                    </label>
                    <input
                      type="date"
                      required
                      value={roastDate}
                      onChange={(e) => setRoastDate(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Nível / Perfil *' : 'Nivel / Perfil *'}
                    </label>
                    <input
                      required
                      value={roastLevel}
                      onChange={(e) => setRoastLevel(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Lote (kg) *' : 'Bache (kg) *'}
                    </label>
                    <input
                      type="number"
                      required
                      value={batchWeightKg}
                      onChange={(e) => setBatchWeightKg(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      Drop °C *
                    </label>
                    <input
                      type="number"
                      required
                      value={dropTempC}
                      onChange={(e) => setDropTempC(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      DTR % *
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={developmentTimePct}
                      onChange={(e) => setDevelopmentTimePct(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Notas de torra *' : 'Notas de tueste *'}
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={roastNotes}
                      onChange={(e) => setRoastNotes(e.target.value)}
                      placeholder="Desarrollo equilibrado buscando dulzor y limpieza..."
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C6B66] mb-1">
                      {lang === 'pt' ? 'Notas de torra (EN opcional)' : 'Notas de tueste (EN opcional)'}
                    </label>
                    <textarea
                      rows={2}
                      value={roastNotesEn}
                      onChange={(e) => setRoastNotesEn(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Cupping */}
              <div className="space-y-3 pt-4 border-t border-[rgba(20,38,31,0.08)]">
                <h3 className="text-xs font-bold text-[#1B5E4A] uppercase tracking-wider">
                  {lang === 'pt' ? 'Prova de xícara' : 'Notas de cata'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Pontuação SCA (opcional)' : 'Puntaje SCA (opcional)'}
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      value={scoreSca}
                      onChange={(e) => setScoreSca(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Descritores (vírgula) *' : 'Descriptores (coma) *'}
                    </label>
                    <input
                      required
                      value={tastingDescriptorsRaw}
                      onChange={(e) => setTastingDescriptorsRaw(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Fragrância / Aroma *' : 'Fragancia / Aroma *'}
                    </label>
                    <input
                      required
                      value={fragrance}
                      onChange={(e) => setFragrance(e.target.value)}
                      placeholder="Flor de café y caramelo"
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Sabor *' : 'Sabor *'}
                    </label>
                    <input
                      required
                      value={flavor}
                      onChange={(e) => setFlavor(e.target.value)}
                      placeholder="Mandarina y miel"
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Acidez *' : 'Acidez *'}
                    </label>
                    <input
                      required
                      value={acidity}
                      onChange={(e) => setAcidity(e.target.value)}
                      placeholder="Brillante cítrica"
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Corpo / Retrogosto *' : 'Cuerpo / Postgusto *'}
                    </label>
                    <input
                      required
                      value={`${body}${aftertaste ? ` · ${aftertaste}` : ''}`}
                      onChange={(e) => {
                        setBody(e.target.value);
                        setAftertaste('Limpio y dulce');
                      }}
                      placeholder="Sedoso, final dulce"
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1">
                      {lang === 'pt' ? 'Resumo sensorial *' : 'Resumen sensorial *'}
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={tastingNotes}
                      onChange={(e) => setTastingNotes(e.target.value)}
                      placeholder="Taza limpia, dulce y balanceada para filtro..."
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C6B66] mb-1">
                      {lang === 'pt' ? 'Resumo sensorial (EN opcional)' : 'Resumen sensorial (EN opcional)'}
                    </label>
                    <textarea
                      rows={2}
                      value={tastingNotesEn}
                      onChange={(e) => setTastingNotesEn(e.target.value)}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#1B5E4A]/40 bg-[#E7F3EE]/50 px-4 py-2 text-xs font-medium text-[#164F3E] cursor-pointer hover:bg-[#E7F3EE]">
                    <Camera className="w-4 h-4" />
                    <span>
                      {roastFiles.length > 0
                        ? `${roastFiles.length} foto(s) seleccionada(s)`
                        : lang === 'pt'
                          ? 'Foto da torra (opcional)'
                          : 'Foto del tueste (opcional)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => setRoastFiles(Array.from(e.target.files ?? []))}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!online}
                  className="rounded-lg bg-[#164F3E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1B5E4A] disabled:opacity-50"
                >
                  {lang === 'pt' ? 'Enviar lote para aprovação' : 'Enviar lote a aprobación'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {activeTab === 'roastLots' && (
        <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#14261F]">
            {copy.nav.roastLots}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[rgba(20,38,31,0.09)] text-xs font-semibold text-[#5C6B66]">
                  <th className="py-2.5 pr-4">{lang === 'pt' ? 'Código Origem' : 'Código Origen'}</th>
                  <th className="py-2.5 pr-4">{lang === 'pt' ? 'Finca / Parcela' : 'Finca / Parcela'}</th>
                  <th className="py-2.5 pr-4">{lang === 'pt' ? 'Torra' : 'Tueste'}</th>
                  <th className="py-2.5 pr-4">{lang === 'pt' ? 'Aprovação Origem' : 'Aprob. Origen'}</th>
                  <th className="py-2.5 pr-4">{lang === 'pt' ? 'Aprovação Torra' : 'Aprob. Tueste'}</th>
                  <th className="py-2.5 text-right">{lang === 'pt' ? 'Sticker' : 'Sticker'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(20,38,31,0.07)] text-xs">
                {roastLots.map((lot) => {
                  const origin = originLots.find((o) => o.code === lot.originLotCode);
                  const finca = origin ? fincas.find((f) => f.id === origin.fincaId) : null;
                  const unlocked = granumStore.canDownloadQrSticker(lot, origin);
                  return (
                    <tr key={lot.id} className="hover:bg-[#F7F8F6]">
                      <td className="py-3 pr-4 font-mono font-semibold text-[#164F3E]">
                        {lot.originLotCode}
                      </td>
                      <td className="py-3 pr-4 text-[#14261F]">
                        {finca?.name} · {origin?.parcelName}
                      </td>
                      <td className="py-3 pr-4 text-[#5C6B66]">
                        {lot.roast.roastLevel} · <span className="tabular-nums">{lot.roast.batchWeightKg} kg</span>
                      </td>
                      <td className="py-3 pr-4">
                        <ApprovalStatusLabel status={origin?.approvalStatus ?? 'pending'} lang={lang} />
                      </td>
                      <td className="py-3 pr-4">
                        <ApprovalStatusLabel status={lot.approvalStatus} lang={lang} />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStickerId(lot.id);
                            onSelectTab('stickers');
                          }}
                          className="font-medium text-[#2E86AB] hover:underline"
                        >
                          {unlocked
                            ? lang === 'pt'
                              ? 'Ver / Baixar QR'
                              : 'Ver / Descargar QR'
                            : lang === 'pt'
                              ? 'Bloqueado'
                              : 'Bloqueado'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'stickers' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-4 flex flex-wrap items-center justify-between gap-3 no-print">
            <label className="text-xs font-medium text-[#14261F]">
              {lang === 'pt' ? 'Selecionar lote de torra:' : 'Seleccionar lote de tostación:'}
            </label>
            <select
              value={selectedStickerLot?.id || ''}
              onChange={(e) => setSelectedStickerId(e.target.value)}
              className="rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3 py-2 text-xs font-medium text-[#14261F]"
            >
              {roastLots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.originLotCode} · {lot.roast.roastLevel} ({lot.publicId})
                </option>
              ))}
            </select>
          </div>

          {selectedStickerLot ? (
            <QrStickerPanel
              roastLot={selectedStickerLot}
              originLot={selectedOrigin}
              finca={selectedFinca}
              unlocked={granumStore.canDownloadQrSticker(selectedStickerLot, selectedOrigin)}
              lang={lang}
              onOpenPublicPage={onOpenPublicPage}
            />
          ) : (
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-8 text-center text-sm text-[#5C6B66]">
              {lang === 'pt' ? 'Nenhum lote de torra disponível.' : 'No hay lotes de tostación aún.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
