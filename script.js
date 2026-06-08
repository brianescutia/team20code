// ECS 163 Final Project
// Interactive 24-hour daily routine clock that responds to an addiction
// score. Built with D3.js v7.

// ---------- Data model ----------
// Group means computed from social_media_productivity_6000.csv (5,880 valid rows).
// Slider 0 → Low group, 5 → Medium group, 10 → High group via piecewise
// linear interpolation so mid-slider values blend smoothly between groups.
const GROUP_MEANS = {
  low:    { socialMedia: 1.46, productivity: 55.92, focus: 98.13, sleep: 6.38, study: 4.07 },
  medium: { socialMedia: 3.31, productivity: 41.31, focus: 96.62, sleep: 6.39, study: 3.98 },
  high:   { socialMedia: 6.65, productivity: 19.89, focus: 88.97, sleep: 6.39, study: 3.98 },
};

// The dataset has study_hours but not total class/work time.
// We add this constant to approximate a full daily schedule on the clock.
const WORK_SCHOOL_BASELINE = 3.0;

function interpolateBySlider(score, low, medium, high) {
  if (score <= 5) {
    const t = score / 5;
    return low + t * (medium - low);
  } else {
    const t = (score - 5) / 5;
    return medium + t * (high - medium);
  }
}

function computeRoutine(score) {
  const sleep       = interpolateBySlider(score, GROUP_MEANS.low.sleep,       GROUP_MEANS.medium.sleep,       GROUP_MEANS.high.sleep);
  const study       = interpolateBySlider(score, GROUP_MEANS.low.study,       GROUP_MEANS.medium.study,       GROUP_MEANS.high.study);
  const socialMedia = interpolateBySlider(score, GROUP_MEANS.low.socialMedia, GROUP_MEANS.medium.socialMedia, GROUP_MEANS.high.socialMedia);
  const workSchool  = study + WORK_SCHOOL_BASELINE;
  const freeTime    = Math.max(0, 24 - sleep - socialMedia - workSchool);
  return [
    { activity: "Sleep",        hours: sleep,       color: "#3498db" },
    { activity: "Work/School",  hours: workSchool,  color: "#27ae60" },
    { activity: "Free Time",    hours: freeTime,    color: "#f1c40f" },
    { activity: "Social Media", hours: socialMedia, color: socialColor(score) },
  ];
}

function computeQuality(score) {
  return {
    focus:        interpolateBySlider(score, GROUP_MEANS.low.focus,        GROUP_MEANS.medium.focus,        GROUP_MEANS.high.focus),
    productivity: interpolateBySlider(score, GROUP_MEANS.low.productivity, GROUP_MEANS.medium.productivity, GROUP_MEANS.high.productivity),
  };
}

// Social-media slice turns from soft orange to deep red as the score grows.
// Ramp defined once so it is not recreated on every slider drag event.
const _socialRamp = d3.scaleLinear().domain([0, 10]).range(["#e67e22", "#c0392b"]);
function socialColor(score) { return _socialRamp(score); }

// ---------- Clock (donut) chart ----------
const clockSvg = d3.select("#clockChart");
const clockW = +clockSvg.attr("width");
const clockH = +clockSvg.attr("height");
const radius = Math.min(clockW, clockH) / 2 - 40;

const clockG = clockSvg.append("g")
  .attr("transform", `translate(${clockW / 2}, ${clockH / 2})`);

// Pie generator: hours -> angles. startAngle puts Sleep at 12 o'clock.
const pie = d3.pie()
  .value(d => d.hours)
  .sort(null)
  .startAngle(-Math.PI / 2);

const arc = d3.arc()
  .innerRadius(radius * 0.55)
  .outerRadius(radius);

// Larger arc used to position labels just outside each slice.
const labelArc = d3.arc()
  .innerRadius(radius + 14)
  .outerRadius(radius + 14);

// Center text: total hours in the day, always 24.
clockG.append("text")
  .attr("class", "center-total")
  .attr("text-anchor", "middle")
  .attr("dy", "-0.2em")
  .style("font-size", "26px")
  .style("font-weight", "bold")
  .style("fill", "#2c3e50")
  .text("24h");

clockG.append("text")
  .attr("text-anchor", "middle")
  .attr("dy", "1.2em")
  .style("font-size", "12px")
  .style("fill", "#666")
  .text("in a day");

