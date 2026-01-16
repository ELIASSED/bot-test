import { ChatWidget } from "@/components/widget/ChatWidget";

export default function WidgetExamplePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Exemple d'intégration du Widget Chat
        </h1>
        
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-4">Méthode 1 : Composant React</h2>
          <p className="text-gray-600 mb-4">
            Utilisez le composant React pour intégrer facilement le widget dans votre application Next.js.
          </p>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <pre className="text-sm overflow-x-auto">
{`import { ChatWidget } from '@/components/widget/ChatWidget';

export default function Page() {
  return (
    <div>
      <h1>Mon Site</h1>
      <ChatWidget config={{
        apiUrl: 'https://votre-domaine.com',
        model: 'mistral-large-latest',
        position: 'bottom-right',
        primaryColor: '#667eea',
        title: 'Assistant Chat'
      }} />
    </div>
  );
}`}
            </pre>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-4">Méthode 2 : JavaScript Vanilla</h2>
          <p className="text-gray-600 mb-4">
            Pour les sites statiques ou non-React, chargez le script directement.
          </p>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <pre className="text-sm overflow-x-auto">
{`<!DOCTYPE html>
<html>
<head>
  <title>Mon Site</title>
</head>
<body>
  <h1>Mon Site</h1>
  
  <!-- Option 1: Auto-initialisation avec data attributes -->
  <div data-chatbot-widget
       data-api-url="https://votre-domaine.com"
       data-model="mistral-large-latest"
       data-position="bottom-right">
  </div>
  
  <!-- Option 2: Initialisation manuelle -->
  <script src="https://votre-domaine.com/widget.js"></script>
  <script>
    ChatWidget.init({
      apiUrl: 'https://votre-domaine.com',
      model: 'mistral-large-latest',
      position: 'bottom-right',
      primaryColor: '#667eea',
      title: 'Assistant Chat'
    });
  </script>
</body>
</html>`}
            </pre>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-4">Options de configuration</h2>
          <div className="space-y-2 text-sm">
            <div>
              <code className="bg-gray-100 px-2 py-1 rounded">apiUrl</code>
              <span className="ml-2 text-gray-600">URL de votre API (par défaut: origine actuelle)</span>
            </div>
            <div>
              <code className="bg-gray-100 px-2 py-1 rounded">model</code>
              <span className="ml-2 text-gray-600">Modèle AI à utiliser (par défaut: 'mistral-large-latest')</span>
            </div>
            <div>
              <code className="bg-gray-100 px-2 py-1 rounded">position</code>
              <span className="ml-2 text-gray-600">Position du widget: 'bottom-right', 'bottom-left', 'top-right', 'top-left'</span>
            </div>
            <div>
              <code className="bg-gray-100 px-2 py-1 rounded">primaryColor</code>
              <span className="ml-2 text-gray-600">Couleur principale (par défaut: '#667eea')</span>
            </div>
            <div>
              <code className="bg-gray-100 px-2 py-1 rounded">buttonText</code>
              <span className="ml-2 text-gray-600">Texte du bouton (par défaut: '💬 Chat')</span>
            </div>
            <div>
              <code className="bg-gray-100 px-2 py-1 rounded">placeholder</code>
              <span className="ml-2 text-gray-600">Placeholder de l'input (par défaut: 'Tapez votre message...')</span>
            </div>
            <div>
              <code className="bg-gray-100 px-2 py-1 rounded">title</code>
              <span className="ml-2 text-gray-600">Titre de la fenêtre de chat (par défaut: 'Assistant Chat')</span>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            ⚠️ Important
          </h3>
          <ul className="list-disc list-inside space-y-2 text-blue-800">
            <li>Le widget s'authentifie automatiquement en tant que guest</li>
            <li>L'API doit être accessible depuis le domaine où le widget est intégré</li>
            <li>Les cookies de session sont nécessaires pour maintenir l'authentification</li>
            <li>Le widget utilise l'API privée /api/chat qui nécessite une session valide</li>
          </ul>
        </div>
      </div>

      {/* Widget intégré sur cette page */}
      <ChatWidget
        config={{
          apiUrl: typeof window !== "undefined" ? window.location.origin : "",
          model: "mistral-large-latest",
          position: "bottom-right",
          primaryColor: "#667eea",
          title: "Assistant Chat - Exemple",
        }}
      />
    </div>
  );
}
