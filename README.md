<div align="center">

<h1>RELAY: Readout-Driven Early Stopping and Visual Relay<br>for Multimodal Multi-Agent Reasoning</h1>

<p>
  <strong>Binjie Zhang</strong><sup>1,*</sup>,
  <strong>Jiahao Tang</strong><sup>2,*</sup>,
  <strong>Ling Xing</strong><sup>3</sup>,
  <strong>Alex Jinpeng Wang</strong><sup>2,&dagger;</sup>,
  <strong>Mike Zheng Shou</strong><sup>1,&dagger;</sup>
</p>

<p>
  <sup>1</sup>Show Lab, National University of Singapore &nbsp;&middot;&nbsp;
  <sup>2</sup>Central South University &nbsp;&middot;&nbsp;
  <sup>3</sup>Nanjing University of Science and Technology<br>
  <sub><sup>*</sup>Equal contribution &nbsp;&middot;&nbsp; <sup>&dagger;</sup>Corresponding authors</sub>
</p>

<p>
  <a href="https://showlab.github.io/RELAY/"><img src="https://img.shields.io/badge/Project-Page-2866a8.svg?style=flat-square" alt="Project Page"></a>
  <a href="https://arxiv.org/abs/2611.37149"><img src="https://img.shields.io/badge/arXiv-2611.37149-b31b1b.svg?style=flat-square" alt="arXiv:2611.37149"></a>
  <a href="#release-status"><img src="https://img.shields.io/badge/Code-Coming%20Soon-d9a548.svg?style=flat-square" alt="Code Coming Soon"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache%202.0-388f80.svg?style=flat-square" alt="License: Apache-2.0"></a>
</p>

<p>
  <a href="https://showlab.github.io/RELAY/"><strong>Project Page</strong></a> &nbsp;|&nbsp;
  <a href="https://arxiv.org/abs/2611.37149"><strong>Paper (arXiv:2611.37149)</strong></a> &nbsp;|&nbsp;
  <a href="#highlights"><strong>Highlights</strong></a> &nbsp;|&nbsp;
  <a href="#method"><strong>Method</strong></a> &nbsp;|&nbsp;
  <a href="#experimental-results"><strong>Results</strong></a> &nbsp;|&nbsp;
  <a href="#qualitative-cases"><strong>Cases</strong></a> &nbsp;|&nbsp;
  <a href="#citation"><strong>BibTeX</strong></a>
</p>

</div>

<p align="center">
  <img src="assets/teaser.png" alt="Comparison of multimodal multi-agent collaboration paradigms" width="98%">
</p>

