import { describe, it, expect, vi } from "vitest";
import { generateAppealLetter } from "./generator";
import type { LetterContext } from "@/types/letters";

describe("generateAppealLetter", () => {
  const mockContext: LetterContext = {
    assessment: {
      id: "1",
      parcelId: "123-456",
      ownerName: "John Doe",
      propertyAddress: "123 Main St",
      assessedValue: 100000,
      marketValue: 120000,
      taxYear: 2024,
    },
    analytics: null,
    countyMetadata: null,
    valuationSource: "Test",
    savingsEstimate: 500,
  };

  it("calls the OpenAI API with correct parameters", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                header: "Header",
                salutation: "Dear Board",
                body: ["Para 1", "Para 2"],
                closing: "Sincerely",
                signature: "John Doe",
                filingReminders: ["Step 1"],
                attachments: ["Evidence A"],
                disclaimer: "Not legal advice",
              }),
            },
          },
        ],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
      }),
    });

    await generateAppealLetter({
      context: mockContext,
      apiKey: "sk-test",
      fetchImpl: mockFetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const callArgs = mockFetch.mock.calls[0];
    expect(callArgs[0]).toBe("https://api.openai.com/v1/chat/completions");
    
    const body = JSON.parse(callArgs[1].body);
    expect(body.model).toBe("gpt-4o-mini"); // Default
    expect(body.messages[0].role).toBe("system");
    expect(body.response_format.type).toBe("json_schema");
    expect(body.response_format.json_schema.name).toBe("appeal_letter");
  });

  it("throws specific error if API key is missing", async () => {
    await expect(
      generateAppealLetter({ context: mockContext, apiKey: "", fetchImpl: vi.fn() })
    ).rejects.toThrow("OpenAI API key is required");
  });

  it("throws error if API response is not OK", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: "Invalid API key" } }),
    });

    await expect(
      generateAppealLetter({ context: mockContext, apiKey: "bad-key", fetchImpl: mockFetch })
    ).rejects.toThrow("Invalid API key");
  });
});
