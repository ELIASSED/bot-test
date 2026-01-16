<h1 align="center">Hotel Concierge WhatsApp Bot</h1>

<p align="center">
  Intelligent WhatsApp chatbot for Hotel Choiseul Opera, powered by AI and a hybrid QCM system for seamless guest assistance.
</p>

<p align="center">
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#architecture"><strong>Architecture</strong></a> ·
  <a href="#capabilities"><strong>Capabilities</strong></a> ·
  <a href="#tech-stack"><strong>Tech Stack</strong></a> ·
  <a href="#setup"><strong>Setup</strong></a>
</p>

---

## 🌟 Features

### **Hybrid Intelligence System**
- **QCM Flow**: Fast, code-driven responses for common queries (hotel info, recommendations)
- **AI Integration**: Advanced Mistral Large AI for complex questions and multilingual support
- **Smart Routing**: Automatically routes queries to QCM or AI based on intent and language

### **Multilingual Support**
- **Full Language Support**: Responds in any language worldwide (French, English, Spanish, Arabic, Chinese, Japanese, Korean, and more)
- **Automatic Detection**: Detects user language and responds accordingly
- **Language Fallback**: QCM for French/English, AI for all other languages

### **Interactive Experience**
- **WhatsApp Interactive Messages**: Button-based navigation for quick access
- **Welcome Messages**: Personalized greeting with quick action buttons
- **Conversational Flows**: Natural, sequential question-and-answer interactions

### **Guest Services**
- **Hotel Information**: Check-in/out times, parking, WiFi, amenities, policies
- **Local Recommendations**: Verified restaurants, bakeries, supermarkets, gyms near the hotel
- **Weather Updates**: Current weather conditions for Paris
- **Restaurant Bookings**: Direct booking links via TheFork/ZenChef integration
- **Directions & Transport**: Walking directions, public transport routes (metro, bus, RER)

### **AI Capabilities**
- **Multiple Personas**: 10+ predefined AI personalities (from formal to friendly)
- **Context Awareness**: Maintains conversation history (up to 20 messages)
- **Tool Orchestration**: Smart tool selection for weather, recommendations, bookings
- **Guest Identification**: Medialog integration for personalized guest recognition

---

## 🏗️ Architecture

### **Hybrid QCM/AI System**

```
User Message
    ↓
Language Detection (FR/EN/Other)
    ↓
Intent Detection
    ↓
    ├─ QCM Intent? (FR/EN) ──→ QCM Flow (Fast, Code-Driven)
    │                           ├─ Hotel Info
    │                           ├─ Recommendations
    │                           └─ Sequential Navigation
    │
    └─ Complex/Other Language ──→ AI Response (Mistral Large)
                                   ├─ Tool Calls (Weather, Recommendations, Bookings)
                                   ├─ Multilingual Response
                                   └─ Context-Aware Conversations
```

### **Key Components**

- **Intent Detector** (`lib/whatsapp/intent-detector.ts`): Routes queries to QCM or AI
- **QCM Flows** (`lib/whatsapp/qcm-flow.ts`): Structured conversational flows for common queries
- **Flow State Management** (`lib/whatsapp/flow-state.ts`): Persists conversation state in database
- **AI Service** (`lib/ai/service.ts`): Mistral Large integration with tool orchestration
- **WhatsApp Integration** (`lib/whatsapp.ts`): WhatsApp Business API wrapper

---

## 🎯 Capabilities

### **Hotel Services Information**
- Check-in/check-out times and policies
- Parking availability and pricing (50€/day)
- Free WiFi throughout the hotel
- Luggage storage (24/7 secure facility)
- Pet policies and children's accommodations
- Breakfast service hours and locations
- Room amenities (AC, safe, etc.)
- Airport shuttles and transport services
- Multi-language reception support

### **Local Recommendations (Whitelisted)**
- **Restaurants**: Le Mesturet, Café de la Paix, Restaurant Drouant, Villa Dondelli
- **Bakeries**: Eric Kayser Vendôme, Le Petit Fournil, Pains et Gourmandises
- **Supermarkets**: Monoprix, Franprix, Carrefour City
- **Gyms**: R2 Vendôme, L'Usine Saint-Lazare, Neoness Madeleine
- **Pharmacies**: Pharmacie de l'Opéra, Pharmacie du Louvre

### **AI Tools Available**
1. **getWeather**: Current weather conditions for Paris
2. **getLocalRecommendations**: Whitelisted local establishments (strict enforcement)
3. **bookRestaurant**: Generate booking links via TheFork/ZenChef
4. **getDirections**: Walking/driving directions from hotel
5. **getPublicTransport**: Metro, bus, RER routes and nearby stations

---

## 🛠️ Tech Stack

