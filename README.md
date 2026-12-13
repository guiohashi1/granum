# GRANUM — by Certivo

Aplicação web de rastreabilidade de café de especialidade da finca até a bolsa, com suporte offline (PWA + IndexedDB) para o produtor e página pública bilíngue (`ES` / `EN`) por código QR (`/q/:id`).

## Rodando localmente em qualquer IDE

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Crie o arquivo de ambiente local:
   ```bash
   cp .env.example .env
   ```
3. Inicie o servidor completo (Express + Vite na porta `3000`):
   ```bash
   npm run dev
   ```
   *(Opcional)* Para rodar apenas o cliente Vite sem o servidor Express de tradução:
   ```bash
   npm run dev:vite
   ```

## Scripts disponíveis

- `npm run dev`: sobe o servidor Express com middleware Vite e rota `POST /api/translate`.
- `npm run build`: gera o bundle de produção em `dist/` (incluindo Service Worker PWA e assets).
- `npm run start:prod`: serve `dist/` + `/api/translate` em modo produção via `tsx`.
- `npm run lint`: executa `tsc --noEmit`.

## Contas de demonstração (senha: `demo`)

- **Productor** (`ana@fincalaesperanza.co`): cria fincas e lotes de origem com fotos; funciona offline via IndexedDB (`Simular sin red` na barra lateral). Não visualiza quais torradores vincularam ao código.
- **Tostador** (`leo@tostaduriaaltura.co`, `monica@brumaroasters.co`): sempre online; vincula o código de origem, registra benefício seco, torra e notas de xícara, e baixa o sticker QR (SVG/PNG/impressão) após dupla aprovação.
- **Admin** (`sergio@granum.certivo`): conta semeada (sem autocadastro); aprova ou rejeita lotes de origem e lotes de torra.
- **Público** (`/q/esp-caturra-altura-01`): aberto sem login em `ES` / `EN` com níveis **Curioso** e **Técnico**.

## Pontos de integração AWS (Cognito, Lambda, S3)

Os adaptadores em `src/services/granumService.ts` e `src/services/indexedDbService.ts` estão isolados para substituição direta pelos serviços AWS dedicados do GRANUM:

- **`authAdapter`**: substituir pelo User Pool Cognito exclusivo do GRANUM (sem reutilizar usuários do Certivo).
- **`imageUploadService`**: já recebe objetos `File` reais (não `Blob` cru) e monta a chave `granum/origins/{producerId}/{entityId}/...` para upload pré-assinado no S3.
- **`offlineSyncService`**: fila local em IndexedDB (`granum_offline_db`) que enfileira finca, lote e arquivos `File` offline e drena ao reconectar.
- **`granumStore`**: substituir leituras/escritas em `localStorage` pelas chamadas à API Lambda dedicada do GRANUM.
