# Documentation d'intégration du Widget Chat

Ce guide vous explique comment intégrer le widget de chat sur votre site statique Next.js ou tout autre site web.

## Vue d'ensemble

Le widget de chat est un composant JavaScript standalone qui :
- S'authentifie automatiquement en tant que guest
- Utilise l'API privée `/api/chat` de votre application
- Fournit une interface de chat complète et responsive
- Fonctionne sur n'importe quel site statique

## Méthode 1 : Intégration avec React (Next.js)

### Installation

Le composant React est déjà disponible dans le projet. Importez-le simplement :

```tsx
import { ChatWidget } from '@/components/widget/ChatWidget';

export default function Page() {
  return (
    <div>
      <h1>Mon Site</h1>
      <ChatWidget config={{
        apiUrl: 'https://votre-domaine.com',
        model: 'mistral-large-latest',
        position: 'bottom-right'
      }} />
    </div>
  );
}
```

### Configuration

Toutes les options sont optionnelles :

```tsx
<ChatWidget config={{
  apiUrl: 'https://votre-domaine.com',        // URL de votre API
  model: 'mistral-large-latest',              // Modèle AI
  position: 'bottom-right',                    // Position: bottom-right, bottom-left, top-right, top-left
  theme: 'light',                              // Theme: light, dark
  primaryColor: '#667eea',                     // Couleur principale
  buttonText: '💬 Chat',                       // Texte du bouton
  placeholder: 'Tapez votre message...',       // Placeholder
  title: 'Assistant Chat'                      // Titre de la fenêtre
}} />
```

## Méthode 2 : Intégration JavaScript Vanilla

### Option A : Auto-initialisation avec data attributes

Pour les sites statiques simples, ajoutez simplement un élément avec les attributs data :

```html
<!DOCTYPE html>
<html>
<head>
  <title>Mon Site</title>
</head>
<body>
  <h1>Mon Site</h1>
  
  <!-- Widget avec auto-initialisation -->
  <div data-chatbot-widget
       data-api-url="https://votre-domaine.com"
       data-model="mistral-large-latest"
       data-position="bottom-right"
       data-primary-color="#667eea"
       data-button-text="💬 Chat"
       data-title="Assistant Chat">
  </div>
  
  <!-- Charger le script du widget -->
  <script src="https://votre-domaine.com/widget.js"></script>
</body>
</html>
```

### Option B : Initialisation manuelle

Pour plus de contrôle, initialisez le widget manuellement :

```html
<!DOCTYPE html>
<html>
<head>
  <title>Mon Site</title>
</head>
<body>
  <h1>Mon Site</h1>
  
  <!-- Charger le script -->
  <script src="https://votre-domaine.com/widget.js"></script>
  <script>
    // Initialiser le widget après le chargement
    window.addEventListener('DOMContentLoaded', function() {
      ChatWidget.init({
        apiUrl: 'https://votre-domaine.com',
        model: 'mistral-large-latest',
        position: 'bottom-right',
        primaryColor: '#667eea',
        buttonText: '💬 Chat',
        placeholder: 'Tapez votre message...',
        title: 'Assistant Chat'
      });
    });
  </script>
</body>
</html>
```

## Options de configuration

| Option | Type | Défaut | Description |
|--------|------|--------|-------------|
| `apiUrl` | string | `window.location.origin` | URL de base de votre API |
| `model` | string | `'mistral-large-latest'` | Modèle AI à utiliser |
| `position` | string | `'bottom-right'` | Position du widget (`bottom-right`, `bottom-left`, `top-right`, `top-left`) |
| `theme` | string | `'light'` | Thème (`light`, `dark`) |
| `primaryColor` | string | `'#667eea'` | Couleur principale (format hex) |
| `buttonText` | string | `'💬 Chat'` | Texte affiché sur le bouton |
| `placeholder` | string | `'Tapez votre message...'` | Placeholder de l'input |
| `title` | string | `'Assistant Chat'` | Titre affiché dans la fenêtre de chat |

## Fonctionnement

### Authentification

Le widget gère automatiquement l'authentification :

1. Au chargement, il vérifie si une session existe (via cookies)
2. Si aucune session n'existe, il appelle `/api/auth/guest` pour créer une session guest
3. Les cookies de session sont maintenus pour toutes les requêtes suivantes

