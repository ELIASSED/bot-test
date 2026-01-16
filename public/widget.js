/**
 * Chat Widget - Widget JavaScript standalone pour intégration sur site statique
 * S'authentifie automatiquement en tant que guest et utilise l'API privée /api/chat
 */

(function() {
  'use strict';

  // Configuration par défaut
  const DEFAULT_CONFIG = {
    apiUrl: window.location.origin,
    model: 'mistral-large-latest',
    position: 'bottom-right',
    theme: 'light',
    primaryColor: '#667eea',
    buttonText: '💬 Chat',
    placeholder: 'Tapez votre message...',
    title: 'Assistant Chat'
  };

  // Générer un UUID simple
  function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // Classe principale du widget
  class ChatWidget {
    constructor(config = {}) {
      this.config = { ...DEFAULT_CONFIG, ...config };
      this.chatId = generateUUID();
      this.messages = [];
      this.isOpen = false;
      this.isAuthenticated = false;
      this.isLoading = false;
      this.abortController = null;
      
      this.init();
    }

    async init() {
      // Créer le DOM du widget
      this.createWidgetDOM();
      
      // S'authentifier automatiquement
      await this.ensureAuthenticated();
      
      // Attacher les événements
      this.attachEvents();
    }

    createWidgetDOM() {
      // Créer le conteneur principal
      const widgetContainer = document.createElement('div');
      widgetContainer.id = 'chatbot-widget-container';
      widgetContainer.className = 'chatbot-widget-container';
      
      // Créer le bouton flottant
      const button = document.createElement('button');
      button.id = 'chatbot-widget-button';
      button.className = 'chatbot-widget-button';
      button.innerHTML = this.config.buttonText;
      button.setAttribute('aria-label', 'Ouvrir le chat');
      
      // Créer la fenêtre de chat
      const chatWindow = document.createElement('div');
      chatWindow.id = 'chatbot-widget-window';
      chatWindow.className = 'chatbot-widget-window chatbot-widget-hidden';
      
      chatWindow.innerHTML = `
        <div class="chatbot-widget-header">
          <h3 class="chatbot-widget-title">${this.config.title}</h3>
          <button class="chatbot-widget-close" aria-label="Fermer le chat">×</button>
        </div>
        <div class="chatbot-widget-messages" id="chatbot-widget-messages"></div>
        <div class="chatbot-widget-input-container">
          <textarea 
            class="chatbot-widget-input" 
            id="chatbot-widget-input"
            placeholder="${this.config.placeholder}"
            rows="1"
          ></textarea>
          <button class="chatbot-widget-send" id="chatbot-widget-send" aria-label="Envoyer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      `;
      
      widgetContainer.appendChild(button);
      widgetContainer.appendChild(chatWindow);
      document.body.appendChild(widgetContainer);
      
      // Injecter les styles
      this.injectStyles();
      
      // Références DOM
      this.button = button;
      this.chatWindow = chatWindow;
      this.messagesContainer = document.getElementById('chatbot-widget-messages');
      this.input = document.getElementById('chatbot-widget-input');
      this.sendButton = document.getElementById('chatbot-widget-send');
    }

    injectStyles() {
      const styleId = 'chatbot-widget-styles';
      if (document.getElementById(styleId)) return;
      
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        .chatbot-widget-container {
          position: fixed;
          z-index: 9999;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        }
        
        .chatbot-widget-button {
          position: fixed;
          ${this.config.position === 'bottom-right' ? 'bottom: 20px; right: 20px;' : ''}
          ${this.config.position === 'bottom-left' ? 'bottom: 20px; left: 20px;' : ''}
          ${this.config.position === 'top-right' ? 'top: 20px; right: 20px;' : ''}
          ${this.config.position === 'top-left' ? 'top: 20px; left: 20px;' : ''}
          background: ${this.config.primaryColor};
          color: white;
          border: none;
          border-radius: 50px;
          padding: 14px 24px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          transition: transform 0.2s, box-shadow 0.2s;
        }
        
        .chatbot-widget-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
        }
        
        .chatbot-widget-button:active {
          transform: translateY(0);
        }
        
        .chatbot-widget-window {
          position: fixed;
          ${this.config.position === 'bottom-right' ? 'bottom: 80px; right: 20px;' : ''}
          ${this.config.position === 'bottom-left' ? 'bottom: 80px; left: 20px;' : ''}
          ${this.config.position === 'top-right' ? 'top: 80px; right: 20px;' : ''}
          ${this.config.position === 'top-left' ? 'top: 80px; left: 20px;' : ''}
          width: 380px;
          max-width: calc(100vw - 40px);
          height: 600px;
          max-height: calc(100vh - 120px);
          background: white;
          border-radius: 16px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transition: opacity 0.3s, transform 0.3s;
        }
        
        .chatbot-widget-hidden {
          opacity: 0;
          transform: scale(0.9) translateY(10px);
          pointer-events: none;
        }
        
        .chatbot-widget-header {
          background: ${this.config.primaryColor};
          color: white;
          padding: 16px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .chatbot-widget-title {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
        }
        
        .chatbot-widget-close {
          background: none;
          border: none;
          color: white;
          font-size: 28px;
          line-height: 1;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: background 0.2s;
        }
        
        .chatbot-widget-close:hover {
          background: rgba(255, 255, 255, 0.2);
        }
        
        .chatbot-widget-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        .chatbot-widget-message {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .chatbot-widget-message-user {
          align-items: flex-end;
        }
        
        .chatbot-widget-message-assistant {
          align-items: flex-start;
        }
        
        .chatbot-widget-message-bubble {
          max-width: 80%;
          padding: 12px 16px;
          border-radius: 18px;
          word-wrap: break-word;
          line-height: 1.5;
        }
        
        .chatbot-widget-message-user .chatbot-widget-message-bubble {
          background: ${this.config.primaryColor};
          color: white;
          border-bottom-right-radius: 4px;
        }
        
        .chatbot-widget-message-assistant .chatbot-widget-message-bubble {
          background: #f1f3f5;
          color: #212529;
          border-bottom-left-radius: 4px;
        }
        
        .chatbot-widget-message-loading {
          display: inline-flex;
          gap: 4px;
          padding: 12px 16px;
          background: #f1f3f5;
          border-radius: 18px;
          border-bottom-left-radius: 4px;
        }
        
        .chatbot-widget-message-loading span {
          width: 8px;
          height: 8px;
          background: #666;
          border-radius: 50%;
          animation: chatbot-widget-bounce 1.4s infinite ease-in-out;
        }
        
        .chatbot-widget-message-loading span:nth-child(1) {
          animation-delay: -0.32s;
        }
        
        .chatbot-widget-message-loading span:nth-child(2) {
          animation-delay: -0.16s;
        }
        
        @keyframes chatbot-widget-bounce {
          0%, 80%, 100% {
            transform: scale(0);
          }
          40% {
            transform: scale(1);
          }
        }
        
        .chatbot-widget-input-container {
          border-top: 1px solid #e9ecef;
          padding: 16px;
          display: flex;
          gap: 8px;
          align-items: flex-end;
        }
        
        .chatbot-widget-input {
          flex: 1;
          border: 1px solid #e9ecef;
          border-radius: 20px;
          padding: 10px 16px;
          font-size: 14px;
          font-family: inherit;
          resize: none;
          max-height: 120px;
          outline: none;
          transition: border-color 0.2s;
        }
        
        .chatbot-widget-input:focus {
          border-color: ${this.config.primaryColor};
        }
        
        .chatbot-widget-send {
          background: ${this.config.primaryColor};
          color: white;
          border: none;
          border-radius: 50%;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.2s, transform 0.2s;
          flex-shrink: 0;
        }
        
        .chatbot-widget-send:hover:not(:disabled) {
          background: ${this.config.primaryColor}dd;
          transform: scale(1.05);
        }
        
        .chatbot-widget-send:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        
        .chatbot-widget-error {
          padding: 12px 16px;
          background: #fee;
          color: #c33;
          border-radius: 8px;
          font-size: 14px;
          margin: 8px 20px;
        }
        
        @media (max-width: 480px) {
          .chatbot-widget-window {
            width: 100%;
            height: 100%;
            max-width: 100vw;
            max-height: 100vh;
            border-radius: 0;
            ${this.config.position === 'bottom-right' || this.config.position === 'bottom-left' ? 'bottom: 0;' : 'top: 0;'}
            ${this.config.position === 'bottom-right' || this.config.position === 'top-right' ? 'right: 0;' : 'left: 0;'}
          }
        }
      `;
      
      document.head.appendChild(style);
    }

    attachEvents() {
      // Ouvrir/fermer le chat
      this.button.addEventListener('click', () => this.toggleChat());
      const closeButton = this.chatWindow.querySelector('.chatbot-widget-close');
      closeButton.addEventListener('click', () => this.closeChat());
      
      // Envoyer un message
      this.sendButton.addEventListener('click', () => this.sendMessage());
      this.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.sendMessage();
        }
      });
      
      // Auto-resize textarea
      this.input.addEventListener('input', () => {
        this.input.style.height = 'auto';
        this.input.style.height = Math.min(this.input.scrollHeight, 120) + 'px';
      });
    }

    async ensureAuthenticated() {
      if (this.isAuthenticated) return;
      
      try {
        // Vérifier si on a déjà une session (via cookie)
        const response = await fetch(`${this.config.apiUrl}/api/auth/guest`, {
          method: 'GET',
          credentials: 'include',
          redirect: 'manual'
        });
        
        // Si on a une session, on est bon
        if (response.ok || response.status === 0) {
          this.isAuthenticated = true;
          return;
        }
        
        // Sinon, créer une session guest
        const guestResponse = await fetch(`${this.config.apiUrl}/api/auth/guest?redirectUrl=${encodeURIComponent(window.location.href)}`, {
          method: 'GET',
          credentials: 'include',
          redirect: 'follow'
        });
        
        if (guestResponse.ok) {
          this.isAuthenticated = true;
        }
      } catch (error) {
        console.error('Erreur d\'authentification:', error);
        this.showError('Erreur de connexion. Veuillez réessayer.');
      }
    }

    toggleChat() {
      if (this.isOpen) {
        this.closeChat();
      } else {
        this.openChat();
      }
    }

    openChat() {
      this.isOpen = true;
      this.chatWindow.classList.remove('chatbot-widget-hidden');
      this.input.focus();
    }

    closeChat() {
      this.isOpen = false;
      this.chatWindow.classList.add('chatbot-widget-hidden');
      // Annuler les requêtes en cours
      if (this.abortController) {
        this.abortController.abort();
        this.abortController = null;
      }
    }

    async sendMessage() {
      const text = this.input.value.trim();
      if (!text || this.isLoading) return;
      
      // Ajouter le message utilisateur à l'interface
      this.addMessage('user', text);
      this.input.value = '';
      this.input.style.height = 'auto';
      
      // Désactiver l'input
      this.setLoading(true);
      
      try {
        await this.sendMessageToAPI(text);
      } catch (error) {
        console.error('Erreur lors de l\'envoi:', error);
        this.showError('Erreur lors de l\'envoi du message. Veuillez réessayer.');
        this.setLoading(false);
      }
    }

    async sendMessageToAPI(text) {
      // S'assurer qu'on est authentifié
      await this.ensureAuthenticated();
      
      const messageId = generateUUID();
      
      // Créer la requête
      const requestBody = {
        id: this.chatId,
        message: {
          id: messageId,
          role: 'user',
          parts: [{ type: 'text', text: text }]
        },
        selectedChatModel: this.config.model,
        selectedVisibilityType: 'private'
      };
      
      // Créer un AbortController pour pouvoir annuler
      this.abortController = new AbortController();
      
      // Afficher le message de chargement
      const loadingId = this.addLoadingMessage();
      
      try {
        const response = await fetch(`${this.config.apiUrl}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(requestBody),
          signal: this.abortController.signal
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.cause || `Erreur ${response.status}`);
        }
        
        // Lire le stream SSE
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let assistantMessage = '';
        
        // Supprimer le message de chargement
        this.removeLoadingMessage(loadingId);
        
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                
                // Traiter les différents types de données
                if (data.type === 'text-delta') {
                  assistantMessage += data.textDelta;
                  this.updateLastMessage('assistant', assistantMessage);
                } else if (data.type === 'finish') {
                  // Message terminé
                  this.setLoading(false);
                  this.abortController = null;
                  return;
                }
              } catch (e) {
                // Ignorer les erreurs de parsing
              }
            }
          }
        }
        
        this.setLoading(false);
        this.abortController = null;
        
      } catch (error) {
        if (error.name === 'AbortError') {
          // Requête annulée, c'est normal
          return;
        }
        throw error;
      }
    }

    addMessage(role, text) {
      const messageDiv = document.createElement('div');
      messageDiv.className = `chatbot-widget-message chatbot-widget-message-${role}`;
      messageDiv.innerHTML = `
        <div class="chatbot-widget-message-bubble">${this.escapeHtml(text)}</div>
      `;
      
      this.messagesContainer.appendChild(messageDiv);
      this.scrollToBottom();
      
      return messageDiv;
    }

    addLoadingMessage() {
      const loadingId = generateUUID();
      const loadingDiv = document.createElement('div');
      loadingDiv.id = loadingId;
      loadingDiv.className = 'chatbot-widget-message chatbot-widget-message-assistant';
      loadingDiv.innerHTML = `
        <div class="chatbot-widget-message-loading">
          <span></span>
          <span></span>
          <span></span>
        </div>
      `;
      
      this.messagesContainer.appendChild(loadingDiv);
      this.scrollToBottom();
      
      return loadingId;
    }

    removeLoadingMessage(loadingId) {
      const loadingElement = document.getElementById(loadingId);
      if (loadingElement) {
        loadingElement.remove();
      }
    }

    updateLastMessage(role, text) {
      const messages = this.messagesContainer.querySelectorAll('.chatbot-widget-message-assistant');
      const lastMessage = messages[messages.length - 1];
      
      if (lastMessage) {
        const bubble = lastMessage.querySelector('.chatbot-widget-message-bubble');
        if (bubble) {
          bubble.textContent = text;
          this.scrollToBottom();
        }
      } else {
        // Créer un nouveau message si aucun n'existe
        this.addMessage(role, text);
      }
    }

    showError(message) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'chatbot-widget-error';
      errorDiv.textContent = message;
      
      this.messagesContainer.appendChild(errorDiv);
      this.scrollToBottom();
      
      // Supprimer l'erreur après 5 secondes
      setTimeout(() => {
        errorDiv.remove();
      }, 5000);
    }

    setLoading(loading) {
      this.isLoading = loading;
      this.input.disabled = loading;
      this.sendButton.disabled = loading;
    }

    scrollToBottom() {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
  }

  // API publique
  window.ChatWidget = {
    init: function(config) {
      return new ChatWidget(config);
    }
  };

  // Auto-initialisation si un élément avec data-chatbot-widget existe
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }

  function autoInit() {
    const widgetElement = document.querySelector('[data-chatbot-widget]');
    if (widgetElement) {
      const config = {
        apiUrl: widgetElement.dataset.apiUrl || DEFAULT_CONFIG.apiUrl,
        model: widgetElement.dataset.model || DEFAULT_CONFIG.model,
        position: widgetElement.dataset.position || DEFAULT_CONFIG.position,
        theme: widgetElement.dataset.theme || DEFAULT_CONFIG.theme,
        primaryColor: widgetElement.dataset.primaryColor || DEFAULT_CONFIG.primaryColor,
        buttonText: widgetElement.dataset.buttonText || DEFAULT_CONFIG.buttonText,
        placeholder: widgetElement.dataset.placeholder || DEFAULT_CONFIG.placeholder,
        title: widgetElement.dataset.title || DEFAULT_CONFIG.title
      };
      
      window.chatWidgetInstance = new ChatWidget(config);
    }
  }

})();
