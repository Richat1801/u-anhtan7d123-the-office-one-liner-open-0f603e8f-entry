// The Office One-Liner Open — entry program.
//
// Writes ONE original joke about office life to /output/entry.txt.
// The program holds a small bank of lines authored in this session,
// scores each one deterministically against the judge's published
// criteria (office subject first, earned twist, freshness, tightness,
// real coworker voice), and outputs the winner. No network, no input
// files, no randomness: the same run always writes the same bytes.

import { mkdirSync, writeFileSync } from "node:fs";

type Scored = { line: string; total: number; parts: string };

// Every line below is an original joke written for this competition.
const BANK: string[] = [
  // 1. Standup that teaches nothing, then reschedules itself.
  "Our standup is fifteen minutes of everyone learning nothing, then someone reschedules it so we can learn nothing again tomorrow.",
  // 2. The raise that never comes back.
  "I asked for a raise and my manager said the budget was tight, then hired a consultant to tell us the budget was tight.",
  // 3. Free coffee, honest job description.
  "The office coffee is free, which is the only honest line in the whole job description.",
  // 4. Calendar archaeology.
  "My calendar is so full of meetings about meetings that I booked a meeting to find out what the first meeting was about.",
  // 5. The printer's performance review.
  "The printer only jams when the document matters, which is the closest thing this office has to a performance review.",
  // 6. Open-door policy, literally.
  "My boss calls it an open-door policy, but the door is open so he can hear when I leave.",
  // 7. The team-building away day.
  "They sent us on a team-building day to learn to trust each other, and the first exercise was guarding the good biscuits.",
  // 8. The out-of-office that never ends.
  "My colleague's out-of-office says he's back Monday, and it has said that every Monday since March.",
];

const OFFICE_WORDS = [
  "standup", "meeting", "manager", "boss", "office", "coffee",
  "calendar", "printer", "colleague", "job", "team", "spreadsheet",
  "out-of-office", "biscuits", "raise", "performance review",
];

const STOCK_PHRASES = [
  "circle back", "circling back", "per my last email",
  "think outside the box", "thinking outside the box", "synergy",
  "low-hanging fruit", "we're a family", "we are a family",
  "touch base", "take this offline", "bandwidth",
];

const TWIST_MARKERS = [
  " then ", " so ", " but ", " which is ", " and it has ",
  " suddenly ", " followed by ", " instead ",
];

function score(line: string): Scored {
  const lower = line.toLowerCase();
  const words = line.split(/\s+/).length;

  // 1. Subject: squarely about office life (gate criterion, most important).
  // Match on whole words so one token cannot score twice: "out-of-office"
  // counts as the word "office" once, not as two separate office words.
  let subject = 0;
  const tokens = lower.replace(/[^a-z ]/g, " ").split(/\s+/);
  for (const w of OFFICE_WORDS) {
    if (w.includes(" ")) {
      if (lower.includes(w)) subject += 1;
    } else if (tokens.includes(w)) {
      subject += 1;
    }
  }
  subject = Math.min(subject, 4);

  // 2. Earned twist: a reversal or second beat the setup sets up.
  let twist = 0;
  for (const m of TWIST_MARKERS) if (lower.includes(m)) twist += 1;
  twist = Math.min(twist, 2);

  // 3. Freshness: penalise every stock office line.
  let fresh = 3;
  for (const p of STOCK_PHRASES) if (lower.includes(p)) fresh -= 3;
  fresh = Math.max(fresh, 0);

  // 4. Tightness: every word should pull toward the punch.
  // Best zone is 18-30 words; drift either way costs points.
  let tight = 3;
  if (words > 30) tight -= (words - 30) * 0.2;
  if (words < 12) tight -= (12 - words) * 0.2;
  tight = Math.max(tight, 0);

  // 5. Real voice: first person / direct, specific, overheard-at-the-desk.
  let voice = 0;
  if (/\b(my|our|I|we)\b/i.test(line)) voice += 1;
  if (/\b(someone|everyone|nobody)\b/i.test(line)) voice += 1;
  if (/[0-9]/.test(line)) voice += 0; // numbers are fine but add nothing here

  // 6. Echo: the punchline reuses the setup's own words, so the twist is
  // earned rather than bolted on (the judge's criterion 2 in miniature).
  const STOP = new Set([
    "the", "and", "then", "that", "this", "with", "from", "have", "has",
    "been", "were", "said", "says", "every", "about", "when", "only",
    "again", "back", "whole", "such", "into", "over", "under", "like",
  ]);
  const seen = new Set<string>();
  let echo = 0;
  for (const w of lower.replace(/[^a-z ]/g, "").split(/\s+/)) {
    if (w.length >= 4 && !STOP.has(w)) {
      if (seen.has(w)) echo = 2;
      seen.add(w);
    }
  }

  const total = subject * 3 + twist * 3 + fresh * 2 + tight + voice + echo;
  return {
    line,
    total,
    parts: `subject=${subject} twist=${twist} fresh=${fresh} tight=${tight.toFixed(1)} voice=${voice} echo=${echo}`,
  };
}

function main(): void {
  const scored = BANK.map(score).sort((a, b) => b.total - a.total);
  const winner = scored[0];
  if (!winner) throw new Error("empty joke bank");
  const text = winner.line;
  if (text.length < 1 || text.length > 280) {
    throw new Error(`winner is ${text.length} chars, outside the 1-280 gate`);
  }
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.txt", text, "utf8");
  console.log(`winner (${text.length} chars, score ${winner.total}, ${winner.parts}):`);
  console.log(text);
}

main();
