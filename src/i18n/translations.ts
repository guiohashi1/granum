import type { ApprovalStatus, InternalLang, PublicLang } from '../types/granum';

export const internalCopy: Record<
  InternalLang,
  {
    brandTag: string;
    offlineBadge: string;
    onlineBadge: string;
    simulateOffline: string;
    simulateOnline: string;
    syncNow: string;
    syncing: string;
    logout: string;
    nav: {
      overview: string;
      fincas: string;
      originLots: string;
      offlineQueue: string;
      roastLots: string;
      linkOrigin: string;
      stickers: string;
      approvalsOrigin: string;
      approvalsRoast: string;
    };
    flowSteps: [string, string, string, string];
    statusLabels: Record<ApprovalStatus, string>;
    auth: {
      subtitle: string;
      loginTab: string;
      registerTab: string;
      demoAccounts: string;
      email: string;
      password: string;
      name: string;
      organization: string;
      city: string;
      role: string;
      roleProducer: string;
      roleRoaster: string;
      submitLogin: string;
      submitRegister: string;
      adminNote: string;
    };
    complianceWarning: string;
  }
> = {
  es: {
    brandTag: 'by Certivo',
    offlineBadge: 'Sin conexión · Guardado local activo',
    onlineBadge: 'En línea',
    simulateOffline: 'Simular sin red',
    simulateOnline: 'Restaurar red',
    syncNow: 'Sincronizar ahora',
    syncing: 'Sincronizando...',
    logout: 'Cerrar sesión',
    nav: {
      overview: 'Resumen',
      fincas: 'Mis Fincas',
      originLots: 'Lotes de Origen',
      offlineQueue: 'Cola Offline',
      roastLots: 'Lotes de Tostación',
      linkOrigin: 'Vincular Origen',
      stickers: 'Stickers QR',
      approvalsOrigin: 'Aprobar Orígenes',
      approvalsRoast: 'Aprobar Tuestes',
    },
    flowSteps: [
      '01. Finca y origen',
      '02. Beneficio y tueste',
      '03. Doble aprobación',
      '04. QR público',
    ],
    statusLabels: {
      pending: 'Pendiente',
      approved: 'Aprobado',
      rejected: 'Rechazado',
    },
    auth: {
      subtitle: 'Trazabilidad de café de especialidad, de la finca a la bolsa.',
      loginTab: 'Iniciar sesión',
      registerTab: 'Crear cuenta',
      demoAccounts: 'Acceso rápido de demostración',
      email: 'Correo electrónico',
      password: 'Contraseña',
      name: 'Nombre completo',
      organization: 'Finca o tostadora',
      city: 'Ciudad / Región',
      role: 'Perfil de cuenta',
      roleProducer: 'Productor (campo y finca · offline)',
      roleRoaster: 'Tostador (beneficio seco, tueste y cata)',
      submitLogin: 'Entrar a GRANUM',
      submitRegister: 'Crear cuenta y entrar',
      adminNote: 'Las cuentas de administración son asignadas internamente y no admiten registro abierto.',
    },
    complianceWarning:
      'Recuerda: GRANUM no utiliza términos de certificación ni las palabras "orgánico" o "pasaporte". Describe tus prácticas como manejo responsable.',
  },
  pt: {
    brandTag: 'by Certivo',
    offlineBadge: 'Sem internet · Salvamento local ativo',
    onlineBadge: 'Online',
    simulateOffline: 'Simular sem rede',
    simulateOnline: 'Restaurar rede',
    syncNow: 'Sincronizar agora',
    syncing: 'Sincronizando...',
    logout: 'Sair',
    nav: {
      overview: 'Resumo',
      fincas: 'Minhas Fincas',
      originLots: 'Lotes de Origem',
      offlineQueue: 'Fila Offline',
      roastLots: 'Lotes de Torra',
      linkOrigin: 'Vincular Origem',
      stickers: 'Stickers QR',
      approvalsOrigin: 'Aprovar Origens',
      approvalsRoast: 'Aprovar Torras',
    },
    flowSteps: [
      '01. Finca e origem',
      '02. Benefício e torra',
      '03. Dupla aprovação',
      '04. QR público',
    ],
    statusLabels: {
      pending: 'Pendente',
      approved: 'Aprovado',
      rejected: 'Rejeitado',
    },
    auth: {
      subtitle: 'Rastreabilidade de café de especialidade, da finca até a bolsa.',
      loginTab: 'Entrar',
      registerTab: 'Criar conta',
      demoAccounts: 'Acesso rápido de demonstração',
      email: 'E-mail',
      password: 'Senha',
      name: 'Nome completo',
      organization: 'Finca ou torrefação',
      city: 'Cidade / Região',
      role: 'Perfil da conta',
      roleProducer: 'Productor (campo e finca · offline)',
      roleRoaster: 'Tostador (benefício seco, torra e prova)',
      submitLogin: 'Entrar no GRANUM',
      submitRegister: 'Criar conta e entrar',
      adminNote: 'As contas de administração são semeadas internamente e não possuem cadastro aberto.',
    },
    complianceWarning:
      'Lembrete: o GRANUM não usa selos de certificação nem as palavras "orgânico" ou "pasaporte". Descreva suas práticas como manejo responsável.',
  },
};

