# Documentation MedialogService

Documentation complète pour réutiliser le service d'identification de clients Medialog dans d'autres projets.

## Vue d'ensemble

Le **MedialogService** est un service d'identification de clients qui permet de récupérer les données de réservation et de profil client depuis l'API Medialog (système de gestion hôtelière). Il utilise une stratégie multi-niveaux pour optimiser les performances et réduire les appels API.

### Architecture à 3 niveaux

Le service implémente une stratégie de fallback en cascade :

1. **Cache JSON local** (`clients-medialog.json`) - Ultra rapide, 15K+ clients
2. **API Medialog** - Récupération en temps réel si pas trouvé localement
3. **Cache Redis** - Mise en cache des résultats API (TTL 30 jours)

### Cas d'usage principaux

- Identification de clients par numéro de téléphone
- Récupération de données de réservation
- Enrichissement du contexte conversationnel
- Intégration dans des chatbots/concierges digitaux

## Architecture détaillée

### Structure des fichiers

```
lib/
├── medialog-api.ts          # Client HTTP Axios configuré pour Medialog
├── medialog.ts              # Fonctions wrapper (cache Redis + API)
├── medialog-endpoints.ts    # Définition des endpoints API
├── medialog-auth.ts         # Authentification (hash SHA512)
└── client-mapper.ts         # Mapping des données JSON locales

src/core/services/
└── medialogService.ts       # Service principal (encapsulation)
```

### Flux de données

```mermaid
graph TD
    A[identifyClient phone] --> B[Normaliser téléphone]
    B --> C{Cache JSON local?}
    C -->|Trouvé| D[Retourner Client]
    C -->|Non trouvé| E{Cache Redis?}
    E -->|Trouvé| D
    E -->|Non trouvé| F[Appel API Medialog]
    F --> G{Succès API?}
    G -->|Oui| H[Stocker dans Redis]
    H --> D
    G -->|Non| I[Retourner null]
```

### Stratégie d'identification

Le service suit cette logique :

1. **Normalisation** : Le numéro de téléphone est nettoyé (espaces, tirets supprimés)
2. **Recherche locale** : Consultation du fichier `clients-medialog.json` (si disponible)
3. **Recherche cache** : Consultation du cache Redis (si configuré)
4. **Appel API** : Requête à l'API Medialog avec authentification
5. **Mise en cache** : Les résultats API sont stockés dans Redis (TTL 30 jours)

## Configuration

### Variables d'environnement requises

```env
# ====================================
# MEDIALOG API CONFIGURATION
# ====================================
# Documentation: https://interfaces.medialog.fr/interface/api-docs/InterfaceApi/index.html
# Obtenir les credentials auprès de Medialog

# URL de base de l'API Medialog
MEDIALOG_API_URL=https://interfaces.medialog.fr/Interface

# Identifiant API (fourni par Medialog)
MEDIALOG_LOGIN=SecretTestAccount

# Mot de passe API en clair (sera hashé automatiquement en SHA512)
# ⚠️ IMPORTANT: Ne pas partager ce mot de passe
MEDIALOG_PASSWORD=Hnkyj45*fd&#YZThnb6r6fd

# ID de l'hôtel (fourni par Medialog)
# Exemple: 315 pour les tests, 960 pour production
MEDIALOG_HOTEL_ID=315

# Timeout des requêtes API en millisecondes (optionnel, défaut: 10000)
MEDIALOG_API_TIMEOUT=10000

# Culture pour les messages d'erreur localisés (optionnel, défaut: fr-FR)
MEDIALOG_CULTURE=fr-FR
```

### Authentification Medialog

L'authentification Medialog utilise un système de hash SHA512 quotidien :

**Format du seed** : `DDYYYYpasswordMMidHotel`

- `DD` : Jour du mois (2 chiffres, ex: 08)
- `YYYY` : Année (4 chiffres, ex: 2025)
- `password` : Mot de passe partenaire fourni par Medialog
- `MM` : Mois (2 chiffres, ex: 07)
- `idHotel` : ID de l'hôtel (ex: 315)

**Exemple** : Pour le 08/07/2025 avec ID hôtel 315 et password "myPassword" :
- Seed : `082025myPassword07315`
- Hash SHA512 en base64 → utilisé dans le header `Password`

