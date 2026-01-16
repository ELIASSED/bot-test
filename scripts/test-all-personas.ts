#!/usr/bin/env tsx
/**
 * Test script for all 10 personas
 * Tests each persona with different scenarios to verify their unique personalities
 */

import { generateAIText } from "../lib/ai/service";
import { personas } from "../lib/ai/personas";
import * as dotenv from "dotenv";
import { resolve } from "path";

// Load environment variables
dotenv.config({ path: resolve(__dirname, "../.env.local") });
dotenv.config({ path: resolve(__dirname, "../.env") });

// Test scenarios to verify persona differences
const testScenarios = [
  {
    name: "Introduction",
    query: "Bonjour, qui êtes-vous et que pouvez-vous faire pour moi ?",
    expectedTraits: ["greeting style", "tone", "personality"],
  },
  {
    name: "Restaurant Recommendation",
    query: "Je cherche un bon restaurant pour ce soir",
    expectedTraits: ["recommendation style", "detail level", "enthusiasm"],
  },
  {
    name: "Hotel Information",
    query: "Quelles sont les heures de check-in et check-out ?",
    expectedTraits: ["formality", "detail orientation", "warmth"],
  },
  {
    name: "Weather Query",
    query: "Quel temps fait-il aujourd'hui à Paris ?",
    expectedTraits: ["response style", "additional context", "tone"],
  },
];

interface TestResult {
  personaId: string;
  personaName: string;
  scenario: string;
  query: string;
  response: string;
  responseLength: number;
  hasMarkdown: boolean;
  hasEmojis: boolean;
  error?: string;
}

const results: TestResult[] = [];