// Update the donut chart with a smooth transition.
function updateClock(data) {
  const arcs = pie(data);

  // SLICES
  const slices = clockG.selectAll("path.slice").data(arcs, d => d.data.activity);

  slices.enter()
    .append("path")
    .attr("class", "slice")
    .attr("stroke", "#fff")
    .attr("stroke-width", 2)
    .attr("fill", d => d.data.color)
    .each(function (d) { this._current = d; })
    .merge(slices)
    .transition().duration(600)
    .attrTween("d", function (d) {
      // Interpolate from previous angles to new angles for smooth motion.
      const interp = d3.interpolate(this._current, d);
      this._current = interp(1);
      return t => arc(interp(t));
    })
    .attr("fill", d => d.data.color);

  // OUTER LABELS: "Activity (Xh)"
  const labels = clockG.selectAll("text.outer-label").data(arcs, d => d.data.activity);

  labels.enter()
    .append("text")
    .attr("class", "outer-label")
    .attr("text-anchor", "middle")
    .merge(labels)
    .transition().duration(600)
    .attr("transform", d => `translate(${labelArc.centroid(d)})`)
    .text(d => `${d.data.activity} (${d.data.hours.toFixed(1)}h)`);
}

// ---------- Bar chart ----------
const barSvg = d3.select("#barChart");
const barW = +barSvg.attr("width");
const barH = +barSvg.attr("height");
const barMargin = { top: 20, right: 20, bottom: 40, left: 90 };
const barInnerW = barW - barMargin.left - barMargin.right;
const barInnerH = barH - barMargin.top - barMargin.bottom;

const barG = barSvg.append("g")
  .attr("transform", `translate(${barMargin.left}, ${barMargin.top})`);

// X scale fixed at 0..10 hours — max real value is ~9.1h (free time at low addiction).
const xScale = d3.scaleLinear().domain([0, 10]).range([0, barInnerW]);
const yScale = d3.scaleBand().range([0, barInnerH]).padding(0.2);

barG.append("g")
  .attr("class", "axis x-axis")
  .attr("transform", `translate(0, ${barInnerH})`)
  .call(d3.axisBottom(xScale).ticks(5).tickFormat(d => d + "h"));

barG.append("text")
  .attr("class", "axis-label")
  .attr("x", barInnerW / 2)
  .attr("y", barInnerH + 36)
  .attr("text-anchor", "middle")
  .text("Hours per Day");

barG.append("g")
  .attr("class", "axis y-axis");

function updateBar(data) {
  yScale.domain(data.map(d => d.activity));
  barG.select(".y-axis").call(d3.axisLeft(yScale));

  // BARS
  const bars = barG.selectAll("rect.bar").data(data, d => d.activity);

  bars.enter()
    .append("rect")
    .attr("class", "bar")
    .attr("x", 0)
    .attr("y", d => yScale(d.activity))
    .attr("height", yScale.bandwidth())
    .attr("width", 0)
    .attr("fill", d => d.color)
    .merge(bars)
    .transition().duration(600)
    .attr("y", d => yScale(d.activity))
    .attr("height", yScale.bandwidth())
    .attr("width", d => xScale(d.hours))
    .attr("fill", d => d.color);

  // VALUE LABELS at end of bar
  const valueLabels = barG.selectAll("text.bar-label").data(data, d => d.activity);

  valueLabels.enter()
    .append("text")
    .attr("class", "bar-label")
    .attr("y", d => yScale(d.activity) + yScale.bandwidth() / 2 + 4)
    .merge(valueLabels)
    .transition().duration(600)
    .attr("x", d => xScale(d.hours) + 6)
    .attr("y", d => yScale(d.activity) + yScale.bandwidth() / 2 + 4)
    .text(d => d.hours.toFixed(1) + "h");
}