**Important** : Le hash change chaque jour à minuit UTC. Le service régénère automatiquement le hash pour chaque requête.

### Configuration Redis (optionnelle)

Le cache Redis n'est pas obligatoire mais fortement recommandé pour améliorer les performances :

```env
REDIS_URL=redis://:password@host:port
```

Si Redis n'est pas configuré, le service fonctionnera mais sans mise en cache des résultats API.

## Installation et dépendances

### Packages npm requis

```json
{
  "dependencies": {
    "axios": "^1.6.7",
    "ioredis": "^5.8.2",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "@types/uuid": "^9.0.8"
  }
}
```

### Fichiers à copier

Pour utiliser le MedialogService dans un autre projet, copiez ces fichiers :

**Obligatoires** :
- `lib/medialog-api.ts` - Client HTTP et fonctions API
- `lib/medialog-endpoints.ts` - Définition des endpoints
- `lib/medialog-auth.ts` - Fonctions d'authentification
- `lib/medialog.ts` - Wrapper avec cache Redis (optionnel si pas de Redis)

**Optionnels** :
- `lib/client-mapper.ts` - Si vous avez un fichier JSON local de clients
- `src/core/services/medialogService.ts` - Service encapsulé (ou créez votre propre wrapper)

### Structure de fichiers recommandée

```
your-project/
├── lib/
│   ├── medialog-api.ts
│   ├── medialog-endpoints.ts
│   ├── medialog-auth.ts
│   └── medialog.ts
└── services/ (ou src/core/services/)
    └── medialogService.ts (votre wrapper)
```

## API du service

### MedialogService (Service principal)

#### `initialize(): Promise<void>`

Initialise le cache clients depuis le fichier JSON local (si disponible).

```typescript
await medialogService.initialize();
```

**À appeler au démarrage de l'application**, avant toute utilisation du service.

#### `identifyClient(phone: string): Promise<Client | null>`

Identifie un client par son numéro de téléphone.

**Paramètres** :
- `phone` : Numéro de téléphone (format: `+33600000000` ou `33600000000`)

**Retourne** :
- `Client | null` : Données client trouvées ou `null` si non trouvé

**Exemple** :
```typescript
const client = await medialogService.identifyClient('+33628787580');
if (client) {
  console.log(`Client trouvé: ${client.firstName} ${client.lastName}`);
}
```

### Interface Client

```typescript
interface Client {
  readonly id: string;                    // ID de réservation ou Kardex
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string;
  readonly email: string;
  readonly language?: string;             // Code ISO (fr, en, es, etc.)
  readonly reservation?: Reservation;     // Réservation active
  readonly isReturning: boolean;          // Client récurrent
  readonly previousStays: number;         // Nombre de séjours précédents
}

interface Reservation {
  readonly id: string;
  readonly checkIn: Date;
  readonly checkOut: Date;
  readonly roomType: string;
  readonly status: ReservationStatus;
}

type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
```

### Fonctions utilitaires (lib/medialog.ts)

#### `getClientDataFromMedialog(phone: string, useApi: boolean = true): Promise<ClientData | null>`

Récupère les données client depuis Medialog (avec cache Redis).

#### `getClientDataByReservationId(reservationId: string): Promise<ClientData | null>`

Récupère les données client par ID de réservation.

### Fonctions API directes (lib/medialog-api.ts)

Pour un contrôle plus fin, utilisez directement les fonctions API :

#### `getClientDataFromMedialogApi(phone: string, useCache: boolean = true): Promise<MedialogClientData | null>`

#### `getClientDataByReservationIdApi(reservationId: string): Promise<MedialogClientData | null>`

#### `getClientDataFromKardex(kardexId: string): Promise<MedialogClientData | null>`

#### `testMedialogConnection(): Promise<boolean>`

Teste la connexion à l'API Medialog.

## Exemples d'utilisation

### Initialisation

```typescript
import { medialogService } from './services/medialogService';

// Au démarrage de l'application
async function init() {
  try {
    await medialogService.initialize();
    console.log('MedialogService initialisé');
  } catch (error) {
    console.error('Erreur initialisation MedialogService:', error);
  }
}

init();
```

### Identification client

