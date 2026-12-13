import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
  Flame,
  Lock,
  MapPin,
  Share2,
  Sprout,
} from 'lucide-react';
import { granumStore, subscribeStore, translationService } from '../services/granumService';
import { certivoTheme } from '../theme/certivo';
import { publicCopy } from '../i18n/translations';
import type { PublicLang, PublicTraceabilityBundle, PublicViewLevel } from '../types/granum';
import { PhotoPreview } from './PhotoPreview';

interface PublicLotPageProps {
  publicId: string;
  onBackToApp: () => void;
}

export const PublicLotPage: React.FC<PublicLotPageProps> = ({ publicId, onBackToApp }) => {
  const [bundle, setBundle] = useState<PublicTraceabilityBundle | null>(() =>
    granumStore.getPublicLotById(publicId)
  );
  const [lang, setLang] = useState<PublicLang>('es');
  const [level, setLevel] = useState<PublicViewLevel>('curioso');
  const [autoEn, setAutoEn] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const refresh = () => setBundle(granumStore.getPublicLotById(publicId));
    refresh();
    const unsub = subscribeStore(refresh);
    return () => {
      unsub();
    };
  }, [publicId]);

  useEffect(() => {
    if (!bundle || lang !== 'en') return;

    const { finca, originLot, roastLot } = bundle;
    const missing: Record<string, string> = {};
    if (!originLot.storyEn && originLot.story) missing.story = originLot.story;
    if (!originLot.responsiblePracticesEn && originLot.responsiblePractices) {
      missing.responsiblePractices = originLot.responsiblePractices;
    }
    if (!finca.responsibleManagementNotesEn && finca.responsibleManagementNotes) {
      missing.fincaStewardship = finca.responsibleManagementNotes;
    }
    if (!roastLot.roast.roastNotesEn && roastLot.roast.roastNotes) {
      missing.roastNotes = roastLot.roast.roastNotes;
    }
    if (!roastLot.cupping.tastingNotesEn && roastLot.cupping.tastingNotes) {
      missing.tastingNotes = roastLot.cupping.tastingNotes;
    }
    if (originLot.processMethod) missing.processMethod = originLot.processMethod;
    if (originLot.dryingMethod) missing.dryingMethod = originLot.dryingMethod;
    if (roastLot.roast.roastLevel) missing.roastLevel = roastLot.roast.roastLevel;

    if (Object.keys(missing).length === 0) return;

    let cancelled = false;
    setTranslating(true);
    translationService
      .translateFieldsToEnglish(`public-${roastLot.publicId}`, missing)
      .then((res) => {
        if (!cancelled) {
          setAutoEn(res.translations);
        }
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bundle, lang]);

  const copy = publicCopy[lang];

  const handleShare = async () => {
    const cleanUrl = `${window.location.origin}/q/${publicId}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: bundle ? `${bundle.finca.name} · GRANUM` : 'GRANUM',
          url: cleanUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(cleanUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!bundle) {
    return (
      <div className="min-h-screen flex flex-col">
        <header className="w-full border-b border-[rgba(20,38,31,0.09)] bg-white">
          <div className="max-w-[960px] mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg font-bold text-[#14261F]">GRANUM</span>
              <span className="text-xs text-[#5C6B66]">by Certivo</span>
            </div>
            <div className="inline-flex items-center rounded-lg border border-[rgba(20,38,31,0.12)] bg-[#F4F5F3] p-0.5">
              {(['es', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md uppercase ${
                    lang === l ? 'bg-white text-[#14261F] shadow-xs' : 'text-[#5C6B66]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-7 text-center space-y-4">
            <div className="w-11 h-11 rounded-full bg-[#FBF5E8] text-[#B8892D] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-lg font-bold text-[#14261F]">
              {copy.unavailableTitle}
            </h1>
            <p className="text-sm text-[#5C6B66] leading-relaxed">{copy.unavailableBody}</p>
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.backToWorkspace}</span>
            </button>
          </div>
        </main>
      </div>
    );
  }

  const { finca, originLot, roastLot } = bundle;
  const tField = (esText: string, manualEn?: string, autoKey?: string) => {
    if (lang === 'es') return esText;
    if (manualEn && manualEn.trim()) return manualEn;
    if (autoKey && autoEn[autoKey]) return autoEn[autoKey];
    return esText;
  };

  const heroPhoto = finca.photos[0] || originLot.photos[0] || roastLot.photos[0];
  const galleryPhotos = [...originLot.photos, ...roastLot.photos].slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="w-full border-b border-[rgba(20,38,31,0.09)] bg-white">
        <div className="max-w-[1040px] mx-auto px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5C6B66] hover:text-[#14261F] whitespace-nowrap shrink-0"
              aria-label={copy.backToWorkspace}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
              <span className="font-display text-lg font-bold tracking-tight text-[#14261F]">
                GRANUM
              </span>
              <span className="text-xs font-medium text-[#5C6B66]">by Certivo</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center rounded-lg border border-[rgba(20,38,31,0.12)] bg-[#F4F5F3] p-0.5">
              {(['es', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md uppercase transition-colors ${
                    lang === l ? 'bg-white text-[#14261F] shadow-xs' : 'text-[#5C6B66]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(20,38,31,0.14)] bg-white px-3 py-1.5 text-xs font-medium text-[#14261F] hover:bg-[#F4F5F3] whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#2F9B6D]" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? copy.copied : copy.share}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1040px] w-full mx-auto px-5 py-8 space-y-8">
        {/* Hero Card */}
        <section className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white overflow-hidden">
          {heroPhoto && (
            <div className="relative h-64 sm:h-80 w-full">
              <PhotoPreview
                photo={heroPhoto}
                alt={finca.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6 text-white space-y-2">
                <div className="flex items-center gap-2 text-xs text-[#D8F0E4]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2F9B6D] shrink-0" />
                  <span>{copy.originLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{originLot.code}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold [text-wrap:balance]">
                  {finca.name} — {originLot.parcelName}
                </h1>
                <p className="text-xs sm:text-sm text-white/85">
                  {finca.municipality}, {finca.region}, {finca.country} ·{' '}
                  <span className="font-mono tabular-nums">
                    {finca.altitudeMasl} {copy.altitudeUnit}
                  </span>{' '}
                  · {originLot.producerName}
                </p>
              </div>
            </div>
          )}

          {/* Segmented level switch + Roastery identity */}
          <div className="p-5 flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(20,38,31,0.08)]">
            <div className="text-xs text-[#5C6B66]">
              <span>{copy.roasteryLabel}: </span>
              <span className="font-semibold text-[#14261F]">{roastLot.roasteryName}</span>
              <span className="mx-1.5">·</span>
              <span>{roastLot.roasteryCity}</span>
              {translating && (
                <span className="ml-3 text-[#2E86AB] font-medium">{copy.translating}</span>
              )}
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#F4F5F3] rounded-lg">
              <button
                type="button"
                onClick={() => setLevel('curioso')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  level === 'curioso'
                    ? 'bg-[#164F3E] text-white'
                    : 'text-[#5C6B66] hover:text-[#14261F]'
                }`}
              >
                {copy.curiousTab}
              </button>
              <button
                type="button"
                onClick={() => setLevel('tecnico')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  level === 'tecnico'
                    ? 'bg-[#164F3E] text-white'
                    : 'text-[#5C6B66] hover:text-[#14261F]'
                }`}
              >
                {copy.technicalTab}
              </button>
            </div>
          </div>
        </section>

        {/* Level 1: Curioso (Storytelling) */}
        {level === 'curioso' && (
          <div className="space-y-6">
            {/* Key attributes strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-4">
                <div className="text-xs text-[#5C6B66]">{copy.varietyLabel}</div>
                <div className="mt-1 text-sm font-semibold text-[#14261F]">{originLot.varieties}</div>
              </div>
              <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-4">
                <div className="text-xs text-[#5C6B66]">{copy.processLabel}</div>
                <div className="mt-1 text-sm font-semibold text-[#14261F]">
                  {tField(originLot.processMethod, undefined, 'processMethod').split('(')[0]}
                </div>
              </div>
              <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-4">
                <div className="text-xs text-[#5C6B66]">{copy.harvestLabel}</div>
                <div className="mt-1 text-sm font-semibold text-[#14261F]">
                  {originLot.harvestSeason}
                </div>
              </div>
              <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-4">
                <div className="text-xs text-[#5C6B66]">
                  {lang === 'en' ? 'Roast date' : 'Fecha de tueste'}
                </div>
                <div className="mt-1 text-sm font-semibold font-mono text-[#14261F] tabular-nums">
                  {roastLot.roast.roastDate}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Origin Story & Stewardship */}
              <div className="md:col-span-7 rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1B5E4A]">
                    <Sprout className="w-4 h-4" />
                    <span>{finca.name}</span>
                  </div>
                  <p className="text-sm sm:text-base text-[#14261F] leading-relaxed">
                    {tField(originLot.story, originLot.storyEn, 'story')}
                  </p>
                </div>

                <div className="pt-4 border-t border-[rgba(20,38,31,0.08)] space-y-2">
                  <h2 className="font-display text-sm font-bold text-[#14261F]">
                    {copy.stewardshipTitle}
                  </h2>
                  <p className="text-sm text-[#5C6B66] leading-relaxed">
                    {tField(
                      originLot.responsiblePractices,
                      originLot.responsiblePracticesEn,
                      'responsiblePractices'
                    )}
                  </p>
                  <p className="text-xs text-[#5C6B66] leading-relaxed">
                    {tField(
                      finca.responsibleManagementNotes,
                      finca.responsibleManagementNotesEn,
                      'fincaStewardship'
                    )}
                  </p>
                </div>
              </div>

              {/* Cupping Notes */}
              <div className="md:col-span-5 rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1B5E4A]">
                    <Flame className="w-4 h-4" />
                    <span>{copy.cuppingTitle}</span>
                  </div>
                  {roastLot.cupping.scoreSca && (
                    <span className="font-mono text-sm font-bold text-[#164F3E] tabular-nums">
                      {roastLot.cupping.scoreSca} pts
                    </span>
                  )}
                </div>

                <div className="text-sm font-medium text-[#14261F]">
                  {roastLot.cupping.tastingDescriptors.join(' · ')}
                </div>

                <p className="text-sm text-[#5C6B66] leading-relaxed">
                  {tField(
                    roastLot.cupping.tastingNotes,
                    roastLot.cupping.tastingNotesEn,
                    'tastingNotes'
                  )}
                </p>

                <div className="pt-3 border-t border-[rgba(20,38,31,0.08)] text-xs text-[#5C6B66] space-y-1">
                  <div>
                    <span className="font-medium text-[#14261F]">
                      {lang === 'en' ? 'Roast:' : 'Perfil:'}{' '}
                    </span>
                    {tField(roastLot.roast.roastLevel, undefined, 'roastLevel')}
                  </div>
                  <div>
                    <span className="font-medium text-[#14261F]">
                      {lang === 'en' ? 'Roaster notes:' : 'Notas del tostador:'}{' '}
                    </span>
                    {tField(roastLot.roast.roastNotes, roastLot.roast.roastNotesEn, 'roastNotes')}
                  </div>
                </div>
              </div>
            </div>

            {galleryPhotos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {galleryPhotos.map((ph) => (
                  <div
                    key={ph.id}
                    className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white overflow-hidden"
                  >
                    <PhotoPreview photo={ph} className="w-full h-48 object-cover" />
                    {ph.caption && (
                      <p className="px-4 py-2.5 text-xs text-[#5C6B66]">{ph.caption}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Level 2: Técnico (Traceability & Metrics) */}
        {level === 'tecnico' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Origin & Parcel */}
            <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
              <h2 className="font-display text-sm font-bold text-[#14261F]">
                {copy.parcelTitle}
              </h2>
              <dl className="divide-y divide-[rgba(20,38,31,0.07)] text-xs">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#5C6B66]">{lang === 'en' ? 'Origin Code' : 'Código de origen'}</dt>
                  <dd className="font-mono font-semibold text-[#164F3E]">{originLot.code}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#5C6B66]">{lang === 'en' ? 'Producer' : 'Productor'}</dt>
                  <dd className="font-medium text-[#14261F] text-right">{originLot.producerName}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#5C6B66]">{lang === 'en' ? 'Elevation / Area' : 'Altitud / Área'}</dt>
                  <dd className="font-mono text-[#14261F] tabular-nums">
                    {finca.altitudeMasl} {copy.altitudeUnit} · {finca.totalAreaHa} ha
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#5C6B66]">{copy.varietyLabel}</dt>
                  <dd className="font-medium text-[#14261F] text-right">{originLot.varieties}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#5C6B66]">{copy.processLabel}</dt>
                  <dd className="font-medium text-[#14261F] text-right">
                    {tField(originLot.processMethod, undefined, 'processMethod')}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#5C6B66]">{copy.dryingLabel}</dt>
                  <dd className="font-medium text-[#14261F] text-right">
                    {tField(originLot.dryingMethod, undefined, 'dryingMethod')}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#5C6B66]">{lang === 'en' ? 'Harvest date' : 'Fecha cosecha'}</dt>
                  <dd className="font-mono text-[#14261F] tabular-nums">{originLot.harvestDate}</dd>
                </div>
                {finca.coordinates && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6B66] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#1B5E4A]" />
                      <span>{lang === 'en' ? 'Coordinates' : 'Coordenadas'}</span>
                    </dt>
                    <dd className="font-mono text-[#14261F] tabular-nums">
                      {finca.coordinates.lat.toFixed(4)}, {finca.coordinates.lng.toFixed(4)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Dry Milling & Roast Curve */}
            <div className="space-y-6">
              <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
                <h2 className="font-display text-sm font-bold text-[#14261F]">
                  {copy.dryMillingTitle}
                </h2>
                <dl className="divide-y divide-[rgba(20,38,31,0.07)] text-xs">
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#5C6B66]">{lang === 'en' ? 'Milling date' : 'Fecha de trilla'}</dt>
                    <dd className="font-mono tabular-nums text-[#14261F]">{roastLot.dryMilling.hullingDate}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#5C6B66]">{lang === 'en' ? 'Moisture / Water activity' : 'Humedad / Actividad de agua'}</dt>
                    <dd className="font-mono tabular-nums text-[#14261F]">
                      {roastLot.dryMilling.moisturePct}% · aw {roastLot.dryMilling.waterActivity}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#5C6B66]">{lang === 'en' ? 'Screen / Defects' : 'Malla / Defectos (350g)'}</dt>
                    <dd className="font-mono tabular-nums text-[#14261F]">
                      {roastLot.dryMilling.screenSize} · {roastLot.dryMilling.defectCount350g}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-4">
                <h2 className="font-display text-sm font-bold text-[#14261F]">
                  {copy.roastProfileTitle}
                </h2>
                <dl className="divide-y divide-[rgba(20,38,31,0.07)] text-xs">
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#5C6B66]">{lang === 'en' ? 'Roastery' : 'Tostadora'}</dt>
                    <dd className="font-medium text-[#14261F]">{roastLot.roasteryName}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#5C6B66]">{lang === 'en' ? 'Roast date / Batch' : 'Fecha / Bache'}</dt>
                    <dd className="font-mono tabular-nums text-[#14261F]">
                      {roastLot.roast.roastDate} · {roastLot.roast.batchWeightKg} kg
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#5C6B66]">{lang === 'en' ? 'Drop Temp / DTR' : 'Temp. descarga / DTR'}</dt>
                    <dd className="font-mono tabular-nums text-[#14261F]">
                      {roastLot.roast.dropTempC}°C · {roastLot.roast.developmentTimePct}%
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#5C6B66]">{lang === 'en' ? 'Cupping (Fragrance / Acidity)' : 'Cata (Fragancia / Acidez)'}</dt>
                    <dd className="text-[#14261F] text-right">
                      {roastLot.cupping.fragrance} · {roastLot.cupping.acidity}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* Certivo Attribution & CTA Footer Card */}
        <section className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-[#14261F]">GRANUM</span>
              <a
                href={certivoTheme.externalLinks.certivoWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#2E86AB] hover:underline"
              >
                by Certivo
              </a>
            </div>
            <p className="text-xs text-[#5C6B66]">{copy.footerTagline}</p>
          </div>

          <a
            href={certivoTheme.externalLinks.certivoWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#164F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E4A] transition-colors whitespace-nowrap"
          >
            <span>{copy.knowCertivo}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </section>
      </main>
    </div>
  );
};