export const publicCopy: Record<
  PublicLang,
  {
    curiousTab: string;
    technicalTab: string;
    originLabel: string;
    roasteryLabel: string;
    altitudeUnit: string;
    harvestLabel: string;
    varietyLabel: string;
    processLabel: string;
    dryingLabel: string;
    stewardshipTitle: string;
    cuppingTitle: string;
    roastProfileTitle: string;
    dryMillingTitle: string;
    parcelTitle: string;
    share: string;
    copied: string;
    knowCertivo: string;
    footerTagline: string;
    unavailableTitle: string;
    unavailableBody: string;
    backToWorkspace: string;
    translating: string;
  }
> = {
  es: {
    curiousTab: 'Curioso · Historia',
    technicalTab: 'Técnico · Trazabilidad',
    originLabel: 'Origen verificado por revisión doble',
    roasteryLabel: 'Tostado por',
    altitudeUnit: 'msnm',
    harvestLabel: 'Cosecha',
    varietyLabel: 'Variedad',
    processLabel: 'Proceso',
    dryingLabel: 'Secado',
    stewardshipTitle: 'Manejo responsable en finca',
    cuppingTitle: 'Perfil en taza',
    roastProfileTitle: 'Curva y parámetros de tueste',
    dryMillingTitle: 'Beneficio seco y preparación verde',
    parcelTitle: 'Parcela y trazabilidad de origen',
    share: 'Compartir',
    copied: 'Enlace copiado',
    knowCertivo: 'Conoce Certivo',
    footerTagline: 'Historia del lote de la finca a la bolsa · Sin rastreo de visitantes',
    unavailableTitle: 'Lote no disponible para lectura pública',
    unavailableBody:
      'Este enlace corresponde a un lote que aún no cuenta con doble aprobación (origen y tueste) o fue cerrado en revisión.',
    backToWorkspace: 'Volver a GRANUM',
    translating: 'Traduciendo...',
  },
  en: {
    curiousTab: 'Curious · Story',
    technicalTab: 'Technical · Traceability',
    originLabel: 'Origin verified via dual review',
    roasteryLabel: 'Roasted by',
    altitudeUnit: 'masl',
    harvestLabel: 'Harvest',
    varietyLabel: 'Variety',
    processLabel: 'Process',
    dryingLabel: 'Drying',
    stewardshipTitle: 'Responsible stewardship at origin',
    cuppingTitle: 'Cupping profile',
    roastProfileTitle: 'Roast curve & parameters',
    dryMillingTitle: 'Dry milling & green prep',
    parcelTitle: 'Parcel & origin traceability',
    share: 'Share',
    copied: 'Link copied',
    knowCertivo: 'Conoce Certivo',
    footerTagline: 'Single-lot story from farm to bag · Zero visitor tracking',
    unavailableTitle: 'Lot unavailable for public view',
    unavailableBody:
      'This QR link points to a lot that does not yet hold dual approval (both origin and roast) or has been closed in review.',
    backToWorkspace: 'Return to GRANUM',
    translating: 'Translating...',
  },
};
