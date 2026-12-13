import React from 'react';
import { CheckCircle2, Clock, CloudOff, RefreshCw, XCircle } from 'lucide-react';
import type { ApprovalStatus, InternalLang, SyncStatus } from '../types/granum';

export const ApprovalStatusLabel: React.FC<{
  status: ApprovalStatus;
  lang: InternalLang;
}> = ({ status, lang }) => {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#164F3E]">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#2F9B6D] shrink-0" />
        <span>{lang === 'pt' ? 'Aprovado' : 'Aprobado'}</span>
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B43F3B]">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{lang === 'pt' ? 'Rejeitado' : 'Rechazado'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8892D]">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{lang === 'pt' ? 'Pendente' : 'Pendiente'}</span>
    </span>
  );
};

export const SyncStatusLabel: React.FC<{
  status: SyncStatus;
  lang: InternalLang;
}> = ({ status, lang }) => {
  if (status === 'synced') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F9B6D]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{lang === 'pt' ? 'Sincronizado' : 'Sincronizado'}</span>
      </span>
    );
  }
  if (status === 'syncing') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E86AB]">
        <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
        <span>{lang === 'pt' ? 'Sincronizando' : 'Sincronizando'}</span>
      </span>
    );
  }
  if (status === 'sync_error') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B43F3B]">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{lang === 'pt' ? 'Erro ao sincronizar' : 'Error de sincronización'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8892D]">
      <CloudOff className="w-3.5 h-3.5 shrink-0" />
      <span>{lang === 'pt' ? 'Na fila local' : 'En cola local'}</span>
    </span>
  );
};