### Communication avec l'API

Le widget communique avec l'API `/api/chat` :

- **Envoi de messages** : POST `/api/chat` avec le format suivant :
  ```json
  {
    "id": "uuid-du-chat",
    "message": {
      "id": "uuid-du-message",
      "role": "user",
      "parts": [{"type": "text", "text": "Votre message"}]
    },
    "selectedChatModel": "mistral-large-latest",
    "selectedVisibilityType": "private"
  }
  ```

- **Réception des réponses** : Stream SSE (Server-Sent Events) avec les événements :
  - `text-delta` : Morceaux de texte de la réponse
  - `finish` : Fin de la réponse

### Gestion des erreurs

Le widget gère automatiquement :
- Erreurs d'authentification : réessai automatique
- Erreurs réseau : affichage d'un message d'erreur
- Rate limiting : message informatif à l'utilisateur

## Personnalisation CSS

Le widget injecte ses propres styles CSS. Pour personnaliser l'apparence, vous pouvez :

1. **Utiliser les options de configuration** (couleurs, position, etc.)
2. **Surcharger les styles CSS** après le chargement du widget :

```css
/* Personnaliser le bouton */
.chatbot-widget-button {
  background: #votre-couleur !important;
  border-radius: 25px !important;
}

/* Personnaliser la fenêtre */
.chatbot-widget-window {
  border-radius: 20px !important;
  box-shadow: 0 10px 40px rgba(0,0,0,0.3) !important;
}
```

## Responsive

Le widget est entièrement responsive :
- Sur mobile (< 480px), la fenêtre prend toute la hauteur et largeur de l'écran
- Sur desktop, la fenêtre a une taille fixe (380px × 600px)
- Les styles s'adaptent automatiquement

## Sécurité

- ✅ Utilisation de l'authentification guest existante (pas d'API publique)
- ✅ Validation côté serveur maintenue
- ✅ Pas de tokens API exposés
- ✅ Cookies sécurisés (httpOnly, sameSite)

## Exemples complets

### Next.js avec TypeScript

```tsx
// app/page.tsx
import { ChatWidget } from '@/components/widget/ChatWidget';

export default function HomePage() {
  return (
    <main>
      <h1>Bienvenue</h1>
      <p>Utilisez le chat pour nous contacter</p>
      
      <ChatWidget config={{
        apiUrl: process.env.NEXT_PUBLIC_API_URL || '',
        model: 'mistral-large-latest',
        position: 'bottom-right',
        primaryColor: '#667eea',
        title: 'Support Client'
      }} />
    </main>
  );
}
```

### Site statique HTML

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mon Site</title>
</head>
<body>
  <header>
    <h1>Mon Site</h1>
  </header>
  
  <main>
    <p>Contenu de votre site...</p>
  </main>
  
  <!-- Widget Chat -->
  <div data-chatbot-widget
       data-api-url="https://api.monsite.com"
       data-model="mistral-large-latest"
       data-position="bottom-right"
       data-primary-color="#667eea"
       data-title="Assistant">
  </div>
  
  <script src="https://api.monsite.com/widget.js"></script>
</body>
</html>
```

## Dépannage

### Le widget ne s'affiche pas

1. Vérifiez que le script est bien chargé
2. Vérifiez la console du navigateur pour les erreurs
3. Assurez-vous que `apiUrl` pointe vers le bon domaine

### Erreurs d'authentification

1. Vérifiez que `/api/auth/guest` est accessible
2. Vérifiez les paramètres CORS si le widget est sur un domaine différent
3. Vérifiez que les cookies sont autorisés

### Les messages ne s'envoient pas

1. Vérifiez que `/api/chat` est accessible
2. Vérifiez que l'authentification fonctionne (cookies de session)
3. Vérifiez la console pour les erreurs réseau

### Le streaming ne fonctionne pas

1. Vérifiez que votre serveur supporte les Server-Sent Events (SSE)
2. Vérifiez que les headers CORS autorisent les streams
3. Vérifiez la console pour les erreurs de parsing

## Support

Pour toute question ou problème, consultez :
- La page d'exemple : `/widget-example`
- Le code source : `public/widget.js`
- Le composant React : `components/widget/ChatWidget.tsx`