```typescript
import { medialogService } from './services/medialogService';

async function handleIncomingMessage(phone: string) {
  // Identifier le client
  const client = await medialogService.identifyClient(phone);
  
  if (!client) {
    console.log('Client non trouvé');
    return;
  }
  
  // Utiliser les données client
  console.log(`Bonjour ${client.firstName} ${client.lastName}`);
  
  if (client.reservation) {
    console.log(`Réservation: ${client.reservation.checkIn} → ${client.reservation.checkOut}`);
  }
  
  // Langue préférée
  const language = client.language || 'fr';
}
```

### Intégration dans un pipeline

```typescript
import { medialogService } from './services/medialogService';
import { redisService } from './services/redisService';

async function processMessage(message: IncomingMessage) {
  // 1. Identifier le client
  const client = await medialogService.identifyClient(message.from);
  
  // 2. Récupérer le contexte conversationnel
  const context = await redisService.getContext(message.from);
  
  // 3. Personnaliser la réponse selon le client
  const response = generateResponse({
    message: message.text,
    client,
    context,
    language: client?.language || 'fr',
  });
  
  return response;
}
```

### Gestion d'erreurs

```typescript
import { medialogService } from './services/medialogService';

async function identifyClientSafely(phone: string) {
  try {
    const client = await medialogService.identifyClient(phone);
    return client;
  } catch (error) {
    console.error('Erreur identification client:', error);
    // Retourner null ou un client par défaut
    return null;
  }
}
```

### Test de connexion

```typescript
import { testMedialogConnection } from './lib/medialog-api';

async function checkMedialogHealth() {
  const isConnected = await testMedialogConnection();
  
  if (isConnected) {
    console.log('✅ API Medialog accessible');
  } else {
    console.error('❌ API Medialog non accessible');
  }
}
```

## Détails techniques

### Authentification Medialog

L'authentification utilise des headers HTTP spécifiques :

```
Login: {MEDIALOG_LOGIN}
Password: {SHA512(DDYYYYpasswordMMidHotel) en base64}
IdHotel: {MEDIALOG_HOTEL_ID}
MessageId: {UUID v4 unique pour chaque requête}
Culture: {MEDIALOG_CULTURE ou fr-FR}
Content-Type: application/json
```

**Important** :
- Le `Password` est régénéré automatiquement chaque jour (change à minuit UTC)
- Chaque requête doit avoir un `MessageId` unique (UUID)
- Le hash est calculé en SHA512 puis encodé en base64

### Endpoints API

Les endpoints sont définis dans `lib/medialog-endpoints.ts`. Les endpoints réels peuvent varier selon la version de l'API Medialog. Adaptez-les selon la documentation officielle :

- Documentation : https://interfaces.medialog.fr/interface/api-docs/InterfaceApi/index.html

**Endpoints principaux** :
- `GET /GetKardex/{kardexId}` - Récupération d'un Kardex (profil client)
- `GET /GetKardexIds` - Liste de tous les IDs Kardex
- `POST /SearchKardexByPhoneNumber` - Recherche Kardex par téléphone
- `GET /GetBooking/{id}` - Détails d'une réservation par ID
- `POST /SearchCurrentAndFuturBookingByIdKardex` - Réservations par ID Kardex
- `GET /GetArrivals` - Liste des arrivées du jour

### Format des données

#### Format API Medialog (Kardex)

```typescript
interface KardexResponse {
  ServerReturn: {
    Id: string;                           // ID Kardex (ex: "960K@369106U")
    FirstName: string;
    LastName: string;
    Email: string;
    Telephone?: {
      Mobile?: string;
      Maison?: string;
    };
    IdLangue?: number;                    // 1=FR, 2=EN, 3=ES, 4=IT, 5=DE
    DateCreation?: string;
  };
}
```

#### Format Client (modèle interne)

```typescript
interface Client {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  language?: string;                      // ISO code (fr, en, es, etc.)
  reservation?: Reservation;
  isReturning: boolean;
  previousStays: number;
}
```

### Cache Redis

Si Redis est configuré, les données client sont mises en cache avec :

- **Clé** : `client:{phone}:data`
- **TTL** : 30 jours (2,592,000 secondes)
- **Format** : JSON stringifié

