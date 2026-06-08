# How Social Media Reshapes Your Day

An interactive D3.js visualization for ECS 163. Shows how social media
addiction reshapes a 24-hour day — and why the real cost is quality of
focused time, not hours of sleep.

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

**24-Hour Clock** — the main interaction. A donut chart splits the day
into Sleep, Work/School, Free Time, and Social Media. A slider from 0–10
interpolates between real group means from Dataset 2. As addiction rises,
the Social Media wedge grows red and Free Time shrinks.

**Quality Panel** — two bars that go from full green (low addiction) to
empty red (high addiction), showing Focus Score and Productivity Score.
Both are normalized to the observed data range. Productivity drops from
55.9 to 19.9 while sleep stays flat at ~6.4 hours either way.

## Visualizations

1. **Bubble chart** — D3 scatter with jitter, four visual channels:
   position, size, color. 2,000 points loaded via `d3.csv` at runtime.
2. **Radar chart** — D3 polygon with `attrTween` on the `points`
   attribute for smooth enter/exit animation. Six normalized axes.
3. **24-hour clock** — D3 donut with arc tween transitions. Slider drives
   piecewise linear interpolation between three group means.
4. **Bar chart** — same data as the clock, horizontal bars, updates in
   sync with the slider.
5. **Focus / productivity bars** — HTML bars normalized to the observed
   data range, color shifts green → red as addiction rises.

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

| Group             | Social Media (h) | Productivity | Focus | Sleep (h) |
| ----------------- | ---------------- | ------------ | ----- | --------- |
| Low (slider 0)    | 1.46             | 55.92        | 98.13 | 6.38      |
| Medium (slider 5) | 3.31             | 41.31        | 96.62 | 6.39      |
| High (slider 10)  | 6.65             | 19.89        | 88.97 | 6.39      |

## Installation

No build step needed.

1. Clone the repo:

   ```bash
   git clone <your-repo-url>
   cd team20code
   ```

2. Download the three datasets from the Kaggle links above and drop
   the CSV files into `data/raw/`.

3. You need Python 3 for the preprocessing script — no pip installs,
   just the standard library.

4. D3.js v7 loads from a CDN so you need internet on first load.

## Execution

### Step 1 — Generate the radar chart data

Already included in the repo, but run this if you change the raw CSV:

```bash
python3 scripts/process_platform_stargraph.py
```

Outputs `data/processed/platform_stargraph.json`.

### Step 2 — Run the site

```bash
python3 -m http.server 8000
```

Or right-click index.html and open live server

Open `http://localhost:8000` in your browser.

> Opening `index.html` directly won't work in most browsers because
> `d3.csv()` gets blocked by CORS when served from `file://`. Use the
> local server instead.

## Interactions

- **Bubble chart** — hover any bubble to see the tooltip with mental
  health score, sleep disruption, daily usage, and interaction score.
- **Radar chart** — click the platform pills to toggle stars on and off.
  Each platform shows a detail card with raw averages on the right.
- **Slider** — drag from 0 to 10 to animate the clock, bar chart, and
  quality panel all at once.
- **Quality bars** — both normalized to the actual data range so the
  full depletion is visible as you drag up.

## Project Structure

```
team20code/
├── index.html                               # page layout and story sections
├── style.css                                # all styling
├── script.js                                # all D3 logic
├── scripts/
│   └── process_platform_stargraph.py        # builds the radar JSON
├── data/
│   ├── raw/
│   │   ├── social_media_user_behavior.csv       # Dataset 1
│   │   ├── social_media_productivity_6000.csv   # Dataset 2
│   │   └── Students Social Media Addiction.csv  # Dataset 3
│   └── processed/
│       └── platform_stargraph.json              # generated by script above
└── README.md
```

## Known Limitations

- The clock uses group means and linear interpolation — it's a
  storytelling tool, not a statistical model.
- The bubble chart doesn't show a strong visual gradient across sleep
  disruption groups because the correlations in Dataset 1 are near zero.
  This is noted in the narrative text on the page.
- Some radar chart platforms have small sample sizes (e.g. YouTube n=10).
  The chart shows `n` per platform and flags anything under 30.
- D3.js loads from a CDN so the first load needs internet.

## Built With

- [D3.js v7](https://d3js.org/)
- Plain HTML, CSS, and JavaScript — no framework or build tools
- Python 3 standard library — preprocessing script only