async function testPersona(
  personaId: string,
  personaName: string,
  scenario: string,
  query: string
): Promise<TestResult> {
  const result: TestResult = {
    personaId,
    personaName,
    scenario,
    query,
    response: "",
    responseLength: 0,
    hasMarkdown: false,
    hasEmojis: false,
  };

  try {
    const { text } = await generateAIText({
      messages: [
        {
          id: "1",
          role: "user",
          parts: [{ type: "text", text: query }],
        },
      ] as any,
      requestHints: {
        latitude: 48.866667,
        longitude: 2.333333,
        city: "Paris",
        country: "France",
      },
      isWhatsApp: true, // Use WhatsApp mode for plain text responses
      personaId: personaId,
    });

    result.response = text || "";
    result.responseLength = text?.length || 0;
    result.hasMarkdown = /[*_#`\[\]]/.test(text || "");
    result.hasEmojis = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(text || "");

    // Small delay to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 1000));
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
    console.error(`❌ Error testing ${personaName} (${scenario}):`, error);
  }

  return result;
}

async function runAllTests() {
  console.log("=".repeat(80));
  console.log("🧪 TESTING ALL 10 PERSONAS");
  console.log("=".repeat(80));
  console.log(`\nTotal Personas: ${personas.length}`);
  console.log(`Test Scenarios: ${testScenarios.length}`);
  console.log(`Total Tests: ${personas.length * testScenarios.length}\n`);

  // Test all personas
  for (const persona of personas) {
    console.log(`\n${"=".repeat(80)}`);
    console.log(`👤 Testing Persona: ${persona.name}`);
    console.log(`   Description: ${persona.description}`);
    console.log(`   ID: ${persona.id}`);
    console.log("=".repeat(80));

    for (const scenario of testScenarios) {
      console.log(`\n📋 Scenario: ${scenario.name}`);
      console.log(`   Query: "${scenario.query}"`);
      console.log(`   Expected Traits: ${scenario.expectedTraits.join(", ")}`);

      const result = await testPersona(
        persona.id,
        persona.name,
        scenario.name,
        scenario.query
      );

      results.push(result);

      if (result.error) {
        console.log(`   ❌ ERROR: ${result.error}`);
      } else {
        const issues: string[] = [];
        if (result.hasMarkdown) issues.push("markdown");
        if (result.hasEmojis) issues.push("emojis");
        if (result.responseLength === 0) issues.push("empty");
        
        const statusIcon = issues.length > 0 ? "⚠️" : "✅";
        console.log(`   ${statusIcon} Response (${result.responseLength} chars)${issues.length > 0 ? ` - Issues: ${issues.join(", ")}` : ""}`);
        
        // Display first 150 chars of response (more concise)
        if (result.responseLength > 0) {
          const preview = result.response.substring(0, 150).replace(/\n/g, " ");
          console.log(`   "${preview}${result.responseLength > 150 ? "..." : ""}"`);
        }
      }
    }
  }

  // Summary Report
  console.log("\n\n");
  console.log("=".repeat(80));
  console.log("📊 SUMMARY REPORT");
  console.log("=".repeat(80));

  const successfulTests = results.filter((r) => !r.error);
  const failedTests = results.filter((r) => r.error);
  const withMarkdown = results.filter((r) => r.hasMarkdown);
  const withEmojis = results.filter((r) => r.hasEmojis);
  const emptyResponses = results.filter((r) => r.responseLength === 0);

  console.log(`\n✅ Successful Tests: ${successfulTests.length}/${results.length}`);
  console.log(`❌ Failed Tests: ${failedTests.length}/${results.length}`);
  console.log(`⚠️  Responses with Markdown: ${withMarkdown.length}`);
  console.log(`⚠️  Responses with Emojis: ${withEmojis.length}`);
  console.log(`⚠️  Empty Responses: ${emptyResponses.length}`);

  // Per-persona summary
  console.log(`\n${"-".repeat(80)}`);
  console.log("📈 Per-Persona Summary:");
  console.log("-".repeat(80));

  for (const persona of personas) {
    const personaResults = results.filter((r) => r.personaId === persona.id);
    const personaSuccessful = personaResults.filter((r) => !r.error);
    const avgLength =
      personaSuccessful.length > 0
        ? Math.round(
            personaSuccessful.reduce((sum, r) => sum + r.responseLength, 0) /
              personaSuccessful.length
          )
        : 0;

    console.log(
      `\n${persona.name} (${persona.id}): ${personaSuccessful.length}/${personaResults.length} successful, avg ${avgLength} chars`
    );
  }

  // Detailed issues report
  if (failedTests.length > 0 || withMarkdown.length > 0 || withEmojis.length > 0 || emptyResponses.length > 0) {
    console.log(`\n${"-".repeat(80)}`);
    console.log("⚠️  ISSUES DETECTED:");
    console.log("-".repeat(80));

    if (failedTests.length > 0) {
      console.log(`\n❌ Failed Tests (${failedTests.length}):`);
      for (const test of failedTests) {
        console.log(`   - ${test.personaName} (${test.scenario}): ${test.error}`);
      }
    }

    if (withMarkdown.length > 0) {
      console.log(`\n⚠️  Markdown Detected (${withMarkdown.length}):`);
      for (const test of withMarkdown) {
        console.log(`   - ${test.personaName} (${test.scenario})`);
      }
    }

    if (withEmojis.length > 0) {
      console.log(`\n⚠️  Emojis Detected (${withEmojis.length}):`);
      for (const test of withEmojis) {
        console.log(`   - ${test.personaName} (${test.scenario})`);
      }
    }

    if (emptyResponses.length > 0) {
      console.log(`\n⚠️  Empty Responses (${emptyResponses.length}):`);
      for (const test of emptyResponses) {
        console.log(`   - ${test.personaName} (${test.scenario})`);
      }
    }
  }

  console.log("\n");
  console.log("=".repeat(80));
  console.log("✅ TEST COMPLETE");
  console.log("=".repeat(80));
  console.log("\n");
}

// Run tests
runAllTests().catch((error) => {
  console.error("Fatal error running tests:", error);
  process.exit(1);
});
