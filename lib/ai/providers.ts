import { mistral } from "@ai-sdk/mistral";
import {
  customProvider,
  extractReasoningMiddleware,
  wrapLanguageModel,
} from "ai";
import { isTestEnvironment } from "../constants";

const THINKING_SUFFIX_REGEX = /-thinking$/;

export const myProvider = isTestEnvironment
  ? (() => {
      const {
        artifactModel,
        chatModel,
        reasoningModel,
        titleModel,
      } = require("./models.mock");
      return customProvider({
        languageModels: {
          "chat-model": chatModel,
          "chat-model-reasoning": reasoningModel,
          "title-model": titleModel,
          "artifact-model": artifactModel,
        },
      });
    })()
  : null;

export function getLanguageModel(modelId: string) {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel(modelId);
  }

  // Force use of Mistral models only
  let mistralModelId = "mistral-large-latest";
  
  if (modelId.includes("ministral-8b")) {
    mistralModelId = "ministral-8b-latest";
  } else if (modelId.includes("mistral-small")) {
    mistralModelId = "mistral-small-latest";
  } else if (modelId.includes("mistral-large")) {
    mistralModelId = "mistral-large-latest";
  }

  const isReasoningModel =
    modelId.includes("reasoning") || modelId.endsWith("-thinking");

  if (isReasoningModel) {
    // Mistral doesn't have a direct "thinking" model in the same way Anthropic does, 
    // but we can preserve the structure if needed. 
    // For now, we'll just use the base model as Mistral handles reasoning internally if using Large 2.
    return mistral(mistralModelId);
  }

  return mistral(mistralModelId);
}

export function getTitleModel() {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("title-model");
  }
  return mistral("ministral-8b-latest");
}

export function getArtifactModel() {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("artifact-model");
  }
  return mistral("mistral-large-latest");
}