// ---------- Storytelling text ----------
// Updates the dynamic narrative and consequence paragraphs based on score.
function updateNarrative(score, data) {
  const narrative   = document.getElementById("dynamicNarrative");
  const consequence = document.getElementById("consequenceText");
  const social      = data.find(d => d.activity === "Social Media").hours;
  const quality     = computeQuality(score);

  if (score <= 2) {
    narrative.textContent =
      `At an addiction score of ${score}, the day stays balanced. ` +
      `Social media takes only about ${social.toFixed(1)} hours, ` +
      `and focus remains near its peak.`;
    consequence.textContent =
      "Consequences are minimal at this level. Sleep and study time " +
      "stay near dataset averages, and the quality of focused time is high.";
  } else if (score <= 6) {
    narrative.textContent =
      `At a score of ${score}, social media has grown to about ` +
      `${social.toFixed(1)} hours a day. Free time shrinks and focus ` +
      `starts to dip — the clearest early cost.`;
    consequence.textContent =
      `Focus has dropped to ${quality.focus.toFixed(1)}/100 and productivity ` +
      `to ${quality.productivity.toFixed(1)}/100. Sleep and study hours stay ` +
      `roughly the same, but the quality of those hours is declining.`;
  } else {
    narrative.textContent =
      `At a score of ${score}, social media dominates the day at about ` +
      `${social.toFixed(1)} hours. The red slice has taken over a large ` +
      `share of waking time.`;
    consequence.textContent =
      `Focus has fallen to ${quality.focus.toFixed(1)}/100 and productivity ` +
      `to ${quality.productivity.toFixed(1)}/100 — the strongest signals in ` +
      `the dataset. Sleep hours stay flat on average, but the quality of ` +
      `focused waking time has dropped substantially.`;
  }
}

// ---------- Focus / productivity quality panel ----------
// fillPct: 1.0 = best observed focus (Low group), 0.0 = worst (High group).
// Bar depletes green → red as addiction rises.
function buildFocusBar(fillPct) {
  const container = document.getElementById("focusBarInner");
  container.innerHTML = "";

  const track = document.createElement("div");
  track.className = "focus-track";

  const fill = document.createElement("div");
  fill.className = "focus-fill";
  fill.style.width      = (fillPct * 100) + "%";
  fill.style.background = _qualityColor(fillPct);
  track.appendChild(fill);
  container.appendChild(track);
}

// Color ramp: 0 = worst (red), 1 = best (green). Defined once outside updateQuality.
const _qualityColor = d3.scaleLinear().domain([0, 1]).range(["#c0392b", "#27ae60"]);

function updateQuality(score) {
  const q = computeQuality(score);

  // ---------- Focus ----------
  document.getElementById("focusValue").textContent = q.focus.toFixed(1) + " / 100";

  // Normalize to observed range: 1.0 = Low group (best), 0.0 = High group (worst).
  // This makes the bar fully depleted at max addiction and fully filled at min.
  const focusPct = Math.max(0, Math.min(1,
    (q.focus - GROUP_MEANS.high.focus) / (GROUP_MEANS.low.focus - GROUP_MEANS.high.focus)
  ));
  buildFocusBar(focusPct);

  // ---------- Productivity ----------
  document.getElementById("productivityValue").textContent = q.productivity.toFixed(1) + " / 100";

  const prodPct = Math.max(0, Math.min(1,
    (q.productivity - GROUP_MEANS.high.productivity) /
    (GROUP_MEANS.low.productivity - GROUP_MEANS.high.productivity)
  ));
  document.getElementById("productivityBarInner").style.width      = (prodPct * 100) + "%";
  document.getElementById("productivityBarInner").style.background = _qualityColor(prodPct);
}

// ---------- Slider wiring ----------
const slider = document.getElementById("addictionSlider");
const valueLabel = document.getElementById("addictionValue");

function refresh(score) {
  const data = computeRoutine(score);
  valueLabel.textContent = score;
  updateClock(data);
  updateBar(data);
  updateNarrative(score, data);
  updateQuality(score);
}

slider.addEventListener("input", e => {
  refresh(+e.target.value);
});

// Initial render at score 0.
refresh(0);