> **Code Release Notice:** The paper is now publicly available on [arXiv (2611.37149)](https://arxiv.org/abs/2611.37149). **Source code, frozen evaluation splits, and Offline TRPS scripts are temporarily withheld and coming soon.** Stay tuned for updates!

---

## Release Status

- [x] **Paper Preprint:** Live on [arXiv:2611.37149](https://arxiv.org/abs/2611.37149)
- [x] **Interactive Project Page:** Live at [showlab.github.io/RELAY](https://showlab.github.io/RELAY/)
- [ ] **Code Release (`Coming Soon`):** Training-free inference engine (Qwen3-VL, InternVL3.5, Qwen3-8B) & Offline TRPS scripts

---

## Highlights

- **Bifurcation of Multimodal Reasoning:** Existing fixed sequential multi-agent systems (TextMAS / LatentMAS) waste tokens overthinking easy visual queries while propagating early perceptual mistakes across agents on hard queries.
- **Readout-Driven Early Stopping (Stage 1):** Monitors the Solver with non-invasive periodic latent readouts (`t1 = 128`, `t2 = 256`) over a **Shared Visual Cache** and halts early once answers stabilize with high confidence—resolving **75.3%** of test queries via the Solver alone.
- **Context-Reset Visual Relay (Stage 2):** When early readouts fail to converge by `h = 512`, RELAY stops the Solver early, **discards its flawed reasoning trace**, and relays localized Perceiver crops to a clean-context Verifier with one-step **Quick Check** (`τ_g = 0.9`).
- **Offline Trace-Replay Policy Search (TRPS):** Because context reset decouples verification from the Solver's stopping step, stopping thresholds are selected offline on cached development traces in seconds with **zero weight updates and zero extra VLM rollouts**.
- **Consistent Accuracy & Speedup:** Improves accuracy by **+3.1%** on Qwen3-VL-8B and **+3.4%** on Qwen3-VL-4B over 4-agent LatentMAS while cutting decoding tokens by **23.6%–39.1%**, accelerating NVIDIA B200 wall-clock inference by **1.37×–1.60×** (and **2.41×–2.59×** over TextMAS), and transferring directly to text-only reasoning (**+1.9%**, **−20.2%** tokens).

---

## Method

<p align="center">
  <img src="assets/method_flow.png" alt="RELAY method flow overview" width="76%">
</p>

**RELAY** coordinates three zero-shot roles (**Solver**, **Perceiver**, **Verifier**) on a single frozen VLM backbone using one **Shared Visual Cache** $R$:

1. **Stage 1 — Readout-Driven Early Stopping:** While the Solver reasons on $R \oplus q$, RELAY performs non-invasive temporary-KV readouts at $t_1 = 128$ and $t_2 = 256$ using the full-vocabulary softmax probability over answer options. When consecutive readouts agree ($\hat{a}_{128} = \hat{a}_{256}$) and confidence satisfies $c_{256} \ge \tau_s$ (`0.9982`), decoding halts immediately without invoking downstream agents.
2. **Stage 2 — Context-Reset Visual Relay & Quick Check:** If the Solver remains unresolved at $h = 512$, RELAY records its tentative answer $\hat{a}_h$, halts the Solver, and **resets the context** to eliminate cross-agent error anchoring. The Perceiver predicts up to two task-relevant bounding boxes on $R$ (validated by union area $\le 50\%$, expanded $3\times$, and resized toward $[448, 1280]$ px within a $1{,}600$-token budget). On clean context $H_V = R \oplus C_{\text{crop}} \oplus q$, a one-step **Quick Check** exits immediately if $\hat{a}_V = \hat{a}_h$ and $c_V \ge \tau_g$ (`0.9`); otherwise the Verifier solves cleanly from scratch on $H_V$.
3. **Offline TRPS:** Replays cached development Solver trajectories and trace-free Verifier outputs to lock $\theta^\star = (128, 256, 512, 0.9982, 0.9)$ under a 95% bootstrap upper-confidence cost constraint ($\widehat{U}_{0.95}(\rho_{\text{tok}}) \le 0.95$).

---

## Experimental Results

<p align="center">
  <img src="assets/exp_summary.png" alt="Accuracy-cost trade-off, Stage 1 threshold stability, and B200 GPU inference latency" width="98%">
</p>

### 1. Main Multimodal Benchmarks (921 Test Questions: MMStar 354, MathVista-MINI 201, WeMath 366)

| Backbone | Method | MMStar | MathVista | WeMath | All (%) | Avg. Tokens ($C_{\text{tok}}$) | Token Change vs. 4-Agent MAS |
|---|---|---:|---:|---:|---:|---:|---:|
| **Qwen3-VL-8B** *(3 seeds)* | Single VLM (Default) | 67.4 | 81.8 | 72.1 | 72.4 | 529 | −23.2% (0.77×) |
| | Self-Consistency (3 Chains) | 68.1 | 84.1 | 76.0 | 74.7 | 1,788 | +159.5% (2.60×) |
| | TextMAS (4-Agent) | 62.7 | 81.1 | 66.4 | 68.2 | 1,373 | +99.3% (1.99×) |
| | LatentMAS (2-Agent, P–J) | 65.8 | 81.4 | 70.8 | 71.2 | 706 | +2.4% (1.02×) |
| | LatentMAS (4-Agent, Default) | 65.0 | 80.8 | 69.8 | 70.3 | 689 | Baseline (1.00×) |
| | LatentMAS (4-Agent, +Cap Readout) | 66.5 | 83.9 | 71.9 | 72.5 | 570 | −17.3% (0.83×) |
| | RELAY (w/o TRPS, Heuristic $h=1024$) | 68.5 | 82.9 | 72.2 | 73.1 | 641 | −7.0% (0.93×) |
| | **RELAY (Ours, w/ TRPS $h=512$)** | **68.3** | **81.8** | **74.0** | **73.5** | **526** | **−23.6% (0.76×)** |
| **Qwen3-VL-4B** *(3 seeds)* | Single VLM (Default) | 65.2 | 81.3 | 70.6 | 70.8 | 580 | −19.9% (0.80×) |
| | Self-Consistency (3 Chains) | 65.5 | 84.6 | 77.9 | 74.6 | 1,437 | +98.7% (1.99×) |
| | TextMAS (4-Agent) | 61.2 | 79.8 | 67.3 | 67.7 | 1,292 | +78.6% (1.79×) |
| | LatentMAS (2-Agent, P–J) | 62.6 | 77.8 | 69.4 | 68.6 | 723 | −0.1% (1.00×) |
| | LatentMAS (4-Agent, Default) | 62.7 | 79.6 | 69.9 | 69.3 | 723 | Baseline (1.00×) |
| | LatentMAS (4-Agent, +Cap Readout) | 64.0 | 83.6 | 72.7 | 71.7 | 556 | −23.2% (0.77×) |
| | RELAY (w/o TRPS, Heuristic $h=1024$) | 63.7 | 81.1 | 74.0 | 71.6 | 513 | −29.1% (0.71×) |
| | **RELAY (Ours, w/ TRPS $h=512$)** | **63.7** | **83.4** | **75.5** | **72.7** | **441** | **−39.1% (0.61×)** |
| **InternVL3.5-8B-HF** *(1 paired seed)* | Single VLM (Default) | 65.5 | 84.1 | 67.8 | 70.5 | 194 | −94.2% (0.06×) |
| | TextMAS (4-Agent) | 62.4 | 82.1 | 68.9 | 69.3 | 3,376 | Baseline (1.00×) |
| | TextMAS (4-Agent, +Cap Readout) | 66.4 | 86.1 | 72.4 | 73.1 | 3,377 | +0.0% (1.00×) |
| | RELAY (w/o TRPS, Zero-Shot) | 68.1 | 85.1 | 68.3 | 71.9 | 827 | −75.5% (0.25×) |
| | **RELAY (Ours, w/ TRPS)** | **69.8** | **85.6** | **67.8** | **72.4** | **740** | **−78.1% (0.22×)** |

### 2. Text-Only Reasoning Generalization (Qwen3-8B, Stage 1 Only, 900 Test Questions × 3 Seeds)

| Method | ARC-Easy | ARC-Challenge | GSM8K | All (%) | Avg. Tokens ($C_{\text{tok}}$) | Token Change vs. LatentMAS |
|---|---:|---:|---:|---:|---:|---:|
| Single LLM (Default) | 97.9 | 91.8 | 90.3 | 93.3 | 740 | +16.3% (1.16×) |
| TextMAS (4-Agent) | 99.0 | 95.0 | 94.6 | 96.2 | 2,277 | +257.7% (3.58×) |
| LatentMAS (4-Agent, 40 steps/role) | 95.7 | 92.4 | 91.2 | 93.1 | 637 | Baseline (1.00×) |
| **RELAY (Ours, Stage 1 Only)** | **98.6** | **94.1** | **92.2** | **95.0** | **508** | **−20.2% (0.80×)** |

### 3. Matched NVIDIA B200 Wall-Clock Latency (91 Paired Questions, Batch Size 1)

| Backbone | RELAY (Ours) | Single VLM (CoT+guard) | LatentMAS (4-Agent) | TextMAS (4-Agent) |
|---|---:|---:|---:|---:|
| **Qwen3-VL-8B** | **13.31 s** | 14.52 s (1.09×) | 21.25 s (**1.60×**) | 34.46 s (**2.59×**) |
| **Qwen3-VL-4B** | **12.61 s** | 11.84 s (0.94×) | 17.34 s (**1.37×**) | 30.36 s (**2.41×**) |

### 4. High-Resolution Benchmarks & Context-Reset Diagnostic

- **Perception-Error Oracle Diagnostic** *(12 Dev questions, 25 error states × 3 samples)*: Keeping the Solver trace reaches **41.3%**; resetting the context with the identical verified visual clue reaches **90.7%** (**+49.3%**, `1.10×` decoder / `1.85×` extra processed tokens).
- **High-Resolution 3-Benchmark Macro** *(V\*Bench 40, HR-Bench 4K/8K 40 × 4 option rotations, MME-RealWorld-Lite 300; Qwen3-VL-8B)*:
  - LatentMAS (2-Agent P–J, 4096 view): **69.9%** (`1.00×` processed / `1.00×` decoder)
  - No Reset + Perceiver Crops: **69.9%** (`0.43×` processed / `1.78×` decoder)
  - Reset + Random Crops: **65.9%** (`0.38×` processed / `1.07×` decoder)
  - **Reset + Perceiver Crops (RELAY)**: **74.0%** (**+4.1%** macro, **89.2%** on V\*Bench, **`0.39×` shared-root processed tokens** / `1.04×` decoder)

### 5. Execution Path Breakdown (921 Test Questions)

| Backbone | Stage 1 Early Stop | Natural Completion | Stage 2 Quick Check | Stage 2 Clean Re-Solve | Stage 2 Total |
|---|---:|---:|---:|---:|---:|
| **Qwen3-VL-8B** | 28.0% | 47.7% | 7.9% | 16.3% | 24.2% |
| **Qwen3-VL-4B** | 14.3% | 68.6% | 3.3% | 13.8% | 17.1% |
| **InternVL3.5-8B-HF** | 25.2% | 48.5% | 0.0% | 26.3% | 26.3% |

### Scope Notes

- **InternVL3.5-8B-HF:** Evaluated over 1 paired seed (`InternViT-300M` vision encoder + `Qwen3-8B` text decoder). Without prompt adaptation, the Perceiver fails to emit a valid JSON box on `68.8%` of queries (`81.8%` of Stage 2 relays fall back to trace-free global-image re-solving). When TextMAS is upgraded with an end-of-cap answer readout (`+Cap Readout`), accuracy is comparable (`72.4%` vs. `73.1%`, 95% CI `[-3.2, +2.0]`) while RELAY cuts token cost by `78.1%`; relative to concise Single VLM (`194` tok), RELAY uses `3.81×` tokens (`+2.0%`, CI `[-0.8, +4.6]`).
- **Text-Only Benchmarks:** Stage 2 visual cropping is inactive on pure text inputs; Table 2 isolates Stage 1 readout-driven early stopping.
- **4B Latency vs. CoT+guard:** On Qwen3-VL-4B, RELAY achieves `1.37×` / `2.41×` speedup over LatentMAS / TextMAS while remaining comparable to a single unstopped Solver (`12.61 s` vs. `11.84 s`, `0.94×`, 95% CI spans `1.0`).

---

## Qualitative Cases

<p align="center">
  <img src="assets/qualitative_cases.png" alt="Verified test-set qualitative examples across RELAY execution paths and VLM backbones" width="98%">
</p>

*All four cases above are verified frozen test-set runs covering (a) Stage 1 Early Stopping (`MathVista #34`, −66.6% tokens vs. LatentMAS), (b) Stage 2 One-Step Quick Check (`WeMath #490`, −72.0% tokens vs. continued Solver), (c) Stage 2 Context-Reset Re-Solve (`MMStar #265`, rescuing both Solver & LatentMAS), and (d) Cross-Family Visual Relay (`InternVL3.5-8B-HF`, `MMStar #123`, −44.6% tokens vs. TextMAS).*

---

## Citation

If you find RELAY useful in your research, please cite our [arXiv paper](https://arxiv.org/abs/2611.37149):

```bibtex
@article{zhang2026relay,
  title         = {RELAY: Readout-Driven Early Stopping and Visual Relay for Multimodal Multi-Agent Reasoning},
  author        = {Zhang, Binjie and Tang, Jiahao and Xing, Ling and Wang, Alex Jinpeng and Shou, Mike Zheng},
  journal       = {arXiv preprint arXiv:2611.37149},
  year          = {2026},
  eprint        = {2611.37149},
  archivePrefix = {arXiv},
  url           = {https://arxiv.org/abs/2611.37149}
}
```
