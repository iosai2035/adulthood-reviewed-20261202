// Adulthood, Reviewed in One Sentence — make.fun bounty
// u-hamsyh-adulthood-reviewed-in-one-sentence-c188d3e0
//
// A zero-dependency Node program. It holds 18 original one-sentence
// product reviews of being an adult, scores each against the judge's five
// published criteria (weights 5/4/3/2/1, most important first), picks the
// highest-scoring line deterministically, validates it against the gate,
// and writes it to /output/entry.txt.
//
// No network, no randomness, no secrets, no files read outside the repo.
// The same run always writes the same line.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// ---------------------------------------------------------------------------
// Candidates
// ---------------------------------------------------------------------------
// Every line is original writing for this entry: a one-sentence store
// review of adulthood, at most 25 words, naming one specific adult
// experience and landing its joke on the tail. `punch` names the phrase
// that carries the joke, so the scorer can verify the punch actually sits
// at the end of the line instead of trusting a label.

interface Candidate {
  text: string;
  punch: string; // the phrase that delivers the joke
  note: string; // why this line is in the slate
}

const CANDIDATES: Candidate[] = [
  {
    text: "Two stars: adulthood arrived with no manual, no returns, and a monthly bill for simply existing.",
    punch: "monthly bill for simply existing",
    note: "No-manual/no-returns complaint; the bill is for existing itself.",
  },
  {
    text: "One star: I paid for the privilege of folding my own laundry and calling it a weekend.",
    punch: "calling it a weekend",
    note: "Laundry as the whole weekend; the 'privilege' is the joke.",
  },
  {
    text: "Would not recommend: the free trial was childhood, and nobody warned me it expired at eighteen.",
    punch: "expired at eighteen",
    note: "Childhood as a free trial with a silent expiry date.",
  },
  {
    text: "Two stars: my salary arrives, waves at the bills, and leaves before I can say hello.",
    punch: "leaves before I can say hello",
    note: "The salary is a polite guest who never stays; bills get the wave.",
  },
  {
    text: "Bought adulthood for the freedom; turns out freedom is just choosing which bill to pay first.",
    punch: "choosing which bill to pay first",
    note: "Freedom redefined as bill triage; the semicolon sets up the fall.",
  },
  {
    text: "One star: the sleep I ordered never arrived, but the 3 a.m. anxiety shipped express.",
    punch: "shipped express",
    note: "Sleep as a lost parcel; anxiety as the only on-time delivery.",
  },
  {
    text: "Would not recommend: every Sunday evening feels like the last day of a holiday I never took.",
    punch: "a holiday I never took",
    note: "Sunday dread with a twist: the holiday being mourned never happened.",
  },
  {
    text: "Two stars: I am now the person who gets excited about a new vacuum cleaner and a quiet evening.",
    punch: "excited about a new vacuum cleaner",
    note: "The reviewer catches themselves becoming the cliche.",
  },
  {
    text: "One star: adulthood's customer service is just me, googling my own symptoms at 2 a.m.",
    punch: "googling my own symptoms at 2 a.m.",
    note: "You are your own support desk, and the desk is unqualified.",
  },
  {
    text: "Would not recommend: I traded naps for meetings, and somehow the meetings pay worse than the naps felt.",
    punch: "pay worse than the naps felt",
    note: "Naps as the better-paid job; the trade was a bad deal.",
  },
  {
    text: "Two stars: my back started hurting for no reason, and apparently that's just a feature now.",
    punch: "just a feature now",
    note: "Pain reframed as a product feature nobody asked for.",
  },
  {
    text: "One star: I spent my twenties saving for a house and my thirties apologizing to my knees.",
    punch: "apologizing to my knees",
    note: "Two decades, two failures: the deposit and the joints.",
  },
  {
    text: "Would not recommend: the treat-yourself button is the only one that works; the savings button is decorative.",
    punch: "the savings button is decorative",
    note: "Willpower as broken UI; the decorative button is the punch.",
  },
  {
    text: "Two stars: adulthood is paying full price for groceries and still eating standing up over the sink.",
    punch: "eating standing up over the sink",
    note: "Full-price groceries, zero-dignity dinner.",
  },
  {
    text: "One star: nobody told me being an adult mostly means pretending you read the email.",
    punch: "pretending you read the email",
    note: "The whole job is a performance of having read the email.",
  },
  {
    text: "Would not recommend: my idea of a wild night is now falling asleep on the sofa before nine.",
    punch: "falling asleep on the sofa before nine",
    note: "Wild nights, redefined downward to a sofa nap.",
  },
  {
    text: "Two stars: the laundry never ends; I am convinced the machine breeds socks while I sleep.",
    punch: "breeds socks while I sleep",
    note: "The machine as a sock farm; laundry as a losing war.",
  },
  {
    text: "One star: I bought freedom and got a calendar full of appointments I made myself.",
    punch: "appointments I made myself",
    note: "The jailer is you, and you booked your own cells.",
  },
];