// =====================================================================
// BUBBLE PLOT: "Unhealthy" Social Media Usage  — Dataset 1
// X: sleep disruption level (ordinal, jittered to reduce overplotting)
// Y: self_reported_mental_health_score
// Dot size: daily_usage_hours
// Dot color: interaction score (likes + comments + shares + DMs + posts/day)
// =====================================================================
(function buildBubblePlot() {
  const svg    = d3.select("#bubbleChart");
  const W      = +svg.attr("width");
  const H      = +svg.attr("height");
  const margin = { top: 30, right: 120, bottom: 60, left: 60 };
  const innerW = W - margin.left - margin.right;
  const innerH = H - margin.top  - margin.bottom;

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  // Ordered from least to most disruptive so the x-axis reads left → right.
  const DISRUPTION_ORDER = ["No impact", "Mild impact", "Moderate impact", "Severe impact"];

  const tooltip = d3.select("body").append("div").attr("class", "bubble-tooltip");

  d3.csv("data/raw/social_media_user_behavior.csv").then(raw => {
    // Parse columns and compute a composite interaction score.
    const data = raw.map(d => ({
      sleepDisruption: d.sleep_disruption.trim(),
      mentalHealth:    +d.self_reported_mental_health_score,
      dailyUsage:      +d.daily_usage_hours,
      // Sum of engagement actions per day (posts_per_week converted to per-day).
      interactionRaw:  +d.likes_given_per_day + +d.comments_per_day +
                       +d.shares_per_day      + +d.dms_sent_per_day +
                       +d.posts_per_week / 7,
    })).filter(d =>
      DISRUPTION_ORDER.includes(d.sleepDisruption) &&
      !isNaN(d.mentalHealth) && !isNaN(d.dailyUsage)
    );

    // Normalize interaction score to 0..1 for the color scale.
    const [iMin, iMax] = d3.extent(data, d => d.interactionRaw);
    data.forEach(d => {
      d.interactionScore = (d.interactionRaw - iMin) / (iMax - iMin);
    });

    // ---------- Scales ----------
    const xScale = d3.scaleBand()
      .domain(DISRUPTION_ORDER)
      .range([0, innerW])
      .padding(0.2);

    const yScale = d3.scaleLinear()
      .domain([0, 10])
      .range([innerH, 0]);

    // Square-root scale keeps bubble area proportional to hours.
    const rScale = d3.scaleSqrt()
      .domain(d3.extent(data, d => d.dailyUsage))
      .range([3, 11]);

    // Yellow → orange → red sequential scale for interaction intensity.
    const colorScale = d3.scaleSequential(d3.interpolateYlOrRd).domain([0, 1]);

    // ---------- Axes ----------
    g.append("g")
      .attr("class", "axis x-axis")
      .attr("transform", `translate(0,${innerH})`)
      .call(d3.axisBottom(xScale));

    g.append("g")
      .attr("class", "axis y-axis")
      .call(d3.axisLeft(yScale).ticks(6));

    g.append("text")
      .attr("class", "axis-label")
      .attr("x", innerW / 2)
      .attr("y", innerH + 50)
      .attr("text-anchor", "middle")
      .text("Sleep Disruption Level");

    g.append("text")
      .attr("class", "axis-label")
      .attr("transform", "rotate(-90)")
      .attr("x", -innerH / 2)
      .attr("y", -45)
      .attr("text-anchor", "middle")
      .text("Mental Health Score");

    // ---------- Jitter ----------
    // Deterministic per-datum jitter so positions don't change on re-render.
    const jitter = xScale.bandwidth() * 0.38;
    data.forEach((d, i) => {
      d._jitter = ((i * 9301 + 49297) % 233280 / 233280 - 0.5) * 2 * jitter;
    });

    // ---------- Bubbles ----------
    g.selectAll("circle.bubble")
      .data(data)
      .enter()
      .append("circle")
      .attr("class", "bubble")
      .attr("cx", d => xScale(d.sleepDisruption) + xScale.bandwidth() / 2 + d._jitter)
      .attr("cy", d => yScale(d.mentalHealth))
      .attr("r",  d => rScale(d.dailyUsage))
      .attr("fill",   d => colorScale(d.interactionScore))
      .attr("opacity", 0.65)
      .attr("stroke", "#fff")
      .attr("stroke-width", 0.5)
      .on("mousemove", function (event, d) {
        tooltip
          .style("opacity", 1)
          .style("left", event.pageX + 12 + "px")
          .style("top",  event.pageY - 10 + "px")
          .html(
            `Mental Health: <strong>${d.mentalHealth}</strong><br/>` +
            `Sleep Disruption: <strong>${d.sleepDisruption}</strong><br/>` +
            `Daily Usage: <strong>${d.dailyUsage.toFixed(1)}h</strong><br/>` +
            `Interaction Score: <strong>${(d.interactionScore * 100).toFixed(0)}/100</strong>`
          );
      })
      .on("mouseleave", () => tooltip.style("opacity", 0));

    // ---------- Color legend (interaction score) ----------
    const legendX = innerW + 20;

    const defs = svg.append("defs");
    const grad = defs.append("linearGradient")
      .attr("id", "interactionGradient")
      .attr("x1", "0%").attr("y1", "100%")
      .attr("x2", "0%").attr("y2", "0%");
    grad.selectAll("stop")
      .data(d3.range(0, 1.01, 0.1))
      .enter().append("stop")
      .attr("offset", d => d * 100 + "%")
      .attr("stop-color", d => colorScale(d));

    const colorLg = g.append("g").attr("transform", `translate(${legendX}, 10)`);
    colorLg.append("rect").attr("width", 12).attr("height", 80)
      .style("fill", "url(#interactionGradient)");
    colorLg.append("text").attr("x", 16).attr("y", 8)
      .attr("font-size", "10px").text("High");
    colorLg.append("text").attr("x", 16).attr("y", 80)
      .attr("font-size", "10px").text("Low");
    colorLg.append("text").attr("x", 6).attr("y", -6)
      .attr("text-anchor", "middle").attr("font-size", "10px").text("Interaction");

    // ---------- Size legend (daily usage hours) ----------
    const sizeLg = g.append("g").attr("transform", `translate(${legendX + 6}, 120)`);
    sizeLg.append("text").attr("x", 0).attr("y", -8)
      .attr("text-anchor", "middle").attr("font-size", "10px").text("Usage (h)");
    [2, 6, 10].forEach((h, i) => {
      const r = rScale(h);
      sizeLg.append("circle")
        .attr("cy", i * 28 + r)
        .attr("r", r)
        .attr("fill", "#aaa").attr("opacity", 0.7).attr("stroke", "#fff");
      sizeLg.append("text")
        .attr("x", 16).attr("y", i * 28 + r + 4)
        .attr("font-size", "9px").text(h + "h");
    });

  }).catch(err => {
    g.append("text")
      .attr("text-anchor", "middle")
      .attr("x", innerW / 2).attr("y", innerH / 2)
      .attr("fill", "#c0392b").attr("font-size", "13px")
      .text("Could not load bubble chart data.");
    console.error("Bubble chart:", err);
  });
})();

