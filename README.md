# EasyRealEstate Garda Lake

**Piattaforma P2P per il mercato immobiliare del Lago di Garda**

EasyRealEstate Garda Lake è una piattaforma innovativa che offre servizi immobiliari senza commissioni per la zona del Lago di Garda. La piattaforma è progettata come una Single Page Application (SPA) moderna e responsive, con funzionalità di abbonamento e pagamento integrate.

## Caratteristiche Principali

La piattaforma offre un'esperienza utente completa con navigazione fluida e design mobile-first. Gli utenti possono consultare annunci immobiliari, pubblicare le proprie proprietà e accedere a servizi premium attraverso un sistema di abbonamenti flessibile.

### Piani di Abbonamento

**Abbonamento Basic (5€/mese)**: Consente l'accesso completo alla piattaforma con la possibilità di acquistare servizi aggiuntivi. Gli utenti possono consultare tutti gli annunci e utilizzare le funzionalità di base della piattaforma.

**Abbonamento Premium (100€/mese)**: Offre accesso illimitato a tutte le funzionalità, incluse pubblicazioni e chat senza limitazioni. Ideale per professionisti del settore immobiliare e utenti con esigenze avanzate.

### Servizi One-off

**Pubblica Annuncio (50€)**: Permette agli utenti non premium di pubblicare un singolo annuncio immobiliare con tutte le funzionalità disponibili.

**Sblocca Contatto (30€)**: Consente di accedere alle informazioni di contatto di un proprietario specifico per un singolo annuncio.

## Architettura Tecnica

### Frontend

Il frontend è sviluppato come una Single Page Application utilizzando HTML5, CSS3 e JavaScript moderno. La navigazione avviene tramite hash URL per garantire un'esperienza fluida senza ricaricamenti di pagina.

**Sitemap della SPA**:
- `/#home` - Pagina principale (default)
- `/#servizi` - Presentazione dei servizi e piani
- `/#partner` - Informazioni sui partner
- `/#pubblicazioni` - Blog e contenuti SEO
- `/#desenzano` - Sezione dedicata a Desenzano
- `/#chi-siamo` - Informazioni sull'azienda
- `/#contratto` - Pagina per la verifica OTP
- `/#contatti` - Modulo di contatto
- `/#faq` - Domande frequenti
- `/#privacy` - Informativa sulla privacy

### Backend

Il backend è implementato con un'architettura minimalista utilizzando Express.js o FastAPI, progettato per gestire autenticazione, pagamenti e metriche. Il sistema include webhook per l'integrazione con Stripe e middleware per il controllo degli accessi.

**Database Schema**:
```sql
-- Estensione per UUID
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Tabella utenti
CREATE TABLE users(
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    stripe_customer_id TEXT,
    role TEXT DEFAULT 'visitor',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabella abbonamenti
CREATE TABLE subscriptions(
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    plan TEXT,
    status TEXT,
    current_period_end TIMESTAMPTZ
);

-- Tabella annunci
CREATE TABLE announcements(
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    title TEXT,
    price NUMERIC,
    city TEXT,
    media JSONB DEFAULT '[]',
    status TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabella acquisti
CREATE TABLE purchases(
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    product TEXT,
    stripe_payment_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### API Endpoints

**Autenticazione**:
- `POST /api/auth/register` - Registrazione nuovo utente
- `POST /api/auth/login` - Login con JWT HS512

**Annunci**:
- `GET /api/announcements` - Lista annunci con filtri e paginazione
- `POST /api/announcements` - Creazione nuovo annuncio (richiede autenticazione)

**Pagamenti**:
- `POST /api/checkout` - Genera Payment Link Stripe
- `POST /api/stripe/webhook` - Gestione webhook Stripe con verifica e idempotenza

**Metriche**:
- `POST /api/metrics/visit` - Incrementa contatore visitatori
- `GET /api/metrics/visitors` - Ottiene numero visitatori

## Performance e Accessibilità

### Ottimizzazioni Performance

La piattaforma è ottimizzata per raggiungere un Largest Contentful Paint (LCP) inferiore a 2.5 secondi su dispositivi mobili. Le ottimizzazioni includono CSS critico inline per la sezione hero, preload dei font, immagini in formato WebP con lazy loading e riduzione del JavaScript iniziale.

### Accessibilità WCAG AA

Il sito rispetta gli standard WCAG AA con landmark semantici (header/main/footer), aria-labels appropriati, supporto per focus-visible, contrasto minimo 4.5:1 e supporto per prefer-reduced-motion. Include anche navigazione da tastiera completa e skip link per migliorare l'esperienza degli utenti con disabilità.

## Integrazione Pagamenti

### Stripe Payment Links

La piattaforma utilizza Stripe Payment Links per gestire i pagamenti in modo sicuro e affidabile:

- **Pubblica Annuncio (50€)**: `https://buy.stripe.com/00weV64hhb8tbwubos7g405`
- **Sblocca Contatto (30€)**: `https://buy.stripe.com/8x214g7tt1xTeIGeAE7g407`
- **Abbonamento Mensile (5€)**: `https://buy.stripe.com/aFa3co0111xTgQOeAE7g408`

I link si aprono in popup con `target="_blank" rel="noopener"`, con `success_url` che punta a `/#grazie` e `cancel_url` a `/#errore`.

### Contatore Visitatori

Il sistema include un contatore visitatori in tempo reale posizionato nell'header in alto a destra. Il contatore utilizza Redis per memorizzare visite uniche con TTL di 24 ore, evitando conteggi multipli dallo stesso utente.

## Testing e CI/CD

### Test Automatizzati

**Test End-to-End (Cypress)**:
1. Registrazione utente
2. Sottoscrizione abbonamento Basic
3. Acquisto servizio "Pubblica Annuncio"
4. Creazione nuovo annuncio
5. Sblocco contatto

**Test Unitari (Jest)**:
1. Idempotenza webhook Stripe
2. Hash e verifica OTP
3. Middleware ACL
4. Inserimento annuncio nel database
5. Logica contatore metriche

### Pipeline CI/CD

La pipeline GitHub Actions include installazione dipendenze, build frontend, esecuzione test unitari, avvio server, esecuzione test e2e e audit Lighthouse per performance e accessibilità.

## Criteri di Accettazione

Per il rilascio in produzione, la piattaforma deve soddisfare i seguenti criteri:

- LCP mobile < 2.5s e Lighthouse accessibility >= 90
- Webhook Stripe verificato in staging e completamente idempotente
- Tutti i test e2e e unitari devono passare in CI
- Contatore visitatori operativo e resistente a manipolazioni
- Cookie banner e consenso GDPR completamente attivi

## Deployment

La piattaforma è configurata per il deployment con Docker Compose, nginx per il reverse proxy, SSL tramite Certbot e backup automatico del database. Include monitoraggio con Sentry, uptime monitoring e logging strutturato per garantire affidabilità e manutenibilità.

## SEO e Contenuti

Il sito include ottimizzazioni SEO complete con URL parlanti, markup JSON-LD per RealEstateAgent e Offer, sitemap.xml e robots.txt. È prevista una sezione blog/FAQ per il posizionamento su parole chiave long-tail specifiche del mercato immobiliare del Lago di Garda.

---

**Contatto**: EasyRealEstate80@gmail.com  
**Sviluppato da**: Manus AI  
**Versione**: 1.0.0
