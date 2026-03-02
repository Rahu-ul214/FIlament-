import * as functions from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import {defineSecret} from "firebase-functions/params";
import * as https from "https";
import * as http from "http";
import {URL} from "url";

const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");
const ANTHROPIC_MODEL_SECRET = defineSecret("ANTHROPIC_MODEL");

const DEFAULT_MODEL = "claude-3-5-haiku-20241022";

interface AnthropicMessage {
  role: string;
  content: AnthropicContent[];
}

interface AnthropicContent {
  type: string;
  text?: string;
  source?: {
    type: string;
    media_type: string;
    data: string;
  };
}

interface AnthropicRequest {
  model: string;
  max_tokens: number;
  messages: AnthropicMessage[];
}

interface ExtractedFields {
  brand?: string;
  material?: string;
  color?: string;
  weightGrams?: number;
  serial?: string;
  diameterMm?: number;
  type?: string;
  confidence?: {
    brand?: string;
    material?: string;
    color?: string;
    weightGrams?: string;
    serial?: string;
    diameterMm?: string;
  };
}

function makeHttpRequest(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: string
): Promise<{statusCode: number; data: string}> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === "https:";
    const options = {
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method,
      headers,
    };

    const reqModule = isHttps ? https : http;
    const req = reqModule.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () =>
        resolve({statusCode: res.statusCode || 0, data})
      );
    });

    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

export const visionExtract = functions.onRequest(
  {
    secrets: [ANTHROPIC_API_KEY, ANTHROPIC_MODEL_SECRET],
    cors: true,
    timeoutSeconds: 60,
    memory: "512MiB",
  },
  async (req, res) => {
    if (req.method === "OPTIONS") {
      res.set("Access-Control-Allow-Origin", "*");
      res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      res.set("Access-Control-Allow-Headers", "Content-Type");
      res.status(204).send("");
      return;
    }

    if (req.method !== "POST") {
      res.status(405).json({error: "Method not allowed"});
      return;
    }

    const apiKey = ANTHROPIC_API_KEY.value();
    if (!apiKey) {
      logger.error("ANTHROPIC_API_KEY secret is not set");
      res.status(500).json({error: "AI service not configured"});
      return;
    }

    const {imageData} = req.body as {imageData?: string};
    if (!imageData) {
      res.status(400).json({error: "imageData is required"});
      return;
    }

    // Extract base64 data and media type from data URL or raw base64
    let base64Data: string;
    let mediaType = "image/jpeg";

    if (imageData.startsWith("data:")) {
      const matches = imageData.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches) {
        res.status(400).json({error: "Invalid data URL format"});
        return;
      }
      mediaType = matches[1];
      base64Data = matches[2];
    } else {
      base64Data = imageData;
    }

    const modelSecretVal = ANTHROPIC_MODEL_SECRET.value();
    const model = modelSecretVal || DEFAULT_MODEL;

    const prompt = `You are analyzing a photo of a 3D printer filament spool or box label.
Extract the following fields and return ONLY valid JSON with this exact structure:
{
  "brand": "brand name or null",
  "material": "one of: PLA, PETG, ABS, TPU, Nylon, ASA, PC, or null",
  "color": "color name or null",
  "weightGrams": number or null,
  "serial": "serial number or null",
  "diameterMm": number or null (typically 1.75 or 2.85),
  "type": "box or spool",
  "confidence": {
    "brand": "HIGH|MED|LOW",
    "material": "HIGH|MED|LOW",
    "color": "HIGH|MED|LOW",
    "weightGrams": "HIGH|MED|LOW",
    "serial": "HIGH|MED|LOW",
    "diameterMm": "HIGH|MED|LOW"
  }
}

Serial number rule: prefer a 13-character serial where the 4th character is 'M' (dot-matrix printed serials). If you see such a pattern, use it with HIGH confidence.

Return ONLY the JSON object, no markdown, no explanation.`;

    const requestBody: AnthropicRequest = {
      model,
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType,
                data: base64Data,
              },
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ],
    };

    try {
      const response = await makeHttpRequest(
        "https://api.anthropic.com/v1/messages",
        "POST",
        {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        JSON.stringify(requestBody)
      );

      if (response.statusCode !== 200) {
        logger.error("Anthropic API error", {
          statusCode: response.statusCode,
          body: response.data,
        });
        res.status(502).json({
          error: "AI service error",
          details: response.data,
        });
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const anthropicResponse = JSON.parse(response.data) as any;
      const textContent = anthropicResponse?.content?.[0]?.text as string;

      if (!textContent) {
        res.status(502).json({error: "Empty response from AI"});
        return;
      }

      // Try to parse as JSON
      try {
        // Strip markdown code blocks if present
        const cleaned = textContent
          .replace(/^```(?:json)?\n?/i, "")
          .replace(/\n?```$/i, "")
          .trim();
        const parsed = JSON.parse(cleaned) as ExtractedFields;
        res.set("Access-Control-Allow-Origin", "*");
        res.status(200).json({success: true, fields: parsed});
      } catch {
        // Return raw text if not parseable
        res.set("Access-Control-Allow-Origin", "*");
        res.status(200).json({success: true, rawText: textContent});
      }
    } catch (err) {
      logger.error("Error calling Anthropic API", err);
      res.status(500).json({error: "Internal server error"});
    }
  }
);
