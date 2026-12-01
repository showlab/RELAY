/* ==========================================================================
   RELAY Project Page — Audit-Verified Data Store
   Every metric, token count, latency, routing share, and qualitative trace
   is verified directly against frozen experimental logs and CSV tables.
   ========================================================================== */

window.RELAY_DATA = {
  // ------------------------------------------------------------------------
  // 1. Live Paradigm & Trajectory Simulator Scenarios (3 real frozen Test runs)
  // ------------------------------------------------------------------------
  simulatorScenarios: [
    {
      id: "easy",
      tag: "Stage 1 Early Stop",
      tagTone: "teal",
      title: "MathVista #34 — Step Graph",
      subtitle: "Obvious discontinuity; Solver settles early at 256 tokens",
      dataset: "MathVista (Qwen3-VL-8B, Seed 2)",
      image: "assets/cases/mathvista_34.png",
      cropImage: null,
      question: "Is this function continuous at each point? (A) Yes  (B) No",
      gt: "B",
      maxScale: 960,
      lanes: {
        latentmas: {
          name: "Fixed 4-Agent LatentMAS",
          meta: "Planner → Critic → Refiner → Judger (unconditional)",
          totalTokens: 827,
          correct: true,
          answer: "B",
          segments: [
            { label: "Planner (20 latent)", tokens: 20, type: "latent" },
            { label: "Critic (20 latent)", tokens: 20, type: "latent" },
            { label: "Refiner (20 latent)", tokens: 20, type: "latent" },
            { label: "Judger text decoding", tokens: 767, type: "gen-bad" }
          ],
          note: "Runs all 4 agents unconditionally, spending 827 tokens on a clear jump-discontinuity graph."
        },
        afterfinish: {
          name: "Unstopped CoT / After-Finish",
          meta: "Waits for full Solver completion before checking",
          totalTokens: 658,
          correct: true,
          answer: "B",
          segments: [
            { label: "Full Solver CoT generation", tokens: 658, type: "gen-warn" }
          ],
          note: "Continues elaborating after already identifying the jump discontinuity (up to 2,058 tok on Seed 1)."
        },
        relay: {
          name: "RELAY (Ours)",
          meta: "Stage 1 Readout-Driven Early Stop",
          totalTokens: 276,
          correct: true,
          answer: "B",
          savingsPct: "-66.6% vs LatentMAS",
          segments: [
            { label: "Solver tokens 1–128", tokens: 128, type: "gen-good" },
            { label: "Probe @128", tokens: 10, type: "probe" },
            { label: "Solver tokens 129–256", tokens: 128, type: "gen-good" },
            { label: "Probe @256 → STOP", tokens: 10, type: "probe" }
          ],
          probes: [
            { at: 128, ans: "B", conf: 1.000, status: "pass", text: "128 tok: Option B (p = 1.000)" },
            { at: 256, ans: "B", conf: 1.000, status: "stop", text: "256 tok: Option B (p = 1.000 ≥ 0.9982) → Halt!" }
          ],
          resetAt: null,
          note: "Consecutive readouts agree on Option B with p = 1.000 ≥ 0.9982. Stage 1 halts immediately at 256 tokens (276 total), cutting 66.6% of LatentMAS tokens."
        }
      }
    },
    {
      id: "medium",
      tag: "Stage 2 Quick Check",
      tagTone: "gold",
      title: "WeMath #490 — Symmetric Triangle",
      subtitle: "Label ambiguity; 1.74× Perceiver crop confirms in 1 forward pass",
      dataset: "WeMath (Qwen3-VL-8B, Seed 0)",
      image: "assets/cases/wemath_490.png",
      cropImage: "assets/cases/wemath_490_crop.png",
      cropLabel: "1.74× Zoom on △CDD'",
      question: "D and D' are symmetric across CP, CD = CD', perimeter(CDD') = 26 cm. Find CD. (A) 8  (B) 10  (C) 5  (D) 12  (E) None",
      gt: "A",
      maxScale: 2150,
      lanes: {
        latentmas: {
          name: "Fixed 4-Agent LatentMAS",
          meta: "4 sequential agents without zoomed crop",
          totalTokens: 703,
          correct: false,
          answer: "Wrong",
          segments: [
            { label: "3×20 Latent Steps", tokens: 60, type: "latent" },
            { label: "Judger text decoding", tokens: 643, type: "gen-bad" }
          ],
          note: "Propagates early diagram misreading across agents without localized inspection → Wrong."
        },
        afterfinish: {
          name: "Continued Solver (No Early Relay)",
          meta: "Keeps generating until 2,048-tok cap",
          totalTokens: 2078,
          correct: false,
          answer: "E (Wrong)",
          segments: [
            { label: "Solver reasoning loop to cap", tokens: 2048, type: "gen-bad" },
            { label: "Readouts + Guard", tokens: 30, type: "probe" }
          ],
          note: "Misreads '5 cm' segments as DD' = 5 → gets CD = 10.5 and loops all the way to the 2,048-token cap → Wrong (E)."
        },
        relay: {
          name: "RELAY (Ours)",
          meta: "Stage 2 Context-Reset + One-Step Quick Check",
          totalTokens: 583,
          correct: true,
          answer: "A",
          savingsPct: "-72.0% vs Continued Solver",
          segments: [
            { label: "Solver 1–512", tokens: 512, type: "gen-good" },
            { label: "3× Stage 1 Probes", tokens: 30, type: "probe" },
            { label: "Perceiver Box", tokens: 34, type: "perceiver" },
            { label: "Quick Check (1 pass)", tokens: 7, type: "quickcheck" }
          ],
          probes: [
            { at: 128, ans: "Uncertain", conf: 0.41, status: "wait", text: "128 tok: unsettled" },
            { at: 256, ans: "Uncertain", conf: 0.48, status: "wait", text: "256 tok: p < 0.9982 (continue)" },
            { at: 512, ans: "A", conf: 0.354, status: "reset", text: "512 tok: tentative A (p = 0.354) → Reset & Crop!" },
            { at: 576, ans: "A", conf: 0.992, status: "stop", text: "Quick Check on 1.74× crop: A (p = 0.992 ≥ 0.9) → Confirm!" }
          ],
          resetAt: 542,
          note: "Discards unfinished text at 512 tok, zooms 1.74× onto △CDD', and confirms tentative answer A (p = 0.992 ≥ 0.9) in a single 7-token forward pass — saving 72.0% tokens and preventing an overthinking error."
        }
      }
    },
    {
      id: "hard",
      tag: "Stage 2 Clean Re-Solve",
      tagTone: "blue",
      title: "MMStar #265 — Counting Gloves",
      subtitle: "Solver hallucinates 4th glove; clean Verifier resets & rescues",
      dataset: "MMStar (Qwen3-VL-8B, Seed 1)",
      image: "assets/cases/mmstar_265.png",
      cropImage: "assets/cases/mmstar_265_crop.png",
      cropLabel: "Perceiver Crop (Players)",
      question: "How many gloves can be seen in this image? (A) One  (B) Two  (C) Three  (D) Four",
      gt: "C",
      maxScale: 2150,
      lanes: {
        latentmas: {
          name: "Fixed 4-Agent LatentMAS",
          meta: "Global image chain — no context reset",
          totalTokens: 382,
          correct: false,
          answer: "Wrong",
          segments: [
            { label: "3×20 Latent Steps", tokens: 60, type: "latent" },
            { label: "Judger decoding", tokens: 322, type: "gen-bad" }
          ],
          note: "Global-view sequential chain miscounts the players' gloves → Wrong (TextMAS also fails at 706–8,554 tok)."
        },
        afterfinish: {
          name: "Continued Solver (No Reset)",
          meta: "Stuck in hallucinated reasoning trace",
          totalTokens: 2078,
          correct: false,
          answer: "D (Wrong)",
          segments: [
            { label: "Hallucinated 4-glove trace to cap", tokens: 2048, type: "gen-bad" },
            { label: "Readouts + Guard", tokens: 30, type: "probe" }
          ],
          note: "Claims 'Player #9 has gloves on both hands...' and loops in self-justification up to 2,078 tok → Wrong (D)."
        },
        relay: {
          name: "RELAY (Ours)",
          meta: "Stage 2 Reset + Perceiver Crop + Clean Verifier Re-Solve",
          totalTokens: 937,
          correct: true,
          answer: "C",
          savingsPct: "Rescues Solver & LatentMAS",
          segments: [
            { label: "Solver 1–512", tokens: 512, type: "gen-warn" },
            { label: "Probes", tokens: 30, type: "probe" },
            { label: "Perceiver", tokens: 112, type: "perceiver" },
            { label: "Quick Check (C ≠ D)", tokens: 7, type: "quickcheck" },
            { label: "Clean Verifier (stops @256)", tokens: 276, type: "verifier" }
          ],
          probes: [
            { at: 256, ans: "D", conf: 0.72, status: "wait", text: "256 tok: p < 0.9982 (unsettled)" },
            { at: 512, ans: "D", conf: 0.854, status: "reset", text: "512 tok: tentative D (p = 0.854) → Reset Context!" },
            { at: 654, ans: "C", conf: 0.78, status: "mismatch", text: "Quick Check = C ≠ D → Launch Clean Verifier" },
            { at: 937, ans: "C", conf: 1.000, status: "stop", text: "Clean Verifier counts 3 gloves → Stage 1 stop @256!" }
          ],
          resetAt: 542,
          note: "Quick Check flags mismatch (C ≠ D) on the Perceiver crop. Because prior flawed text is wiped (τ_S ∩ H_V = ∅), the clean Verifier counts 3 gloves and stops cleanly at 256 tokens (937 total)."
        }
      }
    }
  ],

  // ------------------------------------------------------------------------
  // 2. Six 100% Trace-Verified Frozen Test Cases (4 Success + 2 Honest Failure)
  // ------------------------------------------------------------------------
  cases: [
    {
      id: "mathvista-34",
      category: "stage1",
      badge: "Stage 1 Early Stop",
      badgeTone: "teal",
      outcome: "success",
      title: "MathVista #34 — Step Function Continuity",
      backbone: "Qwen3-VL-8B-Instruct (Frozen Test, Seed 2; all 3 seeds stop @276)",
      image: "assets/cases/mathvista_34.png",
      cropImage: null,
      imgSize: [479, 479],
      box: null,
      zoomFactor: null,
      question: "Is this function continuous at each point?",
      options: ["(A) Yes", "(B) No"],
      gt: "B",
      readouts: [
        { step: "128 tok", pred: "B", conf: "1.000", note: "Matches jump discontinuity" },
        { step: "256 tok", pred: "B", conf: "1.000", note: "Agree + p ≥ 0.9982 → Stop" }
      ],
      baselineCard: {
        title: "4-Agent Baselines",
        verdict: "Correct (B), >3× Token Waste",
        tone: "warn",
        tokens: "LatentMAS: 827 tok · TextMAS: 947 tok · CoT+Guard: 658 tok",
        body: "Executing a fixed 4-agent chain unconditionally spends over 3× tokens on a visually obvious step graph (and TextMAS even drops Seed 0 to Wrong at 1,161 tok)."
      },
      relayCard: {
        title: "RELAY Stage 1 (Ours)",
        verdict: "Correct (B) · 276 tok (−66.6% vs LatentMAS)",
        tone: "good",
        tokens: "256 Solver tok + 20 readout tok (2 probes)",
        body: "\"At each integer x-value, there is a visible jump discontinuity...\" Both 128- and 256-token readouts predict Option B with confidence 1.000, halting cleanly before redundant elaboration."
      }
    },
    {
      id: "wemath-490",
      category: "quickcheck",
      badge: "Stage 2 Quick Check",
      badgeTone: "gold",
      outcome: "success",
      title: "WeMath #490 — Symmetric Triangle Perimeter",
      backbone: "Qwen3-VL-8B-Instruct (Frozen Test, Seed 0; all 3 seeds Quick Check @583)",
      image: "assets/cases/wemath_490.png",
      cropImage: "assets/cases/wemath_490_crop.png",
      imgSize: [374, 245],
      box: [88, 0, 345, 245],
      zoomFactor: "1.74×",
      question: "D and D' are symmetric across CP, CD = CD', perimeter(CDD') = 26 cm. Find CD.",
      options: ["(A) 8", "(B) 10", "(C) 5", "(D) 12", "(E) No correct answer"],
      gt: "A",
      readouts: [
        { step: "512 tok", pred: "A", conf: "0.354", note: "Uncertain → Reset & Crop" },
        { step: "Quick Check", pred: "A", conf: "0.992", note: "1.74× crop confirms (≥ 0.9)" }
      ],
      baselineCard: {
        title: "Continued Solver & LatentMAS",
        verdict: "Wrong · Severe Long-Tail Loop",
        tone: "bad",
        tokens: "Continued Solver: 2,078 tok (E) · LatentMAS: 703 tok (Wrong)",
        body: "Without early cutoff, the Solver misreads the two '5 cm' segments as DD' = 5, computes invalid CD = 10.5, and loops all the way to the 2,048-token cap before picking (E)."
      },
      relayCard: {
        title: "RELAY Stage 2 Quick Check (Ours)",
        verdict: "Correct (A) · 583 tok (−72.0% vs Continued Solver)",
        tone: "good",
        tokens: "512 Solver + 30 Probes + 34 Perceiver + 7 Quick Check",
        body: "Stopping at 512 tokens captures tentative answer A (conf. 0.354). Zooming 1.74× onto △CDD' resolves the two 5 cm half-segments (DD' = 10 → CD = 8) so Quick Check confirms A at p = 0.992 in one forward pass."
      }
    },
    {
      id: "mmstar-265",
      category: "resolve",
      badge: "Stage 2 Clean Re-Solve",
      badgeTone: "blue",
      outcome: "success",
      title: "MMStar #265 — Counting Visible Gloves",
      backbone: "Qwen3-VL-8B-Instruct (Frozen Test, Seed 1)",
      image: "assets/cases/mmstar_265.png",
      cropImage: "assets/cases/mmstar_265_crop.png",
      imgSize: [512, 342],
      box: [0, 33, 397, 342],
      zoomFactor: "1.29×",
      question: "How many gloves can be seen in this image?",
      options: ["(A) One", "(B) Two", "(C) Three", "(D) Four"],
      gt: "C",
      readouts: [
        { step: "512 tok", pred: "D", conf: "0.854", note: "Hallucinated 4th glove" },
        { step: "Quick Check", pred: "C", conf: "Mismatch", note: "C ≠ D → Clean Re-Solve" },
        { step: "Verifier @256", pred: "C", conf: "1.000", note: "Stage 1 stop in clean context" }
      ],
      baselineCard: {
        title: "Continued Solver & Sequential MAS",
        verdict: "Wrong · Visual Hallucination Anchoring",
        tone: "bad",
        tokens: "Continued Solver: 2,078 tok (D) · LatentMAS: 382 tok (Wrong) · TextMAS: 706 tok (Wrong)",
        body: "Initial Solver asserts 'Player #9 has gloves on both hands...' and stays anchored to the hallucinated fourth glove until the 2,048-token cap."
      },
      relayCard: {
        title: "RELAY Stage 2 Clean Re-Solve (Ours)",
        verdict: "Correct (C) · 937 tok (Rescues Solver & LatentMAS)",
        tone: "good",
        tokens: "512 Solver + 30 Probes + 112 Perceiver + 7 QC + 276 Clean Verifier",
        body: "Resetting the context discards the flawed 4-glove claim (τ_S ∩ H_V = ∅). On the Perceiver player crop, Quick Check spots the mismatch (C ≠ D), and the trace-free Verifier counts 3 gloves and halts cleanly at 256 tokens."
      }
    },
    {
      id: "internvl-mmstar-123",
      category: "crossfamily",
      badge: "Cross-Family Relay",
      badgeTone: "teal",
      outcome: "success",
      title: "MMStar #123 — Exit Sign Direction",
      backbone: "InternVL3.5-8B-HF (Frozen Test, Paired Seed 0)",
      image: "assets/cases/mmstar_123.png",
      cropImage: "assets/cases/mmstar_123_crop.png",
      imgSize: [512, 377],
      box: [0, 106, 292, 363],
      zoomFactor: "1.53×",
      question: "Where is the exit in the image?",
      options: ["(A) Left of sign", "(B) Right of sign", "(C) Behind sign", "(D) Above sign"],
      gt: "A",
      readouts: [
        { step: "Solver @512", pred: "Hesitant", conf: "< 0.99", note: "Confuses mount vs arrow" },
        { step: "Verifier @256", pred: "A", conf: "≥ 0.99", note: "1.53× sign crop → Left arrow" }
      ],
      baselineCard: {
        title: "Single VLM & 4-Agent TextMAS",
        verdict: "Both Wrong (C / D)",
        tone: "bad",
        tokens: "Single VLM: 15 tok (C) · TextMAS: 1,730 tok (D)",
        body: "Single VLM guesses (C) immediately without inspecting the arrow; 4-agent TextMAS burns 1,730 tokens debating sign mounting and lands on (D)."
      },
      relayCard: {
        title: "RELAY on InternVL3.5-8B-HF (Ours)",
        verdict: "Correct (A) · 959 tok (−44.6% vs TextMAS)",
        tone: "good",
        tokens: "512 Solver + Perceiver Crop (1.53×) + Clean Verifier @256",
        body: "When Perceiver succeeds on the exit sign, resetting context + 1.53× sign zoom makes the left-pointing arrow unmistakable: 'Arrow points left, so exit is to the left → \\boxed{A}.'"
      }
    },
    {
      id: "mathvista-455",
      category: "boundary",
      badge: "Honest Boundary · Stage 1",
      badgeTone: "verm",
      outcome: "failure",
      title: "MathVista #455 — Overconfident Arithmetic Shortcut",
      backbone: "Qwen3-VL-8B-Instruct (Frozen Test, Seed 1 · 11/2,763 = 0.4% of runs)",
      image: "assets/cases/mathvista_455.png",
      cropImage: null,
      imgSize: [575, 353],
      box: null,
      zoomFactor: null,
      question: "If x = 32 and r = 18, what is the length of the arc shown above?",
      options: ["(A) 16π/5", "(B) 32π/5", "(C) 36π", "(D) 288π/5", "(E) 576π"],
      gt: "A",
      readouts: [
        { step: "128 tok", pred: "B", conf: "0.99995", note: "Raw softmax spike on slip" },
        { step: "256 tok", pred: "B", conf: "0.99928", note: "Premature stop before reduction" }
      ],
      baselineCard: {
        title: "Unstopped Solver Trajectory (CoT+Guard)",
        verdict: "Correct (A) at 416 tokens",
        tone: "good",
        tokens: "Unstopped Solver: 416 tok (A) · LatentMAS: 385 tok (A)",
        body: "When allowed to finish step-by-step algebra, the Solver explicitly writes out (32/360) × 36π = (4/45) × 36π = 144π/45 = 16π/5 and corrects itself to Option A."
      },
      relayCard: {
        title: "RELAY Failure & Future Remedy",
        verdict: "Premature Stage 1 Exit (B, Wrong · 276 tok)",
        tone: "bad",
        tokens: "Occurs on only 11 / 2,763 test runs (0.4%)",
        body: "Before finishing fraction simplification, an early mental slip (18/180 → 1/5 → 32π/5) receives >0.999 raw softmax probability at both 128 and 256 tok. Lightweight temperature scaling or entropy smoothing can filter raw logit spikes."
      }
    },
    {
      id: "mathvista-287",
      category: "boundary",
      badge: "Honest Boundary · Stage 2",
      badgeTone: "verm",
      outcome: "failure",
      title: "MathVista #287 — Tight Crop Clipping Plot Axes",
      backbone: "Qwen3-VL-8B-Instruct (Frozen Test, Seed 0)",
      image: "assets/cases/mathvista_287.png",
      cropImage: "assets/cases/mathvista_287_crop.png",
      imgSize: [370, 325],
      box: [46, 0, 324, 325],
      zoomFactor: "1.38×",
      question: "Which shaded region is larger, R1 or R2?",
      options: ["(A) R1", "(B) R2", "(C) R5", "(D) R3", "(E) R4"],
      gt: "B",
      readouts: [
        { step: "512 tok", pred: "B", conf: "0.749", note: "Unresolved → Triggers Stage 2" },
        { step: "1.38× Crop", pred: "A", conf: "Clipped axes", note: "Clips outer [−2π, 2π] ticks" }
      ],
      baselineCard: {
        title: "Global-Image Verifier / Continued Solver",
        verdict: "Global View Preserves Coordinate Frame",
        tone: "good",
        tokens: "Continued Solver (Seed 0): 2,078 tok (B, Correct) · Global Verifier MathVista: 83.6%",
        body: "Preserving the full coordinate frame keeps the outer [−2π, 2π] x-axis tick labels visible, explaining why global-image relay achieves 83.6% on chart-heavy MathVista vs 81.8% with tight crops."
      },
      relayCard: {
        title: "RELAY Failure & Future Remedy",
        verdict: "Wrong (A) · 2,661 tok (Crop-Axis Mismatch)",
        tone: "bad",
        tokens: "Contrast: Perceiver crops reach 89.2% (+10.9%) on V*Bench natural photos",
        body: "The 1.38× object-style crop centers tightly on shaded R1/R2 and clips the outer [−2π, 2π] axis ticks, causing the Verifier to misassign curve integration intervals. Motivates diagram-aware crop margins that retain full plot axes."
      }
    }
  ],

  // ------------------------------------------------------------------------
  // 3. Stage-1 Dev 8B Sensitivity Curves (Exact computation on raw Dev JSONL, N=367, 1,101 runs)
  // ------------------------------------------------------------------------
  sensitivityDev8B: {
    noStopAcc: 74.39,
    noStopTok: 690.8,
    taus: [0.0, 0.50, 0.70, 0.80, 0.90, 0.95, 0.98, 0.99, 0.995, 0.9982, 0.999, 0.9995],
    pairs: {
      "128_256": {
        label: "(128, 256) — Locked",
        color: "#388f80",
        points: [
          { tau: 0.0,    acc: 73.02, tok: 346.3, stopPct: 57.8 },
          { tau: 0.50,   acc: 73.21, tok: 367.4, stopPct: 55.6 },
          { tau: 0.70,   acc: 73.30, tok: 421.4, stopPct: 51.0 },
          { tau: 0.80,   acc: 73.75, tok: 466.4, stopPct: 47.1 },
          { tau: 0.90,   acc: 73.66, tok: 522.2, stopPct: 42.1 },
          { tau: 0.95,   acc: 73.93, tok: 555.3, stopPct: 38.7 },
          { tau: 0.98,   acc: 74.39, tok: 590.0, stopPct: 34.4 },
          { tau: 0.99,   acc: 74.75, tok: 611.8, stopPct: 31.4 },
          { tau: 0.995,  acc: 74.66, tok: 636.5, stopPct: 27.8 },
          { tau: 0.9982, acc: 74.66, tok: 660.2, stopPct: 24.0 },
          { tau: 0.999,  acc: 74.66, tok: 671.1, stopPct: 22.0 },
          { tau: 0.9995, acc: 74.57, tok: 677.9, stopPct: 19.4 }
        ]
      },
      "128_512": {
        label: "(128, 512)",
        color: "#d9a548",
        points: [
          { tau: 0.0,    acc: 74.57, tok: 465.6, stopPct: 23.8 },
          { tau: 0.50,   acc: 74.30, tok: 490.5, stopPct: 21.7 },
          { tau: 0.70,   acc: 74.48, tok: 534.0, stopPct: 18.1 },
          { tau: 0.80,   acc: 74.57, tok: 566.3, stopPct: 15.4 },
          { tau: 0.90,   acc: 74.75, tok: 592.3, stopPct: 13.2 },
          { tau: 0.95,   acc: 74.84, tok: 613.2, stopPct: 11.0 },
          { tau: 0.98,   acc: 74.75, tok: 634.8, stopPct: 9.0  },
          { tau: 0.99,   acc: 74.66, tok: 648.7, stopPct: 7.8  },
          { tau: 0.995,  acc: 74.66, tok: 663.0, stopPct: 5.9  },
          { tau: 0.9982, acc: 74.66, tok: 678.9, stopPct: 4.3  },
          { tau: 0.999,  acc: 74.39, tok: 688.3, stopPct: 3.3  },
          { tau: 0.9995, acc: 74.30, tok: 693.3, stopPct: 2.8  }
        ]
      },
      "256_512": {
        label: "(256, 512)",
        color: "#2866a8",
        points: [
          { tau: 0.0,    acc: 74.02, tok: 442.2, stopPct: 25.8 },
          { tau: 0.50,   acc: 73.93, tok: 468.3, stopPct: 23.7 },
          { tau: 0.70,   acc: 74.11, tok: 515.3, stopPct: 20.1 },
          { tau: 0.80,   acc: 74.39, tok: 547.6, stopPct: 17.4 },
          { tau: 0.90,   acc: 74.57, tok: 576.8, stopPct: 14.8 },
          { tau: 0.95,   acc: 74.66, tok: 597.8, stopPct: 12.5 },
          { tau: 0.98,   acc: 74.75, tok: 623.0, stopPct: 10.2 },
          { tau: 0.99,   acc: 74.84, tok: 638.8, stopPct: 8.8  },
          { tau: 0.995,  acc: 74.84, tok: 653.2, stopPct: 6.9  },
          { tau: 0.9982, acc: 74.75, tok: 670.2, stopPct: 5.2  },
          { tau: 0.999,  acc: 74.48, tok: 679.8, stopPct: 4.0  },
          { tau: 0.9995, acc: 74.39, tok: 686.3, stopPct: 3.3  }
        ]
      }
    }
  },

  // ------------------------------------------------------------------------
  // 4. Interactive Method Components Inspector
  // ------------------------------------------------------------------------
  methodNodes: [
    {
      id: "cache",
      stage: "Shared Foundation",
      title: "Shared Visual Cache (R)",
      formula: "H_S = R ⊕ q,   H_V = R ⊕ C_crop ⊕ q   (τ_S ∩ H_V = ∅)",
      cost: "Encoded once per image",
      summary: "Separates visual feature reuse from text trace propagation. Encoding the system prompt and global image once into KV cache R avoids re-encoding while allowing clean context reset.",
      why: "Standard MAS either re-encodes the image for every role or drags the initial agent's flawed reasoning text into downstream agents."
    },
    {
      id: "readout",
      stage: "Stage 1 · Non-Invasive Probe",
      title: "Latent Answer Readout Probe",
      formula: "(â_t, c_t) = Readout(C_t)   via temporary KV branch",
      cost: "10 tok/probe (~4.3–4.5% total overhead)",
      summary: "At checkpoints t ∈ {128, 256}, branches a temporary copy of the Solver's KV cache, appends 'Therefore, the final answer is \\boxed{', reads out tentative answer â_t and probability c_t in one forward pass, then discards the branch.",
      why: "Ongoing Solver generation is 100% unaltered by probing — zero trajectory distortion and trivial compute cost (18.8–23.7 tok/question)."
    },
    {
      id: "stage1",
      stage: "Stage 1 · Early Exit",
      title: "Readout-Driven Early Stopping",
      formula: "Stop if  â_128 = â_256  AND  c_256 ≥ τ_s (0.9982)",
      cost: "276 tok on settled runs (28.0% of 8B test)",
      summary: "Halts easy visual queries once consecutive latent readouts agree with high confidence. Together with natural completions (<512 tok), 75.8% of 8B test queries exit via the Solver alone at ~78% accuracy.",
      why: "Removing the confidence filter drops accuracy by −3.9 pp (73.5% → 69.6%); pairing agreement with high confidence cuts long-tail waste safely."
    },
    {
      id: "reset",
      stage: "Stage 2 · Anti-Anchoring",
      title: "Context-Reset Visual Relay",
      formula: "Stop Solver at h = 512, discard τ_S (τ_S ∩ H_V = ∅)",
      cost: "Triggered on 24.2% hard unresolved runs (8B)",
      summary: "Unconverged trajectories past 512 tokens suffer a ~20 pp accuracy drop. RELAY halts the Solver at h = 512, records tentative answer â_512, and wipes its unfinished reasoning trace before verification.",
      why: "On perception-error diagnostic cases (12 dev items, 25 states), keeping the flawed trace with the same verified visual clue reaches only 41.3%, whereas resetting the context jumps to 90.7% (+49.3 pp)."
    },
    {
      id: "perceiver",
      stage: "Stage 2 · Fine-Grained Evidence",
      title: "Perceiver Localized Crops",
      formula: "≤ 2 JSON boxes (≤ 128 tok), 3× expand if union ≤ 50% → [448, 1280] px",
      cost: "Shared root cuts high-res processed tokens by 61%",
      summary: "The same frozen VLM acts as a zero-shot box locator predicting up to two task-relevant regions, zoomed and appended to shared root R for the Verifier.",
      why: "On high-resolution V*Bench, Reset + Perceiver crops reaches 89.2% (+10.9 pp over 2-agent LatentMAS and +12.5 pp over random crops)."
    },
    {
      id: "quickcheck",
      stage: "Stage 2 · Fast Confirm vs Re-Solve",
      title: "One-Step Quick Check & Clean Re-Solve",
      formula: "Accept â_512 if  â_V = â_512  AND  c_V ≥ τ_g (0.9); else fresh Verifier",
      cost: "Quick Check: 589 tok (−59.8% vs continued 1,466)",
      summary: "On clean context H_V, the Verifier first runs a single 7-token readout probe. If it confirms â_512 with p ≥ 0.9, RELAY exits immediately (~1/3 of relayed runs); otherwise, the Verifier solves from scratch.",
      why: "Resolves 7.9% of all test runs at 65.3% accuracy (+1.8 pp over continuing) while cutting 59.8% of continuation tokens."
    },
    {
      id: "trps",
      stage: "Offline · Zero Extra Rollouts",
      title: "Offline Trace-Replay Policy Search (TRPS)",
      formula: "θ* = argmax Acc(θ; D_dev)   s.t.  UB_95(ρ_tok(θ)) ≤ 0.95",
      cost: "1.38 seconds on CPU (0 GPU rollouts)",
      summary: "Because latent probing leaves generation unaltered and context reset decouples Verifier outputs from Solver stopping steps, all candidate thresholds can be replayed offline on cached dev traces.",
      why: "Locks θ* = (128, 256, 512, τ_s = 0.9982, τ_g = 0.9) in 1.38 s, cutting an additional 10.5%–17.9% tokens over manual 1,024-tok heuristics while improving accuracy."
    }
  ],

  // ------------------------------------------------------------------------
  // 5. Full Benchmark Suites for Interactive Pareto Frontier & Sortable Table
  // ------------------------------------------------------------------------
  benchmarks: {
    qwen8b: {
      label: "Qwen3-VL-8B",
      sublabel: "921 Frozen Test × 3 Seeds (2,763 runs)",
      xLabel: "Mean Decoding Tokens per Question",
      xMin: 250,
      xMax: 1920,
      yMin: 67.2,
      yMax: 75.5,
      columns: ["MMStar", "MathVista", "WeMath", "All"],
      baselineName: "LatentMAS (4-Agent)",
      oursName: "RELAY (Ours, w/ TRPS)",
      scopeNote: "Frozen 921-question test set (354 MMStar, 201 MathVista, 366 WeMath) × 3 seeds. Relative token ratio measured vs 4-Agent LatentMAS (689 tok). Note: SC@3 reaches higher accuracy (74.7%) at 3.40× RELAY's token cost (1,788 vs 526 tok); After-Finish Trigger is a completion-confidence proxy on the same Solver/Verifier (74.2% at 710 tok, 1.35× RELAY cost). Split note: Tier A (453 unseen items) shows +4.3 pp vs LatentMAS; Tier B (468 items) shows +2.0 pp (95% CI [−0.1, +4.2]).",
      rows: [
        { method: "RELAY (Ours, w/ TRPS)", group: "ours", agents: "1–3", c1: 68.3, c2: 81.8, c3: 74.0, acc: 73.5, tok: 526, ratio: "0.76× (−23.6%)", note: "+3.1 pp [+1.4, +4.9] vs LatentMAS; 23.7 readout tok (4.5%)" },
        { method: "RELAY (Heuristic 1024, w/o TRPS)", group: "ours-alt", agents: "1–3", c1: 68.5, c2: 82.9, c3: 72.2, acc: 73.1, tok: 641, ratio: "0.93× (−7.0%)", note: "Late 1,024-tok handover without Offline TRPS" },
        { method: "Stage 1 Early Stop Only", group: "ablation", agents: "1", c1: 68.4, c2: 82.9, c3: 73.3, acc: 73.5, tok: 564, ratio: "0.82× (−18.1%)", note: "Solver + Stage 1 early stopping without Stage 2 relay" },
        { method: "CoT + Guard (Solver Ref.)", group: "single", agents: "1", c1: 68.3, c2: 84.1, c3: 73.9, acc: 73.9, tok: 596, ratio: "0.87× (−13.5%)", note: "Unstopped Solver; RELAY saves 11.7% tokens (0.88×)" },
        { method: "Single VLM (Default)", group: "single", agents: "1", c1: 67.4, c2: 81.8, c3: 72.1, acc: 72.4, tok: 529, ratio: "0.77× (−23.2%)", note: "Standard single-pass VLM (+1.0 pp by RELAY, CI [−0.8, +3.0])" },
        { method: "Cut @512 w/o Verifier", group: "ablation", agents: "1", c1: 68.0, c2: 81.3, c3: 70.3, acc: 71.8, tok: 332, ratio: "0.48× (−51.8%)", note: "Naive truncation loses −1.7 pp vs RELAY" },
        { method: "After-Finish Trigger (Conf. Proxy)", group: "trigger", agents: "1–3", c1: null, c2: null, c3: null, acc: 74.2, tok: 710, ratio: "1.03× (+3.0%)", note: "Matched-rate completion-confidence proxy; 1.35× RELAY cost" },
        { method: "LatentMAS (4-Agent, +Cap Readout)", group: "mas-up", agents: "4", c1: 66.5, c2: 83.9, c3: 71.9, acc: 72.5, tok: 570, ratio: "0.83× (−17.3%)", note: "Upgraded with 2,048-tok cap readout; RELAY +1.0 pp at 0.92× cost" },
        { method: "LatentMAS (2-Agent, P–J)", group: "mas", agents: "2", c1: 65.8, c2: 81.4, c3: 70.8, acc: 71.2, tok: 706, ratio: "1.02× (+2.4%)", note: "2-agent Planner–Judger latent chain" },
        { method: "LatentMAS (4-Agent)", group: "baseline", agents: "4", c1: 65.0, c2: 80.8, c3: 69.8, acc: 70.3, tok: 689, ratio: "1.00× (Base)", note: "Primary 4-agent sequential latent baseline (60 latent steps)" },
        { method: "TextMAS (4-Agent)", group: "mas", agents: "4", c1: 62.7, c2: 81.1, c3: 66.4, acc: 68.2, tok: 1373, ratio: "1.99× (+99.3%)", note: "4-agent text chain; suffers severe token inflation & error drift" },
        { method: "Self-Consistency (SC@3)", group: "ensemble", agents: "3", c1: 68.1, c2: 84.1, c3: 76.0, acc: 74.7, tok: 1788, ratio: "2.60× (+159.5%)", note: "3 full CoT+guard chains; +1.2 pp accuracy at 3.40× RELAY cost" }
      ]
    },
    qwen4b: {
      label: "Qwen3-VL-4B",
      sublabel: "921 Frozen Test × 3 Seeds · Zero-Shot Scale Transfer",
      xLabel: "Mean Decoding Tokens per Question",
      xMin: 220,
      xMax: 1560,
      yMin: 66.8,
      yMax: 75.5,
      columns: ["MMStar", "MathVista", "WeMath", "All"],
      baselineName: "LatentMAS (4-Agent)",
      oursName: "RELAY (Ours, w/ TRPS)",
      scopeNote: "Zero-shot transfer of the 8B-locked policy (128, 256, 512, τ_s = 0.9982, τ_g = 0.9) to Qwen3-VL-4B-Instruct across 921 test questions × 3 seeds. TextMAS (4-Agent) was newly run on all 921 × 3 = 2,763 items with 0 empty outputs (67.7%, 1,292 tok). SC@3 reaches 74.6% at 3.26× RELAY's token cost.",
      rows: [
        { method: "RELAY (Ours, w/ TRPS)", group: "ours", agents: "1–3", c1: 63.7, c2: 83.4, c3: 75.5, acc: 72.7, tok: 441, ratio: "0.61× (−39.1%)", note: "+3.4 pp [+1.7, +5.0] vs LatentMAS; 18.8 readout tok (4.3%)" },
        { method: "RELAY (Heuristic 1024, w/o TRPS)", group: "ours-alt", agents: "1–3", c1: 63.7, c2: 81.1, c3: 74.0, acc: 71.6, tok: 513, ratio: "0.71× (−29.1%)", note: "Late 1,024-tok handover without Offline TRPS" },
        { method: "Stage 1 Early Stop Only", group: "ablation", agents: "1", c1: 63.6, c2: 83.3, c3: 75.2, acc: 72.5, tok: 472, ratio: "0.65× (−34.7%)", note: "Stage 1 early stop alone" },
        { method: "CoT + Guard (Solver Ref.)", group: "single", agents: "1", c1: 63.7, c2: 83.6, c3: 75.1, acc: 72.6, tok: 479, ratio: "0.66× (−33.8%)", note: "Unstopped Solver; RELAY saves 8.0% tokens (0.92×)" },
        { method: "Single VLM (Default)", group: "single", agents: "1", c1: 65.2, c2: 81.3, c3: 70.6, acc: 70.8, tok: 580, ratio: "0.80× (−19.9%)", note: "Standard single-pass VLM (+1.8 pp by RELAY, CI [+0.0, +3.8])" },
        { method: "Cut @512 w/o Verifier", group: "ablation", agents: "1", c1: 63.7, c2: 81.9, c3: 73.6, acc: 71.6, tok: 285, ratio: "0.39× (−60.6%)", note: "Naive truncation drops −1.1 pp vs RELAY" },
        { method: "LatentMAS (4-Agent, +Cap Readout)", group: "mas-up", agents: "4", c1: 64.0, c2: 83.6, c3: 72.7, acc: 71.7, tok: 556, ratio: "0.77× (−23.2%)", note: "Upgraded with cap readout; RELAY +0.9 pp at 0.79× cost" },
        { method: "LatentMAS (2-Agent, P–J)", group: "mas", agents: "2", c1: 62.6, c2: 77.8, c3: 69.4, acc: 68.6, tok: 723, ratio: "1.00× (−0.1%)", note: "2-agent Planner–Judger latent chain" },
        { method: "LatentMAS (4-Agent)", group: "baseline", agents: "4", c1: 62.7, c2: 79.6, c3: 69.9, acc: 69.3, tok: 723, ratio: "1.00× (Base)", note: "Primary 4-agent sequential latent baseline" },
        { method: "TextMAS (4-Agent)", group: "mas", agents: "4", c1: 61.2, c2: 79.8, c3: 67.3, acc: 67.7, tok: 1292, ratio: "1.79× (+78.6%)", note: "Full 921×3 verified TextMAS run (0 empty outputs)" },
        { method: "Self-Consistency (SC@3)", group: "ensemble", agents: "3", c1: 65.5, c2: 84.6, c3: 77.9, acc: 74.6, tok: 1437, ratio: "1.99× (+98.7%)", note: "3 full CoT+guard chains; +1.9 pp accuracy at 3.26× RELAY cost" }
      ]
    },
    internvl: {
      label: "InternVL3.5-8B-HF",
      sublabel: "921 Frozen Test · 1 Paired Seed · Cross-Architecture Vision Transfer",
      xLabel: "Mean Decoding Tokens per Question",
      xMin: 50,
      xMax: 3600,
      yMin: 68.5,
      yMax: 74.0,
      columns: ["MMStar", "MathVista", "WeMath", "All"],
      baselineName: "TextMAS (4-Agent)",
      oursName: "RELAY (Dev-Calibrated)",
      scopeNote: "Honest transfer boundaries: evaluated on 1 paired seed using InternVL3.5-8B-HF (distinct vision encoder/projection, Qwen3 text decoder). Dev thresholds (τ_s = 0.99, τ_g = 1.0) were frozen before test inference. Without prompt adaptation, zero-shot JSON box localization missed on 68.8% (634/921) of items (597 hit the 128-tok cap writing prose first), so 81.8% (198/242) of Stage 2 relays fell back to trace-free global re-solving and Quick Check triggered 0%. Adding +Cap Readout lifts TextMAS to 73.1% (parity with RELAY 72.4%, −0.65 pp, CI [−3.23, +2.00]), while RELAY cuts 78.1% of tokens (0.22×). Single VLM uses 194 tok (RELAY is 3.81× cost, +1.95 pp, CI [−0.76, +4.62]).",
      rows: [
        { method: "RELAY (Dev-Calibrated)", group: "ours", agents: "1–3", c1: 69.8, c2: 85.6, c3: 67.8, acc: 72.4, tok: 740, ratio: "0.22× (−78.1%)", note: "Dev-calibrated τ_s=0.99, τ_g=1.0; −78.1% tokens vs TextMAS" },
        { method: "RELAY (Zero-Shot Transfer)", group: "ours-alt", agents: "1–3", c1: 68.1, c2: 85.1, c3: 68.3, acc: 71.9, tok: 827, ratio: "0.25× (−75.5%)", note: "8B thresholds transferred zero-shot; −75.5% tokens vs TextMAS" },
        { method: "Single VLM (Default)", group: "single", agents: "1", c1: 65.5, c2: 84.1, c3: 67.8, acc: 70.5, tok: 194, ratio: "0.06× (−94.2%)", note: "Very concise default answers (194 tok); RELAY is +1.95 pp at 3.81× cost" },
        { method: "TextMAS (4-Agent)", group: "baseline", agents: "4", c1: 62.4, c2: 82.1, c3: 68.9, acc: 69.3, tok: 3376, ratio: "1.00× (Base)", note: "4-agent text baseline; 67/921 invalid/truncated answers" },
        { method: "TextMAS (4-Agent, +Cap Readout)", group: "mas-up", agents: "4", c1: 66.4, c2: 86.1, c3: 72.4, acc: 73.1, tok: 3377, ratio: "1.00× (+0.0%)", note: "Post-hoc cap readout eliminates 67 invalid runs; parity vs RELAY at 4.56× cost" }
      ]
    },
    highres: {
      label: "High-Res Benchmarks",
      sublabel: "V*Bench (40) · HR-Bench 4K/8K (40) · MME-RW-Lite (300) · Dev Set",
      xLabel: "Shared-Root Processed Visual + Text Tokens per Question",
      xMin: 2200,
      xMax: 8500,
      yMin: 64.5,
      yMax: 75.5,
      columns: ["V*Bench", "HR-4K", "HR-8K", "Macro"],
      baselineName: "LatentMAS (2-Agent P–J)",
      oursName: "Reset + Perceiver Crops (RELAY)",
      scopeNote: "High-resolution development evaluation on Qwen3-VL-8B (V*Bench N=40 × 3 seeds; HR-Bench 4K/8K 40 units × 2 seeds; MME-RealWorld-Lite N=300 × 2 seeds). Baseline is 2-Agent LatentMAS (P–J, 4096-tok global view). X-axis shows total shared-root processed tokens (visual + text); decoder-only tokens are reported in each row's tooltip (349 vs 336 tok = 1.04× decoder cost, 0.39× shared processed tokens).",
      rows: [
        { method: "Reset + Perceiver Crops (RELAY)", group: "ours", agents: "1–3", c1: 89.2, c2: 77.8, c3: 76.3, acc: 74.0, tok: 2870, ratio: "0.39× Proc (1.04× Dec)", note: "MME-RW 55.7%; 349 dec tok; +10.9 pp on V*Bench, −61% processed tokens" },
        { method: "LatentMAS (2-Agent P–J)", group: "baseline", agents: "2", c1: 78.3, c2: 78.8, c3: 76.6, acc: 69.9, tok: 7373, ratio: "1.00× (Base)", note: "MME-RW 53.7%; 336 dec tok; 4096-tok global image re-encoded per role" },
        { method: "No Reset + Perceiver Crops", group: "ablation", agents: "2", c1: 82.5, c2: 77.5, c3: 70.3, acc: 69.9, tok: 3141, ratio: "0.43× Proc (1.78× Dec)", note: "MME-RW 53.3%; 599 dec tok; keeping trace drops HR-8K by −6.0 pp" },
        { method: "Reset + Random Crops", group: "ablation", agents: "2", c1: 76.7, c2: 75.9, c3: 68.8, acc: 65.9, tok: 2837, ratio: "0.38× Proc (1.07× Dec)", note: "MME-RW 48.8%; 361 dec tok; losing target region drops macro −8.0 pp" },
        { method: "Single CoT + Guard (Default View)", group: "single", agents: "1", c1: 77.5, c2: 75.0, c3: 70.9, acc: 68.2, tok: 7988, ratio: "1.08× Proc (0.81× Dec)", note: "MME-RW 54.0%; 274 dec tok; native high-res view reaches 16.7k proc tok on 8K" }
      ]
    },
    text900: {
      label: "Text-Only (Qwen3-8B)",
      sublabel: "900 Test × 3 Seeds · Stage 1 Early Stopping Alone",
      xLabel: "Mean Decoding Tokens per Question",
      xMin: 400,
      xMax: 2450,
      yMin: 92.4,
      yMax: 97.0,
      columns: ["ARC-E", "ARC-C", "GSM8K", "All"],
      baselineName: "LatentMAS (4-Agent)",
      oursName: "RELAY (Stage 1 Alone)",
      scopeNote: "Text-only reasoning across 300 test questions each from ARC-Easy, ARC-Challenge, and GSM8K on Qwen3-8B (× 3 seeds = 2,700 runs) after fixing an upstream batched left-padding attention mask bug in LatentMAS. Evaluates Stage 1 early stopping alone (no visual relay). RELAY beats LatentMAS (+1.9 pp, −20.2% tokens) and cuts 31.4% vs Single LLM, while TextMAS (96.2% at 4.48× cost) and Single+Guard (95.6% at 1.46× cost) achieve higher accuracy at greater token budgets.",
      rows: [
        { method: "RELAY (Stage 1 Alone)", group: "ours", agents: "1", c1: 98.6, c2: 94.1, c3: 92.2, acc: 95.0, tok: 508, ratio: "0.80× (−20.2%)", note: "+1.9 pp [+0.7, +3.0] vs LatentMAS; −31.4% vs Single LLM" },
        { method: "LatentMAS (4-Agent)", group: "baseline", agents: "4", c1: 95.7, c2: 92.4, c3: 91.2, acc: 93.1, tok: 637, ratio: "1.00× (Base)", note: "Bug-fixed 4-agent latent chain (120 latent steps)" },
        { method: "Single LLM (Default)", group: "single", agents: "1", c1: 97.9, c2: 91.8, c3: 90.3, acc: 93.3, tok: 740, ratio: "1.16× (+16.3%)", note: "Unstopped default generation" },
        { method: "Single LLM + Guard", group: "single", agents: "1", c1: 98.7, c2: 94.2, c3: 93.9, acc: 95.6, tok: 741, ratio: "1.16× (+16.4%)", note: "Cap readout guard; +0.6 pp over RELAY at 1.46× token cost" },
        { method: "TextMAS (4-Agent)", group: "mas", agents: "4", c1: 99.0, c2: 95.0, c3: 94.6, acc: 96.2, tok: 2277, ratio: "3.58× (+257.7%)", note: "4-agent text chain; +1.2 pp over RELAY at 4.48× token cost" }
      ]
    }
  },

  // ------------------------------------------------------------------------
  // 6. B200 GPU End-to-End Wall-Clock Latency (91 paired test items, BS=1)
  // ------------------------------------------------------------------------
  latencyB200: {
    "8B": {
      label: "Qwen3-VL-8B",
      note: "91 paired test questions (35 MMStar, 20 MathVista, 36 WeMath) on NVIDIA B200, batch size 1, post-warmup. Timer covers image encoding R, probes, Perceiver, crop encoding, Quick Check, and Verifier.",
      datasets: {
        All: [
          { method: "RELAY (Ours)", sec: 13.31, tok: 559, speedup: "Baseline (1.00×)", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 14.52, tok: 625, speedup: "1.09× faster", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 21.25, tok: 904, speedup: "1.60× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 34.46, tok: 1495, speedup: "2.59× faster", isOurs: false }
        ],
        MMStar: [
          { method: "RELAY (Ours)", sec: 8.23, tok: 338, speedup: "1.00×", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 6.23, tok: 270, speedup: "0.76×", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 16.84, tok: 725, speedup: "2.05× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 21.89, tok: 945, speedup: "2.66× faster", isOurs: false }
        ],
        MathVista: [
          { method: "RELAY (Ours)", sec: 7.99, tok: 336, speedup: "1.00×", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 9.02, tok: 398, speedup: "1.13× faster", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 9.94, tok: 424, speedup: "1.24× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 27.69, tok: 1246, speedup: "3.47× faster", isOurs: false }
        ],
        WeMath: [
          { method: "RELAY (Ours)", sec: 21.20, tok: 898, speedup: "1.00×", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 25.63, tok: 1097, speedup: "1.21× faster", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 31.82, tok: 1345, speedup: "1.50× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 50.44, tok: 2169, speedup: "2.38× faster", isOurs: false }
        ]
      }
    },
    "4B": {
      label: "Qwen3-VL-4B",
      note: "91 paired test questions on NVIDIA B200, batch size 1. RELAY accelerates 4-agent LatentMAS by 1.37× and TextMAS by 2.41× (while running slightly slower than unstopped CoT+Guard at 0.94× due to Stage 2 crop relay overhead on hard WeMath/MathVista items).",
      datasets: {
        All: [
          { method: "RELAY (Ours)", sec: 12.61, tok: 527, speedup: "Baseline (1.00×)", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 11.84, tok: 511, speedup: "0.94×", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 17.34, tok: 735, speedup: "1.37× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 30.36, tok: 1321, speedup: "2.41× faster", isOurs: false }
        ],
        MMStar: [
          { method: "RELAY (Ours)", sec: 7.91, tok: 327, speedup: "1.00×", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 8.08, tok: 357, speedup: "1.02× faster", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 11.39, tok: 492, speedup: "1.44× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 21.11, tok: 894, speedup: "2.67× faster", isOurs: false }
        ],
        MathVista: [
          { method: "RELAY (Ours)", sec: 8.40, tok: 351, speedup: "1.00×", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 5.54, tok: 234, speedup: "0.66×", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 9.88, tok: 406, speedup: "1.18× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 21.78, tok: 933, speedup: "2.59× faster", isOurs: false }
        ],
        WeMath: [
          { method: "RELAY (Ours)", sec: 19.51, tok: 820, speedup: "1.00×", isOurs: true },
          { method: "CoT + Guard (No Stop)", sec: 18.98, tok: 814, speedup: "0.97×", isOurs: false },
          { method: "LatentMAS (4-Agent)", sec: 27.26, tok: 1154, speedup: "1.40× faster", isOurs: false },
          { method: "TextMAS (4-Agent)", sec: 44.11, tok: 1951, speedup: "2.26× faster", isOurs: false }
        ]
      }
    }
  },

  // ------------------------------------------------------------------------
  // 7. Execution Path Breakdown (100% Verified from Frozen Test Logs)
  // ------------------------------------------------------------------------
  routingPaths: [
    {
      label: "MMStar (8B, Easy)",
      group: "by-task",
      s1: 40.0, nat: 52.4, qc: 2.5, rs: 5.1,
      detail: "92.4% exit via Solver alone; only 7.6% invoke Stage 2 visual relay."
    },
    {
      label: "MathVista (8B, Mixed)",
      group: "by-task",
      s1: 27.9, nat: 46.9, qc: 12.1, rs: 13.1,
      detail: "74.8% exit via Solver alone (incl. 2.0% high-res overview stop); 25.2% escalate to Stage 2."
    },
    {
      label: "WeMath (8B, Hard)",
      group: "by-task",
      s1: 16.6, nat: 43.7, qc: 10.8, rs: 28.9,
      detail: "Multi-step geometry automatically scales Stage 2 invocation 5.2× to 39.7%."
    },
    {
      label: "Qwen3-VL-8B (All, 2,763)",
      group: "by-backbone",
      s1: 28.0, nat: 47.7, qc: 7.9, rs: 16.3,
      detail: "Stage 1: 28.0% (78.8% acc, 276 tok) · Natural: 47.3% (77.9% acc, 261 tok) + 0.4% overview · Quick Check: 7.9% (65.3% acc, 589 vs 1,466 tok) · Re-Solve: 16.3% (55.3% acc)."
    },
    {
      label: "Qwen3-VL-4B (All, 2,763)",
      group: "by-backbone",
      s1: 14.3, nat: 68.6, qc: 3.3, rs: 13.8,
      detail: "Frozen replay exact shares: 4B finishes shorter Solver chains naturally (68.6%) and relays 17.1% to Stage 2."
    },
    {
      label: "InternVL3.5-8B-HF (All, 921)",
      group: "by-backbone",
      s1: 25.2, nat: 48.5, qc: 0.0, rs: 26.3,
      detail: "Dev-calibrated τ_g = 1.0 routes all 26.3% relayed items directly to clean Verifier re-solving (81.8% global fallback when zero-shot JSON box formatting misses)."
    }
  ],

  // ------------------------------------------------------------------------
  // 8. Frozen Test Ablations (Qwen3-VL-8B, Table 3 verified)
  // ------------------------------------------------------------------------
  ablations: [
    { name: "RELAY (Full Two-Stage, Ours)", group: "base", acc: 73.5, delta: "Baseline", tok: 526, ratio: 1.00, note: "Locked policy (128, 256, 512, τ_s=0.9982, τ_g=0.9)" },
    { name: "w/o Stage 1 & 2 (CoT+Guard Solver)", group: "signals", acc: 73.9, delta: "+0.5 pp", tok: 596, ratio: 1.13, note: "Unstopped Solver; 13% higher token cost" },
    { name: "w/o Stage 2 (Stage 1 Early Stop Only)", group: "signals", acc: 73.5, delta: "0.0 pp", tok: 564, ratio: 1.07, note: "Stage 1 alone saves 5.4% vs Solver, misses Stage 2 Quick Check savings" },
    { name: "w/o Consistency Check (Conf. Only @256)", group: "signals", acc: 73.4, delta: "−0.04 pp", tok: 513, ratio: 0.98, note: "CI crosses zero; consistency adds safety against transient spikes" },
    { name: "w/o Confidence Filter (Consistency Only)", group: "signals", acc: 69.6, delta: "−3.9 pp", tok: 336, ratio: 0.64, note: "Severe accuracy collapse from stopping on uncertain repeated guesses" },
    { name: "Cut at 512 tok w/o Verifier (Naive Cut)", group: "signals", acc: 71.8, delta: "−1.7 pp", tok: 332, ratio: 0.63, note: "Confirms unresolved >512 runs genuinely require Stage 2 visual relay" },
    { name: "Verify Every Run (No Trigger)", group: "timing", acc: 74.6, delta: "+1.1 pp", tok: 937, ratio: 1.78, note: "Always runs visual relay (+78% token cost)" },
    { name: "After-Finish Trigger (Conf. Proxy)", group: "timing", acc: 74.2, delta: "+0.7 pp", tok: 710, ratio: 1.35, note: "Completion-confidence proxy at matched trigger rate (+35% token cost)" },
    { name: "Early-Stop Trigger (Matched Rate @512)", group: "timing", acc: 73.7, delta: "+0.2 pp", tok: 533, ratio: 1.01, note: "Confidence-matched intervention at 512 tok" },
    { name: "w/o Local Crops (Global Image Verifier)", group: "relay", acc: 74.0, delta: "+0.5 pp", tok: 647, ratio: 1.23, note: "Stronger on chart-heavy MathVista (83.6%), +23% higher cost" },
    { name: "w/o Quick Check (Full Verifier Re-Solve)", group: "relay", acc: 73.5, delta: "+0.04 pp", tok: 603, ratio: 1.15, note: "Removing 1-step Quick Check inflates cost by +15% with identical accuracy" },
    { name: "w/o Offline TRPS (Heuristic 1,024 tok)", group: "relay", acc: 73.1, delta: "−0.4 pp", tok: 641, ratio: 1.22, note: "Manual late handover wastes +22% tokens and hurts WeMath" }
  ],

  // ------------------------------------------------------------------------
  // 9. Paper Link & BibTeX Citation (Code Coming Soon)
  // ------------------------------------------------------------------------
  paperUrl: "https://arxiv.org/abs/2611.37149",

  bibtex: `@article{zhang2026relay,
  title         = {RELAY: Readout-Driven Early Stopping and Visual Relay for Multimodal Multi-Agent Reasoning},
  author        = {Zhang, Binjie and Tang, Jiahao and Xing, Ling and Wang, Alex Jinpeng and Shou, Mike Zheng},
  journal       = {arXiv preprint arXiv:2611.37149},
  year          = {2026},
  eprint        = {2611.37149},
  archivePrefix = {arXiv},
  url           = {https://arxiv.org/abs/2611.37149}
}`
};
