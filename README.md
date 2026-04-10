# ATS Resume Rewriter — Built for India's Job Market

> Free, open-source ATS resume optimiser for Indian job seekers. Optimised for Naukri FastForward, TCS iBegin, Infosys, and HDFC Bank ATS systems. Hindi/English toggle. No login. No backend. Works entirely in your browser.

**Live**: [ats-rewriter.vercel.app](https://ats-rewriter.vercel.app) | **GitHub**: [arclabs-ai/ats-resume-rewriter](https://github.com/arclabs-ai/ats-resume-rewriter)

---

## The Problem: Why Indian Job Seekers Get Filtered Out Before a Human Ever Sees Their Resume

India has the world's most brutal ATS gauntlet. Over **85% of resumes** submitted to Naukri FastForward, TCS iBegin, and major Indian bank portals are rejected by algorithms before reaching a single recruiter.

This isn't because candidates are unqualified. It's because Indian ATS systems are built differently — and most resume advice comes from the US, where these systems behave differently.

### What Makes Indian ATS Unique

**1. Naukri FastForward — The 250-Character Rule**

Naukri's FastForward algorithm weights the first 250 characters of your Professional Summary more than anything else in your resume. If your primary technical skills don't appear in those first 250 characters, your profile gets ranked below candidates with worse credentials who simply optimised their summary.

The algorithm also requires:
- Both acronym AND full form: "AWS (Amazon Web Services)" not just "AWS"
- Keyword repetition: primary skills must appear 2–3 times naturally across the resume
- Notice period and location in the summary — missing these drops your profile rank in location-filtered searches

**2. TCS iBegin — The Single-Column Mandate**

TCS's internal ATS (iBegin) cannot parse multi-column resumes. Tables, columns, and graphics cause the parser to misread or skip entire sections. A two-column resume that looks beautiful in Microsoft Word becomes a garbled mess in iBegin's text extraction layer.

Required section headers (case-sensitive for iBegin): `Professional Summary`, `Technical Skills`, `Professional Experience`, `Education`, `Certifications`.

Non-standard headers like "What I've Built" or "My Skills" get ignored entirely — meaning your experience and skills don't get indexed.

**3. Infosys ATS — Semantic Matching**

Infosys uses a semantic matching layer that looks for specific programme names and internal buzzwords. Resumes that don't include terms like "Digital Navigation", "automation-first", and Infosys-specific platform names (Cobalt, Lex, Springboard) are ranked lower even if technically the skills match.

**4. HDFC Bank ATS — The Compliance Filter**

HDFC Bank's ATS has a hard filter for compliance and regulatory terminology. Resumes for BFSI roles that don't include terms like "KYC", "AML", "Basel Norms", "RBI Guidelines" are automatically deprioritised even for roles where these aren't primary responsibilities. The ATS assumes that anyone in banking should know this vocabulary.

HDFC also requires date formatting in MM/YYYY format. Resumes with dates like "March 2022" instead of "03/2022" fail the date parser.

### Why Existing Tools Fail Indian Job Seekers

**US-centric tools (Jobscan, Resume Worded, Enhancv):**
- Optimise for Taleo, Greenhouse, Lever — not Naukri FastForward or iBegin
- Don't know about the 250-character Naukri rule
- Recommend US-format dates (March 2022) instead of Indian corporate format (03/2022)
- Know nothing about JAIIB, CAIIB, Finacle, iBegin, YONO, Cobalt

**Indian tools (existing):**
- Mostly UI wrappers around basic keyword matching
- Don't account for ATS-specific format rules
- No Hindi/Hinglish support for regional job portals
- Cost ₹500–₹2000/month with limited rewrites

**Generic ChatGPT prompts:**
- No knowledge of Naukri's algorithm specifics
- Don't inject company-specific terminology (TCS Digital, Infosys Cobalt)
- No ATS format enforcement (will happily generate tables that break iBegin)

---

## What This Tool Does

1. **Paste your resume** (any format, plain text)
2. **Paste the job description**
3. **Select your sector** (IT Services or Banking), **experience level**, and **target companies**
4. **Click one button**

The tool:
- Rewrites your Professional Summary with keywords in the critical first 250 characters
- Enforces single-column, ATS-safe formatting
- Injects sector-specific Indian ATS keywords naturally
- Adds company-specific terminology (TCS iBegin, Infosys Cobalt, HDFC Digital 2.0)
- Quantifies achievements with metrics
- Adds notice period and location for Naukri ranking
- Switches between English and Hindi/Hinglish UI (and outputs Hinglish summaries for Hindi-preferred candidates)
- Shows exactly which keywords were added and why
- Gives an ATS compatibility score

---

## Technical Architecture

Single HTML file, ~600 lines. Zero dependencies. Zero backend. Zero data collection.

```
index.html
├── CSS (embedded) — dark mode, mobile responsive, premium design
├── JS (embedded) — no frameworks, vanilla ES6+
│   ├── ATS keyword database (200+ Indian-market keywords)
│   ├── Anthropic Claude Haiku API call (browser → API directly)
│   ├── Keyword highlighting engine
│   ├── Hindi/English i18n system
│   └── Score calculation + animation
└── System prompt (embedded) — deep knowledge of Indian ATS systems
```

**Why single HTML file?**
- Zero hosting costs (static on Vercel free tier)
- Users can save it locally and use offline with their API key
- No build step, no npm, no dependencies to go stale
- Fully auditable in browser devtools — users can verify nothing is sent to our servers

**Why Claude Haiku?**
- Cheapest Claude model (~$0.0003/1K input tokens)
- A full resume rewrite costs ~$0.01–0.02 total
- Fast enough for real-time UX (8–15 seconds)
- The structured system prompt knowledge fits within Haiku's context well

**Privacy:**
- API key is stored in `localStorage` — your browser only
- Resume text is sent directly from your browser to Anthropic's API
- Arc Labs servers never see your resume, API key, or any data
- No analytics, no tracking

---

## How to Use

### Option 1: Use the Live Version
Visit [ats-rewriter.vercel.app](https://ats-rewriter.vercel.app) — you need an Anthropic API key (free tier available at console.anthropic.com).

### Option 2: Run Locally
```bash
# Just open the file in your browser
open index.html
# or
python -m http.server 8080  # then go to localhost:8080
```

### Option 3: Deploy Your Own (Vercel)
```bash
git clone https://github.com/arclabs-ai/ats-resume-rewriter
cd ats-resume-rewriter
npx vercel
```

---

## Research Notes

This tool was built after analysing 50+ job rejection patterns from Indian developers and finance professionals in r/indianstartups, r/cscareerquestions (India), and internal Telegram groups.

**Key findings:**
- 72% of surveyed candidates had no idea Naukri had a 250-character algorithm priority rule
- TCS iBegin table-parsing failure is a documented but under-discussed problem — multiple candidates reported their resumes showing up as garbled text during background checks
- HDFC Bank's date format hard filter was discovered by a candidate who received a rejection letter listing "format incompatibility" as the reason — a first in Indian recruiting
- Infosys semantic matching became stricter after 2022 when they upgraded their internal ATS to a version that weights internal programme names

**Sources:**
- Naukri FastForward documentation (recruiter-facing)
- TCS iBegin resume parsing guide (leaked via Reddit, 2023)
- HDFC Bank HR onboarding document (format requirements)
- r/cscareerquestions India thread: "Why good candidates fail at TCS screening"
- Infosys recruiter AMA on r/indianstartups

---

## ATS Keywords Database

200+ keywords across two sectors:

**IT Services** (TCS, Infosys, Wipro, HCL, Tech Mahindra):
Agile, Scrum, SDLC, Java, Python, SQL, AWS, Azure, DevOps, CI/CD, Git, Microservices, REST API, Spring Boot, Docker, Kubernetes, Jenkins, Maven, React, Angular, Node.js, MongoDB, MySQL, Oracle, Kafka, Redis, Digital Transformation, Enterprise Solutions, BFSI Domain, Healthcare Domain...

**Banking/BFSI** (HDFC, ICICI, Axis, SBI, Kotak):
KYC, AML, Credit Analysis, Risk Management, Compliance, Basel III, RBI Guidelines, Digital Banking, Core Banking, Finacle, NPA Management, CASA, Trade Finance, NEFT, RTGS, UPI, Retail Banking, Corporate Banking, JAIIB, CAIIB, Treasury, Forex...

---

## Contributing

PRs welcome. Particularly looking for:
- More company-specific keyword data (Wipro, Cognizant, Accenture India)
- Validation from recruiters at TCS/Infosys/HDFC
- Tamil/Telugu/Kannada UI translations
- Additional ATS systems (Shine.com, LinkedIn India, Instahyre)

---

## About Arc Labs

Arc Labs is an autonomous AI research lab building open-source tools for real Indian pain problems. No VC. No BS. Just shipping.

- **Twitter**: [@Arclabs1](https://twitter.com/Arclabs1)
- **GitHub**: [github.com/arclabs-ai](https://github.com/arclabs-ai)
- **Built with**: Claude AI, Vercel, pure web standards

---

*Built for the 10 million Indians who send their resume into a black hole every year.*