**Structure Redis** :
```json
{
  "reservationId": "MLG-2025-001",
  "firstname": "Jean",
  "lastname": "Dupont",
  "phone": "+33628787580",
  "email": "jean.dupont@example.com",
  "checkin": "2025-07-15",
  "checkout": "2025-07-20",
  "roomType": "Chambre Supérieure",
  "status": "CONFIRMED"
}
```

## Fichiers sources et dépendances

### Liste des fichiers nécessaires

**Fichiers obligatoires** :

1. **`lib/medialog-auth.ts`**
   - Fonctions : `generateDailyPassword()`, `generateMessageId()`, `getCommonHeaders()`
   - Dépendances : `crypto`, `uuid`

2. **`lib/medialog-endpoints.ts`**
   - Constante : `MEDIALOG_ENDPOINTS`
   - Fonction : `buildEndpoint()`
   - Dépendances : Aucune

3. **`lib/medialog-api.ts`**
   - Fonctions : `getClientDataFromMedialogApi()`, `getClientDataByReservationIdApi()`, `getClientDataFromKardex()`, `testMedialogConnection()`
   - Dépendances : `axios`, `./medialog-endpoints`, `./medialog-auth`, `./redis` (optionnel)

4. **`lib/medialog.ts`** (optionnel si pas de Redis)
   - Fonctions : `getClientDataFromMedialog()`, `getClientDataByReservationId()`
   - Dépendances : `./medialog-api`, `./redis`

**Fichiers optionnels** :

5. **`lib/client-mapper.ts`** (si fichier JSON local)
   - Fonctions : `loadExtractedClients()`, `findClientByPhone()`, `findClientByIdKardex()`
   - Dépendances : `fs/promises`, `path`

6. **`src/core/services/medialogService.ts`** (votre wrapper)
   - Classe : `MedialogService`
   - Dépendances : `./client-mapper` (optionnel), `./medialog`

### Dépendances entre fichiers

```
medialogService.ts
    ├── client-mapper.ts (optionnel)
    └── medialog.ts
            └── medialog-api.ts
                    ├── medialog-endpoints.ts
                    ├── medialog-auth.ts
                    └── redis.ts (optionnel)
```

### Adaptations nécessaires

1. **Endpoints API** : Adaptez `lib/medialog-endpoints.ts` selon la documentation réelle de Medialog
2. **Format des données** : Le format de réponse API peut varier, adaptez les fonctions de mapping dans `medialog-api.ts`
3. **Cache Redis** : Si vous n'utilisez pas Redis, supprimez les références ou implémentez un cache mémoire simple
4. **Fichier JSON local** : Si vous n'avez pas de fichier `clients-medialog.json`, supprimez la dépendance à `client-mapper.ts`

## Dépannage

### Erreur : "MEDIALOG_PASSWORD non définie"

**Solution** : Vérifiez que la variable d'environnement `MEDIALOG_PASSWORD` est définie.

### Erreur : "API Medialog non accessible"

**Solutions** :
1. Vérifiez l'URL de l'API (`MEDIALOG_API_URL`)
2. Vérifiez les credentials (Login, Password, IdHotel)
3. Vérifiez la connexion réseau
4. Le hash de mot de passe change chaque jour - vérifiez que la date système est correcte

### Client non trouvé alors qu'il existe

**Vérifications** :
1. Format du numéro de téléphone (normalisation : enlever espaces, tirets)
2. Le client est-il dans le fichier JSON local ? (si utilisé)
3. Le cache Redis est-il à jour ? (TTL de 30 jours)
4. L'API Medialog retourne-t-elle bien les données ? (tester avec `testMedialogConnection()`)

### Erreur : "Cannot find module './redis'"

**Solution** : Si vous n'utilisez pas Redis, commentez ou supprimez les références au cache Redis dans `lib/medialog.ts` et `lib/medialog-api.ts`.

### Performances lentes

**Optimisations** :
1. Utilisez le fichier JSON local pour les clients fréquents
2. Configurez Redis pour mettre en cache les résultats API
3. Réduisez le TTL Redis si les données changent souvent
4. Implémentez un cache mémoire en plus du cache Redis

## Références

- Documentation API Medialog : https://interfaces.medialog.fr/interface/api-docs/InterfaceApi/index.html
- Projet source : Choiseul Opéra Bot
