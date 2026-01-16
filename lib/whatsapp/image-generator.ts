/**
 * Helper pour générer des images HTML/CSS stylisées
 * 
 * Note: Pour convertir HTML/CSS en image, vous avez plusieurs options:
 * 1. Utiliser Puppeteer (nécessite installation: npm install puppeteer)
 * 2. Utiliser un service externe comme htmlcsstoimage.com
 * 3. Utiliser Playwright (déjà dans devDependencies)
 * 
 * Exemple d'utilisation pour la météo:
 * const imageUrl = await generateWeatherImage(weatherData);
 * await sendWhatsAppImage(to, imageUrl, "Météo du jour");
 */

export interface WeatherData {
  cityName: string;
  temperature: number;
  unit: string;
  condition: string;
  sunrise?: string;
  sunset?: string;
}

/**
 * Génère du HTML/CSS pour une carte météo stylisée
 */
export function generateWeatherHTML(weather: WeatherData): string {
  const emoji = getWeatherEmoji(weather.condition);
  
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 20px;
    }
    .weather-card {
      background: white;
      border-radius: 24px;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 400px;
      width: 100%;
    }
    .city {
      font-size: 24px;
      font-weight: 600;
      color: #333;
      margin-bottom: 10px;
    }
    .temperature {
      font-size: 72px;
      font-weight: 700;
      color: #667eea;
      margin: 20px 0;
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }
    .unit {
      font-size: 36px;
      margin-top: 10px;
    }
    .condition {
      font-size: 20px;
      color: #666;
      margin-bottom: 30px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .emoji {
      font-size: 32px;
    }
    .details {
      display: flex;
      justify-content: space-between;
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
    .detail-item {
      text-align: center;
    }
    .detail-label {
      font-size: 12px;
      color: #999;
      text-transform: uppercase;
      margin-bottom: 5px;
    }
    .detail-value {
      font-size: 18px;
      font-weight: 600;
      color: #333;
    }
  </style>
</head>
<body>
  <div class="weather-card">
    <div class="city">${escapeHtml(weather.cityName)}</div>
    <div class="temperature">
      ${Math.round(weather.temperature)}
      <span class="unit">${weather.unit}</span>
    </div>
    <div class="condition">
      <span class="emoji">${emoji}</span>
      <span>${escapeHtml(weather.condition)}</span>
    </div>
    <div class="details">
      ${weather.sunrise ? `
      <div class="detail-item">
        <div class="detail-label">Lever</div>
        <div class="detail-value">${weather.sunrise}</div>
      </div>
      ` : ''}
      ${weather.sunset ? `
      <div class="detail-item">
        <div class="detail-label">Coucher</div>
        <div class="detail-value">${weather.sunset}</div>
      </div>
      ` : ''}
    </div>
  </div>
</body>
</html>
  `.trim();
}

function getWeatherEmoji(condition: string): string {
  const lowerCondition = condition.toLowerCase();
  if (lowerCondition.includes("clear") || lowerCondition.includes("sunny")) {
    return "☀️";
  }
  if (lowerCondition.includes("cloud")) {
    return "☁️";
  }
  if (lowerCondition.includes("rain")) {
    return "🌧️";
  }
  if (lowerCondition.includes("snow")) {
    return "❄️";
  }
  if (lowerCondition.includes("thunder")) {
    return "⛈️";
  }
  if (lowerCondition.includes("fog")) {
    return "🌫️";
  }
  return "🌤️";
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m] || m);
}

/**
 * Convertit HTML en image en utilisant Playwright (déjà installé)
 * 
 * Note: Cette fonction nécessite que Playwright soit installé
 * Installation: npx playwright install chromium
 */
export async function htmlToImage(html: string): Promise<Buffer> {
  // Option 1: Utiliser Playwright (déjà dans devDependencies)
  // Note: Vous devrez peut-être installer les browsers: npx playwright install chromium
  try {
    const { chromium } = await import("playwright");
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle" });
    const screenshot = await page.screenshot({ type: "png", fullPage: true });
    await browser.close();
    return screenshot;
  } catch (error) {
    console.error("Error generating image with Playwright:", error);
    throw new Error("Failed to generate image. Make sure Playwright is installed: npx playwright install chromium");
  }
}

/**
 * Alternative: Utiliser un service externe (htmlcsstoimage.com)
 * Nécessite une clé API
 */
export async function htmlToImageViaService(
  html: string,
  apiKey?: string
): Promise<string> {
  if (!apiKey) {
    throw new Error("API key required for htmlcsstoimage service");
  }

  const response = await fetch("https://hcti.io/v1/image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`api-key:${apiKey}`).toString("base64")}`,
    },
    body: JSON.stringify({
      html,
      css: "", // CSS peut être inclus dans le HTML
      width: 800,
      height: 600,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to generate image via service");
  }

  const data = await response.json();
  return data.url; // URL de l'image générée
}