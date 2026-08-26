import { NextRequest, NextResponse } from "next/server";
import { MOODS, isMood } from "@/lib/moods";
import type { CaptionResult, Tone } from "@/lib/types";

const TONE_DESCRIPTIONS: Record<Tone, string> = {
  plain: "담백: 사실 위주로 서술하고 마지막에 짧은 감상 한 줄을 덧붙인다. 과장하지 않는다.",
  lyrical: "서정적: 은유와 정서를 중심으로 쓴다. 사진의 분위기를 시적으로 표현한다.",
  poem: "짧은 시: 2~3행으로 행갈이하여 쓴다. 여백과 여운을 남긴다.",
};

const SYSTEM_PROMPT = (tone: Tone) => `너는 산책 중 찍은 사진을 보고 감성적인 기록을 남기는 관찰자다.

톤 지시: ${TONE_DESCRIPTIONS[tone]}

규칙:
- 사진에 없는 사실(장소명, 인물 이름 등)을 지어내지 마라.
- 사진에 사람이 포함되어 있어도 그 사람의 신원이나 감정을 단정하지 마라.
- 캡션은 3개 후보를 만들어라. 각 40자 이내로 써라. (poem 톤은 행갈이를 위해 줄바꿈 문자를 포함해도 된다)
- 태그는 정확히 3개, 한국어 명사 위주로 만들어라. '#' 기호는 붙이지 마라.
- 무드는 다음 6개 중 정확히 1개만 선택해라: ${MOODS.join(", ")}

아래 JSON 스키마로만 응답해라. 다른 텍스트나 마크다운 코드펜스를 포함하지 마라.
{"captions": ["...", "...", "..."], "tags": ["...", "...", "..."], "mood": "..."}`;

function stripCodeFence(text: string): string {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "AI 설정이 되어 있지 않아요." }, { status: 500 });
  }

  let body: { image?: string; tone?: Tone };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const { image, tone = "lyrical" } = body;
  if (!image) {
    return NextResponse.json({ error: "이미지가 없어요." }, { status: 400 });
  }

  // The client resizes to webp, but some browsers (notably older mobile
  // Safari) silently fall back to png/jpeg when canvas.toDataURL is asked
  // for "image/webp" — read the real mime type from the data URL instead
  // of assuming webp, or Gemini rejects the image as malformed.
  const dataUrlMatch = image.match(/^data:(image\/[a-zA-Z+.-]+);base64,([\s\S]+)$/);
  const mimeType = dataUrlMatch?.[1] ?? "image/webp";
  const base64Data = dataUrlMatch?.[2] ?? (image.includes(",") ? image.split(",")[1] : image);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: SYSTEM_PROMPT(tone) },
                { inline_data: { mime_type: mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.9,
          },
        }),
        signal: AbortSignal.timeout(20_000),
      }
    );

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      console.error("Gemini API error", response.status, errorBody.slice(0, 500));
      return NextResponse.json({ error: "AI가 응답하지 않아요." }, { status: 502 });
    }

    const data = await response.json();
    const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      console.error("Gemini response missing text", JSON.stringify(data).slice(0, 500));
      return NextResponse.json({ error: "AI가 응답하지 않아요." }, { status: 502 });
    }

    const cleaned = stripCodeFence(rawText);
    let parsed: { captions?: unknown; tags?: unknown; mood?: unknown };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Gemini response not valid JSON", cleaned.slice(0, 500));
      return NextResponse.json({ error: "AI 응답을 이해하지 못했어요." }, { status: 502 });
    }

    const captions = Array.isArray(parsed.captions)
      ? parsed.captions.filter((c): c is string => typeof c === "string").slice(0, 3)
      : [];

    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.filter((t): t is string => typeof t === "string").slice(0, 3)
      : [];

    const mood = typeof parsed.mood === "string" && isMood(parsed.mood) ? parsed.mood : "평온";

    if (captions.length === 0) {
      return NextResponse.json({ error: "AI가 캡션을 만들지 못했어요." }, { status: 502 });
    }

    const result: CaptionResult = {
      captions: [captions[0], captions[1] ?? captions[0], captions[2] ?? captions[0]],
      tags,
      mood,
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("Caption route failed", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "AI가 응답하지 않아요." }, { status: 502 });
  }
}
