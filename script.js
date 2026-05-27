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
