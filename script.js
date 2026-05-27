// ECS 163 Final Project
// Interactive 24-hour daily routine clock that responds to an addiction
// score. Built with D3.js v7.

// ---------- Data model ----------
// The day always totals 24 hours. Each activity is a linear function of
// the addiction score (0 = balanced day, 10 = social-media-dominated day).
// At score 0:  Sleep 8, Work 8, Free 6, Social 2  (= 24)
// At score 10: Sleep 5, Work 5, Free 2, Social 12 (= 24)
function computeRoutine(score) {
  const sleep      = 8 - 0.3 * score;
  const work       = 8 - 0.3 * score;
  const freeTime   = 6 - 0.4 * score;
  const socialMedia = 2 + 1.0 * score;
  return [
    { activity: "Sleep",        hours: sleep,       color: "#3498db" },
    { activity: "Work/School",  hours: work,        color: "#27ae60" },
    { activity: "Free Time",    hours: freeTime,    color: "#f1c40f" },
    { activity: "Social Media", hours: socialMedia, color: socialColor(score) }
  ];
}

// Social-media slice turns from soft orange to deep red as the score grows.
function socialColor(score) {
  const ramp = d3.scaleLinear()
    .domain([0, 10])
    .range(["#e67e22", "#c0392b"]);
  return ramp(score);
}

// ---------- Clock (donut) chart ----------
const clockSvg = d3.select("#clockChart");
const clockW = +clockSvg.attr("width");
const clockH = +clockSvg.attr("height");
const radius = Math.min(clockW, clockH) / 2 - 40;

const clockG = clockSvg.append("g")
  .attr("transform", `translate(${clockW / 2}, ${clockH / 2})`);

// Pie generator: hours -> angles, ordered so Sleep starts at the top.
const pie = d3.pie()
  .value(d => d.hours)
  .sort(null);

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

// X scale is fixed at 0..12 hours so bars don't jump as values change.
const xScale = d3.scaleLinear().domain([0, 12]).range([0, barInnerW]);
const yScale = d3.scaleBand().range([0, barInnerH]).padding(0.2);

barG.append("g")
  .attr("class", "axis x-axis")
  .attr("transform", `translate(0, ${barInnerH})`)
  .call(d3.axisBottom(xScale).ticks(6).tickFormat(d => d + "h"));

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
  const narrative = document.getElementById("dynamicNarrative");
  const consequence = document.getElementById("consequenceText");
  const social = data.find(d => d.activity === "Social Media").hours;
  const sleep  = data.find(d => d.activity === "Sleep").hours;

  if (score <= 2) {
    narrative.textContent =
      `At an addiction score of ${score}, the day stays balanced. ` +
      `Social media takes only about ${social.toFixed(1)} hours, ` +
      `leaving room for full sleep, work, and rest.`;
    consequence.textContent =
      "Consequences are minimal at this level. Sleep and productivity " +
      "stay near healthy norms, and social media is a small part of the day.";
  } else if (score <= 6) {
    narrative.textContent =
      `At a score of ${score}, social media has grown to about ` +
      `${social.toFixed(1)} hours a day. It is starting to crowd out ` +
      `free time and dip into the sleep budget.`;
    consequence.textContent =
      "Trade-offs become visible: less downtime, slightly reduced sleep, " +
      "and shorter focused work blocks. The change is gradual and easy " +
      "to overlook day to day.";
  } else {
    narrative.textContent =
      `At a score of ${score}, social media dominates the day at about ` +
      `${social.toFixed(1)} hours. The red slice now visibly consumes ` +
      `time that used to belong to sleep and productivity.`;
    consequence.textContent =
      `Sleep has fallen to about ${sleep.toFixed(1)} hours, well below ` +
      `recommended levels, and productive time has shrunk substantially. ` +
      `At this level, social-media use is reshaping the entire day.`;
  }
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
}

slider.addEventListener("input", e => {
  refresh(+e.target.value);
});

// Initial render at score 0.
refresh(0);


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

      // Push labels a little past the outer ring; anchor by side so they
      // don't overlap the chart.
      const labelP = pointFor(i, 1.18);
      let anchor = "middle";
      if (labelP.x > 10) anchor = "start";
      else if (labelP.x < -10) anchor = "end";
      g.append("text")
        .attr("class", "radar-axis-label")
        .attr("x", labelP.x)
        .attr("y", labelP.y)
        .attr("dy", "0.35em")
        .attr("text-anchor", anchor)
        .text(axisName);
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
      merged.select("polygon.radar-area")
        .style("fill", (d) => color(d.platform))
        .style("stroke", (d) => color(d.platform))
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

    // --- Side-by-side comparison table of RAW averages ---
    function updateDetails(selected) {
      const panel = d3.select("#starDetails");
      panel.selectAll(".details-dynamic").remove();
      const box = panel.append("div").attr("class", "details-dynamic");

      if (selected.length === 0) {
        box.append("p").attr("class", "details-hint")
          .text("Tick one or more platforms to compare their averages.");
        return;
      }

      // Honest warning if any selected platform has a thin sample.
      const thin = selected.filter((p) => p.n < 30).map((p) => `${p.platform} (n=${p.n})`);
      if (thin.length) {
        box.append("p").attr("class", "details-warning")
          .text(`Small sample: ${thin.join(", ")} — treat those shapes as rough.`);
      }

      const table = box.append("table").attr("class", "details-table");

      // Header: blank corner + a colored platform name per column.
      const head = table.append("tr");
      head.append("th").text("");
      selected.forEach((p) => {
        const th = head.append("th").attr("class", "platform-head");
        th.append("span").attr("class", "swatch").style("background", color(p.platform));
        th.append("span").text(p.platform);
      });

      // Sample-size row.
      const nRow = table.append("tr");
      nRow.append("td").attr("class", "metric-name").text("Respondents (n)");
      selected.forEach((p) => nRow.append("td").attr("class", "metric-value").text(p.n));

      // One row per axis with each platform's raw average + unit.
      axes.forEach((axisName) => {
        const row = table.append("tr");
        const unit = metricFor(selected[0], axisName).unit;
        row.append("td").attr("class", "metric-name").text(`${axisName} (${unit})`);
        selected.forEach((p) => {
          row.append("td").attr("class", "metric-value")
            .text(metricFor(p, axisName).rawValue);
        });
      });

      // Relationship status: categorical -> most common (never averaged).
      const relRow = table.append("tr");
      relRow.append("td").attr("class", "metric-name").text("Relationship (most common)");
      selected.forEach((p) => {
        relRow.append("td").attr("class", "metric-value").text(p.mostCommonRelationship);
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
      d3.select("#platformChecklist").selectAll("input").each(function (d) {
        if (this.checked) selected.push(d);
      });
      update(selected);
    }

    // Initial render: compare the two platforms with the most respondents.
    update(data.platforms.slice(0, 2));
  }
})();