### **Core Framework**
- **[Next.js 16](https://nextjs.org)** with App Router
- **[TypeScript](https://www.typescriptlang.org/)** for type safety
- **[Vercel AI SDK](https://ai-sdk.dev/)** for LLM integration

### **AI & Models**
- **Mistral Large**: Primary LLM for conversational AI
- **Vercel AI SDK**: Unified API for text generation and tool calls
- **Custom Prompts**: Highly optimized system prompts for WhatsApp formatting

### **Messaging & Integration**
- **WhatsApp Business API**: Message sending and receiving via webhooks
- **Interactive Messages**: Button replies and list messages support
- **Message Chunking**: Automatic splitting of long messages (4000 char chunks)

### **Data Persistence**
- **SQLite**: Lightweight database for development
- **Drizzle ORM**: Type-safe database queries and migrations
- **Chat History**: Persistent message storage with conversation context

### **Additional Services**
- **Medialog Integration**: Guest identification and personalization
- **ngrok**: Local webhook development (development only)

### **Code Quality**
- **Biome**: Fast formatter and linter (Ultracite rules)
- **TypeScript Strict Mode**: Maximum type safety
- **Accessibility**: WCAG-compliant components

---

## 🚀 Setup

### **Prerequisites**
- Node.js 18+ and npm/pnpm
- WhatsApp Business API account with webhook access
- Mistral API key (or compatible LLM provider)
- (Optional) Medialog API credentials for guest identification

### **Installation**

1. **Clone the repository**
```bash
git clone <repository-url>
cd bot_test
```

2. **Install dependencies**
```bash
pnpm install
# or
npm install
```

3. **Set up environment variables**

Copy `.env.example` to `.env.local` and configure:

```env
# WhatsApp Business API
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_WEBHOOK_VERIFY_TOKEN=your_verify_token

# AI Provider (Mistral)
MISTRAL_API_KEY=your_mistral_api_key

# Database (SQLite for dev)
DATABASE_URL=file:./data.db

# Medialog (Optional)
MEDIALOG_API_KEY=your_medialog_api_key
MEDIALOG_API_URL=your_medialog_api_url

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

4. **Initialize database**
```bash
pnpm db:migrate
# or
npm run db:migrate
```

5. **Run development server**
```bash
pnpm dev
# or
npm run dev
```

6. **Set up webhook (Local Development)**

For local development, use ngrok to expose your local server:

```bash
# Terminal 1: Run Next.js
pnpm dev

# Terminal 2: Run ngrok (install via brew install ngrok)
ngrok http 3000
```

Update your WhatsApp webhook URL to: `https://<ngrok-url>/api/webhook-whatsapp`

### **Production Deployment**

The app is ready for deployment on **Vercel**:

1. Connect your repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy - Vercel will automatically build and deploy

Update your WhatsApp webhook to: `https://your-domain.vercel.app/api/webhook-whatsapp`

---

## 📋 API Endpoints

### **Webhook Endpoints**

- `GET /api/webhook-whatsapp` - Meta webhook verification
- `POST /api/webhook-whatsapp` - WhatsApp message webhook handler

### **Internal Endpoints**

- `POST /api/whatsapp` - Legacy WhatsApp endpoint (maintained for compatibility)
- `GET /api/chat` - Web chat interface endpoint

---

## 🎨 AI Personas

The system supports multiple AI personas for different communication styles:

- **Jean-Pierre** (default): Formal, professional concierge
- **Sophie**: Friendly, warm assistant
- **Marc**: Casual, laid-back helper
- **And more...** (see `lib/ai/personas.ts`)

Personas can be switched dynamically to match guest preferences.

---

## 📝 Configuration

### **Hotel Configuration**

Hotel-specific settings are centralized in `lib/config/hotel.config.ts`:

- Hotel name and contact information
- Business rules (check-in/out, policies, pricing)
- Whitelisted recommendations
- Multi-language support rules

### **QCM Flows**

Conversational flows are defined in `lib/whatsapp/qcm-flow.ts`:

- Hotel information flow
- Recommendations flow
- Booking flows

---

## 🧪 Testing

### **Test Personas**
```bash
pnpm test:personas
# or
npm run test:personas
```

Tests all 10 AI personas across different scenarios to verify formatting, multilingual support, and response quality.

### **Manual Testing**

Use the test scripts in `scripts/`:
- `test-welcome-message.ts`: Test interactive welcome messages
- `test-all-personas.ts`: Comprehensive persona testing

---

## 🔒 Security & Privacy

- **Environment Variables**: All secrets stored in environment variables
- **Webhook Verification**: Meta webhook verification token validation
- **Input Validation**: All user inputs validated before processing
- **Error Masking**: Internal errors not exposed to users
- **Data Persistence**: Chat history stored securely in database

---

## 📚 Key Features Explained

### **QCM System Benefits**
- **Speed**: Instant responses for common queries
- **Consistency**: Guaranteed accurate hotel information
- **Efficiency**: Reduces AI API calls and costs
- **Reliability**: Code-driven responses, no hallucinations

### **AI Fallback Benefits**
- **Flexibility**: Handles any question or language
- **Intelligence**: Context-aware, conversational responses
- **Tool Integration**: Dynamic tool selection based on intent
- **Personalization**: Adapts to guest preferences

### **Formatting Rules**
- **Zero Markdown**: Plain text only for WhatsApp compatibility
- **No Emojis**: Clean, professional messages
- **Conversational Paragraphs**: Natural, readable format
- **Post-processing**: Automatic cleanup of AI responses

---

## 🤝 Contributing

This is a custom-built solution for Hotel Choiseul Opera. For modifications:

1. Follow TypeScript strict mode guidelines
2. Use Biome for formatting (Ultracite rules)
3. Maintain QCM/AI hybrid architecture
4. Test multilingual support thoroughly
5. Ensure WhatsApp formatting compliance

---

## 📄 License

Proprietary - Hotel Choiseul Opera

---

## 🆘 Support

For issues or questions:
- Check logs in console for debugging
- Verify webhook configuration in WhatsApp Business Manager
- Ensure environment variables are correctly set
- Review `lib/whatsapp/intent-detector.ts` for routing issues

---

## 🎯 Roadmap

Future enhancements may include:
- Voice message support
- Image/PDF handling
- Multi-hotel support
- Advanced analytics dashboard
- Guest preference learning

---

<p align="center">
  Built with ❤️ for Hotel Choiseul Opera
</p>