// =====================================================================
// PLATFORM IMPACT STARGRAPH (radar chart)  — added by Brian
// Loads data/processed/platform_stargraph.json and draws one radar
// shape per platform. Wrapped in an IIFE so its variables never
// collide with the clock chart's globals above.
// =====================================================================
(function buildStargraph() {
  const starSvg = d3.select("#starChart");
  const W = +starSvg.attr("width");
  const H = +starSvg.attr("height");
  const cx = W / 2;
  const cy = H / 2;
  const R = Math.min(W, H) / 2 - 70;   // leave room for axis labels
  const LEVELS = 5;                    // concentric grid rings

  // Layer that holds the radar, centered.
  const g = starSvg.append("g").attr("transform", `translate(${cx}, ${cy})`);

  // One shared tooltip for the vertex hovers.
  const tooltip = d3.select("body").append("div").attr("class", "radar-tooltip");

  // The axis order is defined by the data file (meta.axisOrder); we read it
  // once the JSON loads so the chart and the data can never drift apart.
  d3.json("data/processed/platform_stargraph.json")
    .then(render)
    .catch((err) => {
      // Friendly message if the processed JSON has not been generated yet.
      g.append("text")
        .attr("text-anchor", "middle")
        .attr("fill", "#c0392b")
        .style("font-size", "13px")
        .text("Stargraph data not loaded.");
      g.append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "1.4em")
        .attr("fill", "#888")
        .style("font-size", "11px")
        .text("Run: python3 scripts/process_platform_stargraph.py");
      console.error("Could not load platform_stargraph.json:", err);
    });

  function render(data) {
    const axes = data.meta.axisOrder;            // e.g. ["Daily Usage", ...]
    const numAxes = axes.length;
    const angleSlice = (2 * Math.PI) / numAxes;

    // A stable color per platform so the chart, checklist swatches, and the
    // details table all agree (acts as the legend).
    const color = d3.scaleOrdinal()
      .domain(data.platforms.map((p) => p.platform))
      .range(d3.schemePaired);

    // Angle for axis i, starting at the top (12 o'clock) and going clockwise.
    const angleFor = (i) => -Math.PI / 2 + i * angleSlice;
    // Convert (axis index, 0..1 value) into an {x, y} point.
    const pointFor = (i, value) => ({
      x: Math.cos(angleFor(i)) * R * value,
      y: Math.sin(angleFor(i)) * R * value,
    });
    // Look up the metric object for an axis within a platform record.
    const metricFor = (platform, axisName) =>
      platform.metrics.find((m) => m.name === axisName);
    // Points string for a platform's star (or collapsed at center if null).
    const pointsFor = (platform) =>
      axes.map((a, i) => {
        const v = platform ? metricFor(platform, a).normalizedValue : 0;
        const p = pointFor(i, v);
        return `${p.x},${p.y}`;
      }).join(" ");

    // ---- Static background: concentric grid rings ----
    for (let lvl = 1; lvl <= LEVELS; lvl++) {
      const r = (lvl / LEVELS);
      const ringPoints = axes
        .map((_, i) => {
          const p = pointFor(i, r);
          return `${p.x},${p.y}`;
        })
        .join(" ");
      g.append("polygon").attr("class", "radar-grid").attr("points", ringPoints);
    }

    // ---- Static background: axis spokes + labels ----
    axes.forEach((axisName, i) => {
      const end = pointFor(i, 1);
      g.append("line")
        .attr("class", "radar-axis-line")
        .attr("x1", 0).attr("y1", 0)
        .attr("x2", end.x).attr("y2", end.y);

      // Push labels past the outer ring; anchor by side so they don't
      // overlap the chart. Split two-word labels onto two lines so long
      // names don't get clipped at the SVG edge.
      const labelP = pointFor(i, 1.26);
      let anchor = "middle";
      if (labelP.x > 10) anchor = "start";
      else if (labelP.x < -10) anchor = "end";

      const words = axisName.split(" ");
      const labelEl = g.append("text")
        .attr("class", "radar-axis-label")
        .attr("x", labelP.x)
        .attr("y", labelP.y)
        .attr("text-anchor", anchor);
      if (words.length === 1) {
        labelEl.attr("dy", "0.35em").text(axisName);
      } else {
        labelEl.append("tspan").attr("x", labelP.x).attr("dy", "-0.4em").text(words[0]);
        labelEl.append("tspan").attr("x", labelP.x).attr("dy", "1.2em").text(words.slice(1).join(" "));
      }
    });

    // Layer that holds one <g> per selected platform (drawn above the grid).
    const seriesLayer = g.append("g").attr("class", "radar-series-layer");

    // --- Update the overlaid stars for a list of selected platforms ---
    function update(selected) {
      // One group per platform, keyed by name so add/remove animates cleanly.
      const series = seriesLayer.selectAll("g.radar-series")
        .data(selected, (d) => d.platform);

      // EXIT: collapse the leaving star to the center, then remove.
      const exiting = series.exit();
      exiting.select("polygon")
        .transition().duration(500)
        .attr("points", pointsFor(null));
      exiting.selectAll("circle")
        .transition().duration(500)
        .attr("cx", 0).attr("cy", 0);
      exiting.transition().delay(500).remove();

      // ENTER: a group with a polygon that starts collapsed at the center.
      const enter = series.enter().append("g").attr("class", "radar-series");
      enter.append("polygon")
        .attr("class", "radar-area")
        .attr("points", pointsFor(null))
        .each(function (d) { this._current = axes.map(() => 0); });

      const merged = enter.merge(series);

      // POLYGON: color it for this platform and tween toward its values.
      // Fill opacity scales down as more platforms overlap so shapes stay readable.
      const fillOpacity = selected.length <= 2 ? 0.18 : selected.length <= 4 ? 0.12 : 0.07;
      merged.select("polygon.radar-area")
        .style("fill", (d) => color(d.platform))
        .style("stroke", (d) => color(d.platform))
        .style("fill-opacity", fillOpacity)
        .transition().duration(700)
        .attrTween("points", function (d) {
          const prev = this._current || axes.map(() => 0);
          const target = axes.map((a) => metricFor(d, a).normalizedValue);
          this._current = target;
          const interp = target.map((t, i) => d3.interpolate(prev[i], t));
          return (t) =>
            axes.map((_, i) => {
              const p = pointFor(i, interp[i](t));
              return `${p.x},${p.y}`;
            }).join(" ");
        });

      // VERTICES: one dot per axis, hover shows the RAW value for THIS platform.
      const verts = merged.selectAll("circle.radar-vertex")
        .data((d) => axes.map((a, i) => ({
          i,
          metric: metricFor(d, a),
          platform: d.platform,
        })), (d) => d.metric.name);

      verts.enter()
        .append("circle")
        .attr("class", "radar-vertex")
        .attr("r", 4)
        .attr("cx", 0).attr("cy", 0)
        .style("fill", (d) => color(d.platform))
        .on("mousemove", function (event, d) {
          const m = d.metric;
          tooltip
            .style("opacity", 1)
            .style("left", event.pageX + 12 + "px")
            .style("top", event.pageY - 10 + "px")
            .html(
              `<strong>${d.platform}</strong> &mdash; ${m.name}<br/>` +
              `Average: ${m.rawValue} ${m.unit}<br/>` +
              `<em>Higher = ${m.higherMeans}</em>`
            );
        })
        .on("mouseleave", () => tooltip.style("opacity", 0))
        .merge(verts)
        .style("fill", (d) => color(d.platform))
        .transition().duration(700)
        .attr("cx", (d) => pointFor(d.i, d.metric.normalizedValue).x)
        .attr("cy", (d) => pointFor(d.i, d.metric.normalizedValue).y);

      verts.exit().remove();

      updateDetails(selected);
    }

    // --- One card per selected platform stacked vertically ---
    // Vertical cards never overflow sideways regardless of how many platforms are selected.
    function updateDetails(selected) {
      const panel = d3.select("#starDetails");
      panel.selectAll(".details-dynamic").remove();
      const box = panel.append("div").attr("class", "details-dynamic");

      if (selected.length === 0) {
        box.append("p").attr("class", "details-hint")
          .text("Tick one or more platforms to compare their averages.");
        return;
      }

      selected.forEach((p) => {
        const card = box.append("div").attr("class", "platform-card");

        // Card header: color swatch + name + sample size.
        const hdr = card.append("div").attr("class", "platform-card-header");
        hdr.append("span").attr("class", "swatch")
          .style("background", color(p.platform));
        hdr.append("strong").text(p.platform);
        hdr.append("span").attr("class", "platform-card-n").text(` n = ${p.n}`);

        // Small sample warning inline under the header.
        if (p.n < 30) {
          card.append("p").attr("class", "details-warning card-warning")
            .text("Small sample — treat this shape as rough.");
        }

        // One row per axis.
        const grid = card.append("div").attr("class", "platform-card-metrics");
        axes.forEach((axisName) => {
          const m = metricFor(p, axisName);
          const row = grid.append("div").attr("class", "card-metric-row");
          row.append("span").attr("class", "card-metric-name").text(axisName);
          row.append("span").attr("class", "card-metric-value")
            .text(`${m.rawValue} ${m.unit}`);
        });

        // Relationship status row.
        const relRow = grid.append("div").attr("class", "card-metric-row");
        relRow.append("span").attr("class", "card-metric-name").text("Relationship");
        relRow.append("span").attr("class", "card-metric-value")
          .text(p.mostCommonRelationship);
      });
    }

    // ---- Build the platform checklist (doubles as the legend) ----
    const items = d3.select("#platformChecklist").selectAll(".platform-item")
      .data(data.platforms)
      .enter()
      .append("label")
      .attr("class", "platform-item");

    items.append("input")
      .attr("type", "checkbox")
      .attr("value", (d) => d.platform)
      .property("checked", (d, i) => i < 2)   // default: top 2 platforms ticked
      .on("change", onChange);
    items.append("span").attr("class", "swatch").style("background", (d) => color(d.platform));
    items.append("span").text((d) => `${d.platform} (n=${d.n})`);

    function onChange() {
      const selected = [];
      d3.select("#platformChecklist").selectAll("input").each(function(d) {
        if (this.checked) selected.push(d);
      });
      update(selected);
    }

    // Initial render: compare the two platforms with the most respondents.
    update(data.platforms.slice(0, 2));
  }
})();