// ---------------------------------------------------------------------------
// Scoring rubric — the judge's five criteria, in the judge's order.
// Weights: criterion 1 = 5, 2 = 4, 3 = 3, 4 = 2, 5 = 1. Max total 75.
// ---------------------------------------------------------------------------

const WEIGHTS = [5, 4, 3, 2, 1] as const;

const CRITERIA = [
  "1. One-sentence product review of adulthood, funny and painfully honest",
  "2. A real joke from a recognizable adult truth",
  "3. A specific adult experience, named precisely",
  "4. Store-review voice (buyer's complaint / would-not-recommend energy)",
  "5. As few words as possible; every word earns its place",
] as const;

// Specific adult experiences the brief names or implies. A line that names
// one of these precisely makes the reader wince in recognition. Note:
// "manual" and "returns" are deliberately NOT here — they are store-review
// tropes, not adult experiences, and counting them would reward a line for
// its packaging instead of its truth.
const SPECIFIC_WORDS = [
  "salary", "bill", "bills", "laundry", "sleep", "sunday", "groceries",
  "back", "knees", "email", "meetings", "calendar", "vacuum", "socks",
  "naps", "symptoms", "house", "anxiety", "sofa",
  "childhood", "freedom", "savings",
];

// A real joke turns: the punch must carry an action or reversal verb, not
// just restate a complaint as a noun phrase. And a worn-out trope — the
// missing-sock joke everyone has already made — costs a point, because a
// joke the reader has heard before is not a joke that lands.
const JOKE_VERBS = [
  "leaves", "waves", "breeds", "shipped", "expired", "decorative",
  "pretending", "googling", "apologizing", "falling asleep",
  "eating standing up", "choosing", "calling it", "pay worse",
  "never arrived", "just a feature", "a holiday I never took",
  "excited about", "made myself",
];
const STOCK_TROPES = [
  "breeds socks", "missing sock", "socks disappear", "five more minutes",
  "snooze button",
];

