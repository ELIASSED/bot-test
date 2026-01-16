import { conciergePrompt } from "../base/concierge";
import { artifactsPrompt } from "../base/artifacts";

/**
 * Web/mobile prompt
 * Includes artifacts support for web interface
 */
export const webPrompt = `${conciergePrompt}

${artifactsPrompt}`;
