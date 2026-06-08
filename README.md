# How Social Media Reshapes Your Day

An interactive D3.js visualization for the ECS 163 final project
(Team 20). It opens with a bubble plot of social media user behavior,
then a platform radar chart, and finally shows how a rising **social
media addiction score** reshapes a typical 24-hour day, trading sleep,
work/school, and free time for more screen time.

## Description

The project follows a Martini Glass structure with three visualization
panels that guide the viewer from broad context into free exploration.

**Bubble Chart** — shows 2,000 surveyed users. X-axis is sleep disruption
level, Y-axis is mental health score, bubble size is daily usage hours,
color is interaction intensity (likes + comments + shares + DMs). Hover
any bubble for a tooltip with the raw values.

**Platform Radar Chart** — compares social media platforms across six
metrics using animated D3 polygons. Toggle platforms with the pill
buttons and each one gets a detail card with raw averages and sample size.

A companion **bar chart** shows the same hours in a simpler form, a
**focus / productivity panel** tracks how those scores shift with the
slider, and short **storytelling sections** narrate the baseline, the
rise of addictive use, and its consequences. The narrative text and the
"Preliminary Insight" framing update dynamically as the slider moves.

## Visualizations

1. **Bubble plot** — D3 scatter chart loaded from
   `social_media_user_behavior.csv`. Dot size = daily usage hours;
   color = interaction intensity; axes = sleep disruption vs. mental
   health score. Hover for tooltips.
2. **24-hour clock (donut chart)** — main D3 visualization. Each
   activity is a slice whose angle is proportional to hours. Smooth
   D3 transitions interpolate the arcs as the slider changes. The
   social-media slice color ramps from orange to red with the score.
3. **Bar chart** — secondary D3 visualization. Horizontal bars for
   each activity update with the slider so absolute hours are easy to
   compare.
4. **Focus / productivity panel** — bars for focus and productivity
   scores that interpolate with the slider (same Dataset 2 group
   means as the clock).
5. **Platform Impact Stargraph (radar chart)** — compares social media
   platforms on six aggregated metrics. Tick 2–3 platforms to **overlay
   their stars** (each gets its own color, shown in the checklist and a
   side-by-side details table); shapes animate in and out with smooth
   transitions. See the dedicated section below.

## Platform Impact Stargraph

A D3 radar/star chart that compares social media platforms using
**real aggregated values** from the student survey dataset. Tick 2–3
platforms in the checklist to overlay their stars and compare them at
once — each platform keeps a consistent color across the chart, the
checklist swatch, and the side-by-side details table. Each platform is
grouped by the respondent's `Most_Used_Platform`, and its star shape
shows six metrics:

| Axis             | Source column                  | Meaning of a higher value |
|------------------|--------------------------------|---------------------------|
| Daily Usage      | `Avg_Daily_Usage_Hours`        | more time on social media |
| Academic Impact  | `Affects_Academic_Performance` | more students report academics are affected (**% answering "Yes"**) |
| Sleep Hours      | `Sleep_Hours_Per_Night`        | more sleep (generally healthier) |
| Mental Health    | `Mental_Health_Score`          | better self-reported mental health |
| Conflicts        | `Conflicts_Over_Social_Media`  | more conflicts over social media |
| Addiction Score  | `Addicted_Score`               | higher self-reported addiction |

Relationship status (`Relationship_Status`) is **categorical**
(Single / In Relationship / Complicated), so it is **not averaged**.
Instead the chart summarizes it as the **most common status** per
platform, shown in the details panel.

### Data files

- **Raw data:** `data/raw/Students Social Media Addiction.csv`
  (705 respondents; columns include `Most_Used_Platform`,
  `Avg_Daily_Usage_Hours`, `Affects_Academic_Performance`,
  `Sleep_Hours_Per_Night`, `Mental_Health_Score`, `Relationship_Status`,
  `Conflicts_Over_Social_Media`, `Addicted_Score`).
- **Processed data:** `data/processed/platform_stargraph.json`
  (small, per-platform aggregates the radar chart loads at runtime).

### Regenerate the processed data

## Datasets

All three are from Kaggle and are synthetic. They are not included in
the repo — download each one and place it in `data/raw/` before running.