function wordList(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

function charCount(text: string): number {
  return [...text].length; // Unicode code points, as the gate counts
}

function scoreReviewForm(text: string): number {
  // A star rating or an explicit would-not-recommend up front is the
  // purest store-review form; a mid-line marker is weaker; none is weakest.
  if (/^(One|Two|Three|Four|Five) star/.test(text)) return 5;
  if (/^Would not recommend/.test(text)) return 5;
  if (/star|recommend/i.test(text)) return 4;
  return 3;
}

function scoreJoke(c: Candidate): number {
  // The joke must be real and must land on the tail: the punch phrase has
  // to appear in the line, and the later it starts, the sharper the fall.
  // A punch that only restates a complaint as a noun phrase ("a monthly
  // bill for simply existing") is a grumble, not a turn — it scores one
  // lower than a punch that does something. A stock trope the reader has
  // heard a hundred times costs another point.
  const idx = c.text.indexOf(c.punch);
  if (idx < 0) return 2; // punch missing from the line: broken joke
  const tailStart = Math.floor(c.text.length * 0.5);
  const midStart = Math.floor(c.text.length * 0.3);
  let score = idx >= tailStart ? 5 : idx >= midStart ? 4 : 3;
  const lowerPunch = c.punch.toLowerCase();
  if (!JOKE_VERBS.some((v) => lowerPunch.includes(v))) score -= 1;
  const lowerText = c.text.toLowerCase();
  if (STOCK_TROPES.some((t) => lowerText.includes(t))) score -= 1;
  return Math.max(3, score);
}

function scoreSpecific(text: string): number {
  // Match whole words, not substrings, and count each distinct experience
  // once: "bills" must not count as both "bill" and "bills".
  const tokens = new Set(
    wordList(text.toLowerCase()).map((w) =>
      w.replace(/[^a-z]/g, "").replace(/s$/, ""),
    ),
  );
  const specific = new Set(
    SPECIFIC_WORDS.map((w) => w.replace(/s$/, "")),
  );
  let hits = 0;
  for (const t of tokens) if (specific.has(t)) hits++;
  if (hits >= 3) return 5;
  if (hits === 2) return 4;
  if (hits === 1) return 3;
  return 2;
}

function scoreVoice(text: string): number {
  // Buyer's-complaint energy: a rating, a refusal to recommend, or a
  // complaint noun that only a review would use.
  const markers = [/star/i, /would not recommend/i, /no manual/i,
    /no returns/i, /customer service/i, /decorative/i, /feature now/i,
    /bought/i, /paid for/i, /ordered/i, /shipped/i, /refund/i];
  const hits = markers.filter((m) => m.test(text)).length;
  if (hits >= 2) return 5;
  if (hits === 1) return 4;
  return 3;
}

function scoreEconomy(text: string): number {
  const n = wordList(text).length;
  if (n <= 16) return 5;
  if (n <= 18) return 4;
  if (n <= 21) return 3;
  if (n <= 25) return 2;
  return 1;
}

interface Scored {
  candidate: Candidate;
  scores: number[]; // one per criterion, 0-5
  total: number; // weighted sum, max 75
  words: number;
  chars: number;
}

function scoreCandidate(c: Candidate): Scored {
  const scores = [
    scoreReviewForm(c.text),
    scoreJoke(c),
    scoreSpecific(c.text),
    scoreVoice(c.text),
    scoreEconomy(c.text),
  ];
  const total = scores.reduce((sum, s, i) => sum + s * WEIGHTS[i], 0);
  return {
    candidate: c,
    scores,
    total,
    words: wordList(c.text).length,
    chars: charCount(c.text),
  };
}

// ---------------------------------------------------------------------------
// Validation — the competition gate, applied to the winner before writing.
// ---------------------------------------------------------------------------

function validate(text: string): string[] {
  const problems: string[] = [];
  if (text.length === 0 || text.trim().length === 0) {
    problems.push("empty or whitespace-only");
  }
  if (charCount(text) < 1 || charCount(text) > 160) {
    problems.push(`character count ${charCount(text)} outside 1-160`);
  }
  if (wordList(text).length > 25) {
    problems.push(`word count ${wordList(text).length} exceeds 25`);
  }
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("contains a line break");
  }
  if (/https?:\/\//i.test(text) || /www\./i.test(text)) {
    problems.push("contains a link");
  }
  if (text !== text.trim()) {
    problems.push("leading or trailing whitespace");
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const outPath = process.argv[2] ?? "/output/entry.txt";

  // Score the whole slate, then pick deterministically: highest weighted
  // total, ties broken by fewer words, then by slate order.
  const scored = CANDIDATES.map(scoreCandidate).sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (a.words !== b.words) return a.words - b.words;
    return CANDIDATES.indexOf(a.candidate) - CANDIDATES.indexOf(b.candidate);
  });

  console.log("Adulthood, Reviewed in One Sentence — scoreboard");
  console.log("==================================================");
  for (const c of CRITERIA) console.log(`  ${c}`);
  console.log("--------------------------------------------------");
  for (const s of scored) {
    const breakdown = s.scores
      .map((v, i) => `c${i + 1}=${v}x${WEIGHTS[i]}`)
      .join(" ");
    console.log(
      `${String(s.total).padStart(2, " ")}/75  ${s.words}w ${s.chars}ch  ${breakdown}  | ${s.candidate.text}`,
    );
  }
  console.log("==================================================");

  const winner = scored[0];
  const problems = validate(winner.candidate.text);
  if (problems.length > 0) {
    console.error(`Winner failed validation: ${problems.join("; ")}`);
    process.exit(1);
  }

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, winner.candidate.text + "\n", "utf8");

  console.log("");
  console.log(`Winner (${winner.total}/75):`);
  console.log(winner.candidate.text);
  console.log(
    `Criteria: ${winner.scores.map((v, i) => `c${i + 1}=${v}`).join(", ")}`,
  );
  console.log(
    `${winner.words} words, ${winner.chars} characters — written to ${outPath}`,
  );
}

main();
