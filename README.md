# How Social Media Eats Your Day

An interactive D3.js visualization for the ECS 163 final project.
It shows how a rising **social media addiction score** reshapes a
typical 24-hour day, trading sleep, work/school, and free time for
more screen time.

## Description

The project visualizes the daily routine of an average person as a
**24-hour donut clock**. Four activities — Sleep, Work/School,
Free Time, and Social Media — fill the clock and always sum to
24 hours.

An **addiction-score slider (0–10)** drives the visualization:

- **0** — a balanced baseline day with minimal social media.
- **5** — social media starts displacing free time and sleep.
- **10** — social media dominates, visibly consuming sleep and
  productive hours; the slice also turns deep red to convey urgency.

A companion **bar chart** shows the same hours in a simpler form, and
short **storytelling sections** narrate the baseline, the rise of
addictive use, and its consequences. The narrative text and the
"Preliminary Insight" framing update dynamically as the slider moves.

## Visualizations

1. **24-hour clock (donut chart)** — main D3 visualization. Each
   activity is a slice whose angle is proportional to hours. Smooth
   D3 transitions interpolate the arcs as the slider changes. The
   social-media slice color ramps from orange to red with the score.
2. **Bar chart** — secondary D3 visualization. Horizontal bars for
   each activity update with the slider so absolute hours are easy to
   compare.

## Datasets / Data Note

The visualization uses a **simplified, processed day-budget model**
inspired by survey-style datasets on social media usage that informed
our proposal. Hours per activity are computed as linear functions of
the addiction score:

| Activity      | Score 0 | Score 10 |
|---------------|---------|----------|
| Sleep         | 8.0 h   | 5.0 h    |
| Work/School   | 8.0 h   | 5.0 h    |
| Free Time     | 6.0 h   | 2.0 h    |
| Social Media  | 2.0 h   | 12.0 h   |
| **Total**     | 24 h    | 24 h     |

This processed model lets the interactive story work without loading
raw survey CSVs at runtime. Integrating the raw datasets directly is
listed as a known limitation below.

## Installation

No build step or package install is required.

1. Clone or download this repository.
2. Make sure you have a modern browser (Chrome, Firefox, Safari, or
   Edge). D3.js v7 is loaded from a CDN, so an internet connection is
   needed the first time the page loads.

```bash
git clone <your-repo-url>
cd ECS-163-Final-Code
```

## Execution / Demo

You can run the project two ways.

**Option A — open the HTML file directly:**

Double-click `index.html`, or:

```bash
open index.html   # macOS
```

**Option B — serve it locally (recommended):**

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000` in your browser.

## Interactions to Try

- Drag the **Addiction Score** slider from 0 to 10 and watch the
  donut chart re-segment with a smooth transition.
- Notice how the **Social Media** slice grows and shifts toward red as
  the score increases.
- Watch the **bar chart** update in sync so you can read exact hours.
- Read the **dynamic narrative** under the chart — the text changes
  with low, medium, and high addiction levels.

## Project Structure

```
ECS-163-Final-Code/
├── index.html      # page layout, story sections, slider
├── style.css       # styling
├── script.js       # D3.js clock + bar chart + narrative logic
└── README.md
```

## Known Limitations

- The hours-per-activity model is a **simplified linear model**, not a
  statistical fit. It is intended as a thinking tool for the proposal,
  not a population claim.
- The full raw datasets from our proposal are **not yet ingested**;
  the visualization uses the processed model described above.
- Only one persona is modeled (an "average" day). Demographic
  breakdowns (age, region, platform mix) are out of scope for this
  MVP.
- D3.js is loaded from a CDN, so the very first page load requires an
  internet connection.

## Built With

- [D3.js v7](https://d3js.org/) for the interactive visualizations.
- Plain HTML, CSS, and JavaScript — no framework or build tools.