| #   | File                                  | Rows  | Download                                                                                              | Used for              |
| --- | ------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------- | --------------------- |
| 1   | `social_media_user_behavior.csv`      | 2,000 | [Kaggle ↗](https://www.kaggle.com/datasets/hamnamunir/social-media-user-behavior)                     | Bubble chart          |
| 2   | `social_media_productivity_6000.csv`  | 6,000 | [Kaggle ↗](https://www.kaggle.com/datasets/asifxzaman/social-media-addiction-vs-productivity-dataset) | Clock + quality panel |
| 3   | `Students Social Media Addiction.csv` | 705   | [Kaggle ↗](https://www.kaggle.com/datasets/aminasalamt/social-media-dataset-2025)                     | Radar chart           |

### Clock group means (from Dataset 2)

Computed from 5,880 valid rows. The clock interpolates between these
three points as you drag the slider:

This reads the raw CSV, groups by platform, computes the averages and
the "% Yes" academic-impact summary, finds the most common relationship
status, min-max normalizes each metric across platforms, and writes
`data/processed/platform_stargraph.json`. The script uses only the
Python standard library (no pandas needed).

### How the numbers are scaled (honesty note)

- **Raw averages** are kept for every metric and shown in the details
  panel and tooltips, so nothing is hidden.
- The **radar shape** uses **min-max normalization across platform
  averages**: `0` = the lowest-average platform for that metric in this
  dataset, `1` = the highest-average platform. This makes differences
  visible; it is a **relative** position, not an absolute score.
- Axis directions are **never flipped**. A `higherMeans` note states
  what a larger value represents on each axis. Higher **Sleep** and
  **Mental Health** are generally healthier; higher **Daily Usage**,
  **Academic Impact**, **Conflicts**, and **Addiction** are generally
  more concerning.

### Limitations / assumptions

- These are **associations in this dataset**, not causation. A larger
  star does **not** mean a platform *causes* worse sleep, mental health,
  or academics — only that its users *reported* those averages.
- **Academic Impact is derived**: the source column is a Yes/No field,
  so we report the **percentage answering "Yes"** rather than an
  academic score.
- **Relationship status is categorical** and was **summarized by most
  common status, not averaged.**
- Several platforms have **small sample sizes** (e.g. YouTube n=10,
  LINE/KakaoTalk/VKontakte n=12). The chart shows each platform's `n`
  and warns when `n < 30`; treat thin-sample shapes as rough.

## Datasets / Data Note

Three small Kaggle datasets are **included** in `data/raw/` (no separate
download needed):

| Dataset | File | Used by |
|---------|------|---------|
| Social Media User Behavior | `social_media_user_behavior.csv` | Bubble plot |
| Social Media Productivity | `social_media_productivity_6000.csv` | Clock, bar chart, focus panel |
| Social Media Students | `Students Social Media Addiction.csv` | Radar chart (via preprocessing) |

The **clock, bar chart, and focus panel** use **group means** from the
productivity dataset (Low / Medium / High addiction levels). The slider
interpolates between those groups (0 → Low, 5 → Medium, 10 → High).
Work/School hours = `study_hours` + a fixed 3 h baseline; Free Time
fills the remainder so the day always sums to 24 hours. Group means are
embedded in `script.js` so the clock does not load the CSV at runtime.

The **bubble plot** loads `social_media_user_behavior.csv` directly at
runtime. The **Platform Impact Stargraph** loads **real aggregated
values** computed from `Students Social Media Addiction.csv` via the
preprocessing script. See the "Platform Impact Stargraph" section above
for details.

## Installation

No build step needed.

1. Clone the repo:

```bash
git clone https://github.com/brianescutia/team20code.git
cd team20code
```

Optional: regenerate the radar JSON (already committed in the repo):

```bash
python3 scripts/process_platform_stargraph.py
```

4. D3.js v7 loads from a CDN so you need internet on first load.

## Execution

### Step 1 — Generate the radar chart data

Already included in the repo, but run this if you change the raw CSV:

```bash
python3 scripts/process_platform_stargraph.py
```

Outputs `data/processed/platform_stargraph.json`.

### Step 2 — Run the site

The bubble plot and radar chart load CSV/JSON files, so a local server
is the most reliable way to run the full demo.

```bash
python3 -m http.server 8000
```

Or right-click index.html and open live server

Open `http://localhost:8000` in your browser.

> Opening `index.html` directly won't work in most browsers because
> `d3.csv()` gets blocked by CORS when served from `file://`. Use the
> local server instead.

## Interactions

- Hover over **bubbles** in the opening chart to see usage, mental
  health, and interaction details.
- Tick 2–3 platforms in the **radar chart** checklist and compare
  overlaid stars in the details table.
- Drag the **Addiction Score** slider from 0 to 10 and watch the
  donut chart re-segment with a smooth transition.
- Notice how the **Social Media** slice grows and shifts toward red as
  the score increases.
- Watch the **bar chart** and **focus / productivity** bars update in
  sync so you can read exact hours and scores.
- Read the **dynamic narrative** under the chart — the text changes
  with low, medium, and high addiction levels.

## Project Structure

```
team20code/
├── index.html      # page layout, story sections, slider, all chart sections
├── style.css       # styling (bubble + clock + bar + radar/stargraph)
├── script.js       # D3.js bubble + clock + bar + narrative + radar stargraph
├── scripts/
│   └── process_platform_stargraph.py        # builds the radar JSON
├── data/
│   ├── raw/
│   │   ├── social_media_user_behavior.csv        # Dataset 1 (bubble plot)
│   │   ├── social_media_productivity_6000.csv    # Dataset 2 (clock means)
│   │   └── Students Social Media Addiction.csv   # Dataset 3 (radar source)
│   └── processed/
│       └── platform_stargraph.json              # generated by script above
└── README.md
```

## Known Limitations

- The 24-hour clock uses **group means** interpolated by the slider,
  not individual rows from the productivity dataset. Work/School is an
  approximation (`study_hours` + 3 h), not measured class/work time.
- Datasets 1 and 2 are synthetic Kaggle data; Dataset 3 is a student
  survey. The **Platform Impact Stargraph** uses the real survey
  dataset (see its section for that chart's specific limitations and
  honesty notes).
- Only one persona is modeled on the clock (group-average day).
  Demographic breakdowns (age, region, platform mix) are out of scope
  for this MVP.
- D3.js is loaded from a CDN, so the very first page load requires an
  internet connection.

## Built With

- [D3.js v7](https://d3js.org/)
- Plain HTML, CSS, and JavaScript — no framework or build tools
- Python 3 standard library — preprocessing script only
