// Plan 022 (K7): the charts are ours. The models are not edited for them.
// Unit ER1 wrote the two interfaces; unit ER8 restyled the drawing and split the
// file into a plain-data STORE and a renderer that reads only the store.
//
// Upstream's pages drew bar charts with Google Charts (a loader fetched from another host at run
// time, not redistributable, not usable offline) and line graphs with LabGrapher (bundled in
// vendor.js, but it needs d3 from a CDN). This classic script, loaded right after js/vendor.js
// and before any model, presents the two small interfaces the models call (measured by grep over
// interactives/models/*.coffee at the pin) and draws them as SVG:
//
//   google.load(...), google.setOnLoadCallback(cb)
//   new google.visualization.DataTable(): addColumn(type, label) | addColumn({type, label, role}),
//     addRows(rows), addRow(row), setValue(row, col, value), getValue, getNumberOfRows,
//     getNumberOfColumns, getColumnLabel, getColumnType, getColumnRole
//   new google.visualization.ColumnChart(element).draw(dataTable, options)
//     options read: title, width, height, hAxis.title, vAxis.{title, minValue, maxValue,
//     gridlines.count}
//   LabGrapher(selector, options) -> {addSamples(values), reset()}
//     options read: title, xlabel, ylabel, xmin, xmax, ymin, ymax, xTickCount, yTickCount,
//     sampleInterval
//
// What is NOT read, on purpose: the colours a model passes (a `style` role column, `colors`,
// `dataColors`) and `legend`. Colours come from the series tokens (`--er-series-<name>`, in
// charts-tokens.css), chosen by MAPPING below; this
// file holds no colour literal. A legend is always drawn (plan 022, ER8's Done-when).
//
// THE PARTS
//   SERIES   the decided series names (plan 022, ER4) with the label a legend shows.
//   MAPPING  incarnation id -> chart element id -> which named series that chart draws.
//   STORE    plain data: everything each chart holds. `ErCharts.snapshot()` returns a deep copy.
//   render   drawBars / drawLines: SVG from one store entry, nothing else.
//
// Marks kept from ER1 (its tests pass unedited): every bar is a `rect.er-bar` with `data-row`,
// `data-series` (the series' index) and `data-value` (the value the model set); every line is a
// `polyline.er-line` with `data-series`. Added here: `data-series-name`, `data-token`, the
// legend (`g.er-legend-entry`), and `style="fill|stroke: var(<token>)"`.
(function (window, document) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  // ---- the series (plan 022, ER4 "Series (decided)") -------------------------------------
  // `label` is what a line chart's legend shows (LabGrapher was never given series names;
  // upstream's own page legend says "Grass", "Rabbits", "Hawks", "Foxes"). A bar chart's legend
  // shows the column label the model passed instead, or the row's category for per-row series.
  var SERIES = {
    "plants": { label: "Plants" },
    "rabbits": { label: "Rabbits" },
    "white-rabbits": { label: "White rabbits" },
    "brown-rabbits": { label: "Brown rabbits" },
    "hawks": { label: "Hawks" },
    "foxes": { label: "Foxes" },
    "grass": { label: "Grass" },
    "flowers-by-leaf-size": { label: "Flowers" },
    "flowers-by-root-size": { label: "Flowers" },
    "by-size-top": { label: "Plants" },
    "by-size-bottom": { label: "Plants" }
  };

  function tokenOf(name) {
    return "--er-series-" + name;
  }

  // ---- which series each incarnation's chart draws -------------------------------------------
  // Worked out from the models' own calls at the pin (interactives/models/*.coffee) and recorded
  // in fixtures/evolution-readiness/chart-options.json; charts.test.ts holds this table to both.
  //   series: one name per number column (bar charts, in column order) or per sample position
  //           (line charts, the order of the array the model gives addSamples).
  //   bars:   only where each ROW of a one-series bar chart is its own kind of organism: one
  //           entry per row, {name[, token][, tone]}. Its colour is the row's, and the legend
  //           lists the rows.
  //   region: the half of the field a dam chart counts.
  var LEAF = { chart: { series: ["flowers-by-leaf-size"] } };
  var ROOT = { chart: { series: ["flowers-by-root-size"] } };
  var DAM_BOTH = {
    chart1: { region: "top", series: ["rabbits", "grass"] },
    chart2: { region: "bottom", series: ["rabbits", "grass"] }
  };
  var MAPPING = {
    "five-sunlight-three-plants-graph": LEAF,
    "five-water-three-plants": ROOT,
    "field-three-plants-breed-true": LEAF,
    "field-one-plant-variation": LEAF,
    "field-water-one-plant-variation": ROOT,
    "rabbit-controllable": { graph: { series: ["plants"] } },
    "rabbit-controllable-multi": { graph: { series: ["plants"] } },
    "hawk-controllable": { graph: { series: ["white-rabbits", "brown-rabbits"] } },
    "hawk-rabbit-evolution": { graph: { series: ["white-rabbits", "brown-rabbits"] } },
    "mountain-sunlight-variation": LEAF,
    "mountain-sunlight-variation-chart": LEAF,
    "grass-variation": { chart: { series: ["grass"] } },
    "dam-plants-rabbits": DAM_BOTH,
    "dam-plants-rabbits-reverse": DAM_BOTH,
    "super-model-foxes-open": { graph: { series: ["grass", "rabbits", "hawks", "foxes"] } },
    "super-model-no-foxes": { graph: { series: ["grass", "rabbits", "hawks"] } },
    "dam-plants": {
      chart1: { region: "top", series: ["by-size-top"] },
      chart2: { region: "bottom", series: ["by-size-bottom"] }
    },
    "hawk-rabbit-snow": {
      chart1: { series: ["rabbits"], bars: [{ name: "brown-rabbits" }, { name: "white-rabbits" }] }
    },
    // K13: upstream's table holds fixed numbers (2, 5, 14) and its step handler never changes
    // them; this file draws whatever the table holds, so the chart stays as upstream has it.
    // "Sandy" is no decided series: it is named `rabbits` and drawn as the brown token's light
    // tone (charts.css), so it reads as a pale brown.
    "hawk-rabbit-brown": {
      chart1: {
        series: ["rabbits"],
        bars: [
          { name: "brown-rabbits" },
          { name: "rabbits", token: tokenOf("brown-rabbits"), tone: "light" },
          { name: "white-rabbits" }
        ]
      }
    }
  };

  // A chart no table above names (a test, a page not yet mapped) still needs a colour per series.
  var UNMAPPED = ["plants", "rabbits", "hawks", "foxes"].map(tokenOf);

  // ---- the store -------------------------------------------------------------------------------
  // Plain data only (numbers, strings, null, arrays, objects): `structuredClone` round-trips it.
  //
  //   STORE = { format: "er-charts/1", model: <incarnation id | null>, charts: [entry, …] }
  //
  //   entry (bars) = { id, kind: "bars", region: "top"|"bottom"|null, title, xTitle, yTitle,
  //                    width, height,
  //                    axis: { y: { min, max, lines } },           // what the model asked for
  //                    categories: [<row label>, …],
  //                    series: [ { name, label, token, values: [<per row>, …],
  //                                bars: null | [ { name, label, token, tone }, … ] } ] }
  //   entry (line) = { id, kind: "line", region: null, title, xTitle, yTitle, width, height,
  //                    axis: { x: { min, max, ticks, interval }, y: { min, max, ticks } },
  //                    series: [ { name, label, token, values: [<per sample>, …], bars: null } ] }
  //
  //   id     the chart element's id (`chart`, `chart1`, `chart2`, `graph`)
  //   name   one of SERIES' keys, or null for a chart MAPPING does not name
  //   token  the custom property the mark is painted with, "--er-series-<…>"
  //   tone   "full" | "light"
  //   values a bar chart's are the model's own (number or null); a line's sample i is at
  //          x = axis.x.min + i * axis.x.interval
  var STORE = { format: "er-charts/1", model: null, charts: [] };
  var anonymous = 0;

  function currentModel() {
    if (!STORE.model && window.ErShell && window.ErShell.model) STORE.model = window.ErShell.model;
    return STORE.model;
  }

  function mappingFor(id) {
    var model = currentModel();
    var charts = model && MAPPING[model];
    return (charts && charts[id]) || null;
  }

  function entryFor(el) {
    var id = el && el.id ? el.id : null;
    if (!id) {
      if (el && !el.__erChartId) el.__erChartId = "chart-" + (++anonymous);
      id = el ? el.__erChartId : "chart-" + (++anonymous);
    }
    for (var i = 0; i < STORE.charts.length; i++) {
      if (STORE.charts[i].id === id) return STORE.charts[i];
    }
    var entry = { id: id };
    STORE.charts.push(entry);
    return entry;
  }

  function seriesRecord(map, index, ownLabel) {
    var name = map && map.series && map.series[index] ? map.series[index] : null;
    return {
      name: name,
      label: ownLabel || (name && SERIES[name] ? SERIES[name].label : "Series " + (index + 1)),
      token: name ? tokenOf(name) : UNMAPPED[index % UNMAPPED.length],
      values: [],
      bars: null
    };
  }

  function snapshot() {
    currentModel();
    return JSON.parse(JSON.stringify(STORE));
  }

  // ---- small helpers ---------------------------------------------------------------------------

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function num(v, fallback) {
    return typeof v === "number" && isFinite(v) ? v : fallback;
  }

  function round(v) {
    return Math.round(v * 100) / 100;
  }

  // Where a 1 px rule is drawn: on the half pixel, so it stays one sharp pixel wide.
  function crisp(v) {
    return Math.floor(v) + 0.5;
  }

  // A step of 1, 2 or 5 times a power of ten, at least `raw`.
  function niceStep(raw) {
    if (!(raw > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var m = raw / p;
    return (m <= 1.0000001 ? 1 : m <= 2.0000001 ? 2 : m <= 5.0000001 ? 5 : 10) * p;
  }

  // Tick values: the multiples of a nice step inside [lo, hi], about `want` of them. Counts of
  // organisms are whole numbers, so `whole` keeps the step at 1 or more.
  function tickValues(lo, hi, want, whole) {
    var step = niceStep((hi - lo) / Math.max(1, want));
    if (whole && step < 1) step = 1;
    var out = [];
    var first = Math.ceil(lo / step - 1e-9);
    for (var k = first; k * step <= hi + step * 1e-6 && out.length < 200; k++) out.push(k * step);
    return { step: step, values: out };
  }

  function tickLabel(v, step) {
    if (step >= 1) return String(Math.round(v));
    var digits = Math.min(6, Math.max(0, Math.ceil(-Math.log(step) / Math.LN10 - 1e-9)));
    return v.toFixed(digits);
  }

  // Text cannot be measured without a browser's layout, so widths are estimated from the count
  // of characters (Ubuntu's average advance is a little over half its size).
  function textWidth(s, size) {
    return String(s).length * size * 0.56;
  }

  function wrap(s, size, maxWidth, maxLines) {
    var words = String(s).split(/\s+/).filter(Boolean);
    var lines = [];
    var line = "";
    for (var i = 0; i < words.length; i++) {
      var next = line ? line + " " + words[i] : words[i];
      if (line && textWidth(next, size) > maxWidth && lines.length < maxLines - 1) {
        lines.push(line);
        line = words[i];
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    // Two lines: break where they come out most alike, so no word is left alone.
    if (lines.length === 2) {
      var best = null;
      for (var k = 1; k < words.length; k++) {
        var a = words.slice(0, k).join(" ");
        var b = words.slice(k).join(" ");
        var longer = Math.max(a.length, b.length);
        if (textWidth(a, size) <= maxWidth && (best === null || longer < best.longer)) best = { longer: longer, lines: [a, b] };
      }
      if (best) lines = best.lines;
    }
    return lines;
  }

  function svgOpen(width, height, kind, label) {
    return '<svg xmlns="' + SVG_NS + '" class="er-chart er-chart-' + kind + '" role="img" aria-label="' + esc(label) +
      '" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + " " + height + '">' +
      '<rect class="er-ground" x="0" y="0" width="' + width + '" height="' + height + '"/>';
  }

  function text(x, y, cls, s, extra) {
    return '<text class="' + cls + '" x="' + round(x) + '" y="' + round(y) + '"' + (extra || "") + ">" + esc(s) + "</text>";
  }

  function paint(property, token) {
    return ' style="' + property + ":var(" + token + ')"';
  }

  // ---- the parts both kinds of chart share ----------------------------------------------------

  var TITLE_SIZE = 14;
  var LEGEND_SIZE = 12;
  var SWATCH = 29;
  var LEGEND_ROW = 18;

  // The legend's entries: one per series, or one per row where the rows are the series.
  function legendItems(entry) {
    var items = [];
    for (var s = 0; s < entry.series.length; s++) {
      var sr = entry.series[s];
      if (sr.bars) {
        for (var b = 0; b < sr.bars.length; b++) {
          items.push({ name: sr.bars[b].name, label: sr.bars[b].label, token: sr.bars[b].token, tone: sr.bars[b].tone });
        }
      } else {
        items.push({ name: sr.name, label: sr.label, token: sr.token, tone: "full" });
      }
    }
    return items;
  }

  // Rows of legend entries that fit `width`.
  function legendRows(items, width) {
    var rows = [];
    var row = [];
    var used = 0;
    for (var i = 0; i < items.length; i++) {
      var w = SWATCH + 6 + textWidth(items[i].label, LEGEND_SIZE) + 16;
      if (row.length && used + w > width) {
        rows.push({ items: row, width: used });
        row = [];
        used = 0;
      }
      row.push({ item: items[i], width: w });
      used += w;
    }
    if (row.length) rows.push({ items: row, width: used });
    return rows;
  }

  // Each row is centred under the plot.
  function drawLegend(f, kind) {
    var out = f.out;
    for (var r = 0; r < f.rows.length; r++) {
      var row = f.rows[r];
      var x = Math.max(4, Math.min(f.left + (f.plotW - (row.width - 16)) / 2, f.width - 4 - (row.width - 16)));
      var mid = f.legendTop + r * LEGEND_ROW + LEGEND_ROW / 2;
      for (var i = 0; i < row.items.length; i++) {
        var it = row.items[i].item;
        var tone = it.tone && it.tone !== "full" ? ' data-tone="' + it.tone + '"' : "";
        out.push('<g class="er-legend-entry" data-series-name="' + esc(it.name || "") + '" data-token="' + it.token + '">');
        if (kind === "line") {
          out.push('<line class="er-legend-swatch er-legend-line" x1="' + round(x) + '" x2="' + round(x + SWATCH) + '" y1="' + mid + '" y2="' + mid + '"' + paint("stroke", it.token) + "/>");
          out.push('<circle class="er-legend-point" cx="' + round(x + SWATCH / 2) + '" cy="' + mid + '" r="2.5"' + paint("fill", it.token) + "/>");
        } else {
          out.push('<rect class="er-legend-swatch" x="' + round(x) + '" y="' + (mid - 5) + '" width="' + SWATCH + '" height="10"' + tone + paint("fill", it.token) + "/>");
        }
        out.push(text(x + SWATCH + 6, mid + 4, "er-legend-label", it.label));
        out.push("</g>");
        x += row.items[i].width;
      }
    }
  }

  // The frame every chart has: where the title, the plot, the axis titles and the legend sit.
  function frame(entry, kind) {
    var width = entry.width;
    var height = entry.height;
    var titleLines = entry.title ? wrap(entry.title, TITLE_SIZE, width - 16, 2) : [];
    var rows = legendRows(legendItems(entry), width - 8);
    var top = titleLines.length ? 12 + titleLines.length * 18 : 12;
    var left = entry.yTitle ? 46 : 34;
    var right = 14;
    var legendH = rows.length ? rows.length * LEGEND_ROW + 6 : 0;
    var bottom = 22 + (entry.xTitle ? 18 : 0) + legendH;
    var plotW = Math.max(10, width - left - right);
    var plotH = Math.max(10, height - top - bottom);
    var out = [svgOpen(width, height, kind, entry.title || entry.yTitle || kind)];
    for (var i = 0; i < titleLines.length; i++) {
      out.push(text(width / 2, 20 + i * 18, "er-title", titleLines[i], ' text-anchor="middle"'));
    }
    return { out: out, width: width, height: height, top: top, left: left, plotW: plotW, plotH: plotH, rows: rows, legendTop: height - legendH };
  }

  function axisTitles(f, entry) {
    if (entry.xTitle) {
      f.out.push(text(f.left + f.plotW / 2, f.top + f.plotH + 35, "er-axis-title er-axis-title-x", entry.xTitle, ' text-anchor="middle"'));
    }
    if (entry.yTitle) {
      var cy = round(f.top + f.plotH / 2);
      f.out.push(text(13, cy, "er-axis-title er-axis-title-y", entry.yTitle, ' text-anchor="middle" transform="rotate(-90 13 ' + cy + ')"'));
    }
  }

  function gridY(f, ticks, y) {
    for (var i = 0; i < ticks.values.length; i++) {
      var gy = crisp(y(ticks.values[i]));
      f.out.push('<line class="er-grid" x1="' + f.left + '" x2="' + (f.left + f.plotW) + '" y1="' + gy + '" y2="' + gy + '"/>');
      f.out.push(text(f.left - 6, gy + 4, "er-tick er-tick-y", tickLabel(ticks.values[i], ticks.step), ' text-anchor="end"'));
    }
  }

  // ---- drawing a bar chart from its store entry ------------------------------------------------

  function drawBars(el, entry) {
    var f = frame(entry, "bars");
    var out = f.out;
    var series = entry.series;
    var rows = entry.categories.length;

    var dataMax = 0;
    var dataMin = 0;
    for (var s = 0; s < series.length; s++) {
      for (var r = 0; r < rows; r++) {
        var v = Number(series[s].values[r]);
        if (isFinite(v)) {
          dataMax = Math.max(dataMax, v);
          dataMin = Math.min(dataMin, v);
        }
      }
    }
    var want = entry.axis.y.lines >= 2 ? entry.axis.y.lines - 1 : 5;
    var yMin = Math.min(entry.axis.y.min, dataMin);
    var yWant = Math.max(entry.axis.y.max, dataMax);
    if (yWant <= yMin) yWant = yMin + 1;
    var step = Math.max(1, niceStep((yWant - yMin) / want));
    var yMax = yMin + step * Math.ceil((yWant - yMin) / step - 1e-9);
    var ticks = tickValues(yMin, yMax, Math.round((yMax - yMin) / step), true);
    var y = function (val) { return f.top + f.plotH - ((val - yMin) / (yMax - yMin)) * f.plotH; };

    gridY(f, ticks, y);

    var group = rows ? f.plotW / rows : f.plotW;
    var gap = 2;
    var n = series.length;
    var barW = n ? Math.min(44, Math.max(1, (group * 0.62 - gap * (n - 1)) / n)) : 0;
    var used = barW * n + gap * (n - 1);
    var base = y(Math.max(yMin, Math.min(0, yMax)));
    for (r = 0; r < rows; r++) {
      var gx = f.left + r * group + (group - used) / 2;
      for (s = 0; s < n; s++) {
        var raw = series[s].values[r];
        var val = raw !== null && isFinite(Number(raw)) ? Number(raw) : 0;
        var bar = series[s].bars && series[s].bars[r] ? series[s].bars[r] : null;
        var name = bar ? bar.name : series[s].name;
        var token = bar ? bar.token : series[s].token;
        var tone = bar && bar.tone !== "full" ? ' data-tone="' + bar.tone + '"' : "";
        var top = y(val);
        out.push('<rect class="er-bar" data-row="' + r + '" data-series="' + s + '" data-value="' + esc(raw) +
          '" data-series-name="' + esc(name || "") + '" data-token="' + token + '"' + tone +
          ' x="' + round(gx + s * (barW + gap)) + '" y="' + round(Math.min(base, top)) + '" width="' + round(barW) +
          '" height="' + round(Math.abs(top - base)) + '"' + paint("fill", token) + "><title>" +
          esc(series[s].label + ", " + entry.categories[r] + ": " + val) + "</title></rect>");
      }
      out.push(text(f.left + r * group + group / 2, f.top + f.plotH + 15, "er-tick er-tick-x", entry.categories[r], ' text-anchor="middle"'));
    }
    out.push('<line class="er-axis" x1="' + f.left + '" x2="' + (f.left + f.plotW) + '" y1="' + crisp(base) + '" y2="' + crisp(base) + '"/>');
    axisTitles(f, entry);
    drawLegend(f, "bars");
    out.push("</svg>");
    el.innerHTML = out.join("");
    applyHighlight(el, entry);
  }

  // ---- drawing a line chart from its store entry -----------------------------------------------

  // The scale of a line chart: fixed axes as the model asked, grown only when the data pass them.
  function lineScale(entry, plotW, plotH) {
    var ax = entry.axis;
    var samples = 0;
    var dataMax = -Infinity;
    var dataMin = Infinity;
    for (var s = 0; s < entry.series.length; s++) {
      var vals = entry.series[s].values;
      samples = Math.max(samples, vals.length);
      for (var i = 0; i < vals.length; i++) {
        if (isFinite(vals[i])) {
          dataMax = Math.max(dataMax, vals[i]);
          dataMin = Math.min(dataMin, vals[i]);
        }
      }
    }
    var xLo = ax.x.min;
    var xHi = Math.max(ax.x.max, samples > 0 ? xLo + (samples - 1) * ax.x.interval : xLo);
    if (xHi <= xLo) xHi = xLo + 1;
    var yLo = Math.min(ax.y.min, dataMin);
    var yHi = Math.max(ax.y.max, dataMax);
    if (yHi <= yLo) yHi = yLo + 1;
    var yWant = Math.max(2, Math.min(ax.y.ticks, Math.floor(plotH / 24)));
    var yTicks = tickValues(yLo, yHi, yWant, true);
    // Data above the asked-for top: the axis grows to the next tick, so a line never leaves the plot.
    if (yHi > ax.y.max) {
      yHi = Math.ceil(yHi / yTicks.step - 1e-9) * yTicks.step;
      yTicks = tickValues(yLo, yHi, yWant, true);
    }
    var xWant = Math.max(2, Math.min(ax.x.ticks, Math.floor(plotW / 40)));
    var xTicks = tickValues(xLo, xHi, xWant, false);
    return { xLo: xLo, xHi: xHi, yLo: yLo, yHi: yHi, xTicks: xTicks, yTicks: yTicks };
  }

  // `state` is the renderer's own memory between draws (never part of the store).
  function drawLines(el, entry, state) {
    var f = frame(entry, "lines");
    var out = f.out;
    var sc = lineScale(entry, f.plotW, f.plotH);
    var px = function (x) { return f.left + ((x - sc.xLo) / (sc.xHi - sc.xLo)) * f.plotW; };
    var py = function (v) { return f.top + f.plotH - ((v - sc.yLo) / (sc.yHi - sc.yLo)) * f.plotH; };

    gridY(f, sc.yTicks, py);
    for (var k = 0; k < sc.xTicks.values.length; k++) {
      var gx = crisp(px(sc.xTicks.values[k]));
      out.push('<line class="er-grid" x1="' + gx + '" x2="' + gx + '" y1="' + f.top + '" y2="' + (f.top + f.plotH) + '"/>');
      out.push(text(gx, f.top + f.plotH + 15, "er-tick er-tick-x", tickLabel(sc.xTicks.values[k], sc.xTicks.step), ' text-anchor="middle"'));
    }
    out.push('<line class="er-axis" x1="' + f.left + '" x2="' + (f.left + f.plotW) + '" y1="' + crisp(f.top + f.plotH) + '" y2="' + crisp(f.top + f.plotH) + '"/>');
    out.push('<line class="er-axis" x1="' + crisp(f.left) + '" x2="' + crisp(f.left) + '" y1="' + f.top + '" y2="' + (f.top + f.plotH) + '"/>');

    state.points = [];
    for (var s = 0; s < entry.series.length; s++) {
      var sr = entry.series[s];
      var pts = [];
      var last = null;
      for (var i = 0; i < sr.values.length; i++) {
        if (!isFinite(sr.values[i])) continue;
        last = [round(px(sc.xLo + i * entry.axis.x.interval)), round(py(sr.values[i]))];
        pts.push(last[0] + "," + last[1]);
      }
      state.points.push(pts.join(" "));
      out.push('<polyline class="er-line" data-series="' + s + '" data-series-name="' + esc(sr.name || "") + '" data-token="' + sr.token +
        '" points="' + state.points[s] + '"' + paint("stroke", sr.token) + "/>");
      // The newest sample, so that a series of one sample (every model starts with one) shows.
      out.push('<circle class="er-point" data-series="' + s + '" r="3" cx="' + (last ? last[0] : -10) + '" cy="' + (last ? last[1] : -10) + '"' +
        paint("fill", sr.token) + "/>");
    }
    axisTitles(f, entry);
    drawLegend(f, "line");
    out.push("</svg>");
    el.innerHTML = out.join("");
    state.scale = sc;
    state.px = px;
    state.py = py;
    state.plotW = f.plotW;
    state.plotH = f.plotH;
    state.count = entry.series.length;
    state.size = entry.width + "x" + entry.height;
    applyHighlight(el, entry);
  }

  // One more sample per series with the scale unchanged: extend the lines instead of rebuilding
  // the drawing (a model adds a sample on every step). False when a full draw is needed.
  function extendLines(el, entry, state) {
    var was = state.scale;
    if (!was || state.count !== entry.series.length) return false;
    var sc = lineScale(entry, state.plotW, state.plotH);
    if (sc.xLo !== was.xLo || sc.xHi !== was.xHi || sc.yLo !== was.yLo || sc.yHi !== was.yHi) return false;
    var lines = el.querySelectorAll("polyline.er-line");
    var dots = el.querySelectorAll("circle.er-point");
    if (lines.length !== entry.series.length || dots.length !== entry.series.length) return false;
    for (var s = 0; s < entry.series.length; s++) {
      var vals = entry.series[s].values;
      var i = vals.length - 1;
      if (i < 0 || !isFinite(vals[i])) continue;
      var x = round(state.px(sc.xLo + i * entry.axis.x.interval));
      var y = round(state.py(vals[i]));
      state.points[s] = state.points[s] ? state.points[s] + " " + x + "," + y : x + "," + y;
      lines[s].setAttribute("points", state.points[s]);
      dots[s].setAttribute("cx", x);
      dots[s].setAttribute("cy", y);
    }
    applyHighlight(el, entry);
    return true;
  }

  // ---- Hazbot's highlight (plan 028, unit GR) -----------------------------------------------------
  // What Hazbot marks: one named series (SERIES' keys), over its whole drawing or over the samples (a line's) or
  // rows (a bar chart's) `from`..`to`. Renderer state only, like `state` above: NEVER in the store, so it is in no
  // snapshot, no saved run and no replay; it touches no model state and logs nothing. It is drawn by the chart
  // itself, as a halo UNDER the series' own marks (`.er-halo`, charts.css), and is laid again after every draw, so
  // a redraw keeps it. Every chart on the page that draws the series is marked (the two dam halves both draw
  // `rabbits` and `grass`). A line sample i's position is `axis.x.min + i * axis.x.interval` (as graph.ts counts
  // hours); a bar's is its row.
  var HIGHLIGHT = null;

  function inRange(at) {
    return (HIGHLIGHT.from === undefined || at >= HIGHLIGHT.from) && (HIGHLIGHT.to === undefined || at <= HIGHLIGHT.to);
  }

  // Lays the halo of the highlighted series in one chart's drawing (and removes any old one). Returns how many
  // marks it laid a halo under.
  function applyHighlight(el, entry) {
    var svg = el && el.querySelector ? el.querySelector("svg") : null;
    if (!svg) return 0;
    var old = svg.querySelectorAll(".er-halo");
    for (var o = 0; o < old.length; o++) old[o].parentNode.removeChild(old[o]);
    if (!HIGHLIGHT || !entry || !entry.series) return 0;
    var marked = 0;
    for (var s = 0; s < entry.series.length; s++) {
      var sr = entry.series[s];
      if (sr.name !== HIGHLIGHT.series) continue;
      if (entry.kind === "line") {
        var line = svg.querySelector('polyline.er-line[data-series="' + s + '"]');
        if (!line) continue;
        var pts = (line.getAttribute("points") || "").trim().split(/\s+/).filter(function (p) { return p.length > 0; });
        var keep = [];
        var k = 0;
        for (var i = 0; i < sr.values.length && k < pts.length; i++) {
          if (!isFinite(sr.values[i])) continue;
          if (inRange(entry.axis.x.min + i * entry.axis.x.interval)) keep.push(pts[k]);
          k++;
        }
        if (keep.length === 0) continue;
        // One sample: the round cap of a zero-length line draws it as a dot.
        if (keep.length === 1) keep.push(keep[0]);
        var halo = document.createElementNS(SVG_NS, "polyline");
        halo.setAttribute("class", "er-halo er-halo-line");
        halo.setAttribute("data-series", String(s));
        halo.setAttribute("points", keep.join(" "));
        halo.setAttribute("style", "stroke:var(" + sr.token + ")");
        line.parentNode.insertBefore(halo, line);
        marked++;
      } else {
        var bars = svg.querySelectorAll('rect.er-bar[data-series="' + s + '"]');
        for (var b = 0; b < bars.length; b++) {
          var bar = bars[b];
          if (!inRange(Number(bar.getAttribute("data-row")))) continue;
          var x = Number(bar.getAttribute("x"));
          var y = Number(bar.getAttribute("y"));
          var w = Number(bar.getAttribute("width"));
          var h = Number(bar.getAttribute("height"));
          var ring = document.createElementNS(SVG_NS, "rect");
          ring.setAttribute("class", "er-halo er-halo-bar");
          ring.setAttribute("data-series", String(s));
          ring.setAttribute("data-row", bar.getAttribute("data-row"));
          ring.setAttribute("x", String(round(x - 4)));
          ring.setAttribute("y", String(round(y - 4)));
          ring.setAttribute("width", String(round(w + 8)));
          ring.setAttribute("height", String(round(h + 4)));
          ring.setAttribute("style", "fill:var(" + (bar.getAttribute("data-token") || sr.token) + ")");
          bar.parentNode.insertBefore(ring, bar);
          marked++;
        }
      }
    }
    return marked;
  }

  // The chart elements the store knows, with their entries.
  function eachChart(fn) {
    var total = 0;
    for (var c = 0; c < STORE.charts.length; c++) {
      var el = document.getElementById(STORE.charts[c].id);
      if (el) total += fn(el, STORE.charts[c]);
    }
    return total;
  }

  // `spec`: {series: <SERIES key>, from?: number, to?: number}, or null to clear. Returns how many marks are
  // haloed now (0 when the series is not drawn now: then nothing is kept, so a later draw marks nothing either);
  // -1 when the spec is malformed (nothing changes).
  function highlightGraph(spec) {
    if (spec === null || spec === undefined) {
      HIGHLIGHT = null;
      eachChart(applyHighlight);
      return 0;
    }
    if (typeof spec !== "object" || typeof spec.series !== "string" || !Object.prototype.hasOwnProperty.call(SERIES, spec.series)) return -1;
    var from = spec.from;
    var to = spec.to;
    if ((from !== undefined && !isFinite(from)) || (to !== undefined && !isFinite(to))) return -1;
    HIGHLIGHT = { series: spec.series };
    if (from !== undefined) HIGHLIGHT.from = Number(from);
    if (to !== undefined) HIGHLIGHT.to = Number(to);
    var marked = eachChart(applyHighlight);
    if (marked === 0) HIGHLIGHT = null;
    return marked;
  }

  // What is highlighted now, as plain data, or null.
  function highlighted() {
    return HIGHLIGHT ? JSON.parse(JSON.stringify(HIGHLIGHT)) : null;
  }

  // ---- google.visualization.DataTable ------------------------------------------------------

  function DataTable() {
    this.columns = [];
    this.rows = [];
  }

  DataTable.prototype.addColumn = function (type, label) {
    var col = typeof type === "object" && type !== null
      ? { type: type.type, label: type.label || "", role: type.role || null }
      : { type: type, label: label || "", role: null };
    this.columns.push(col);
    for (var r = 0; r < this.rows.length; r++) this.rows[r].push(null);
    return this.columns.length - 1;
  };

  DataTable.prototype.addRow = function (row) {
    var copy = [];
    for (var c = 0; c < this.columns.length; c++) copy.push(row && c < row.length ? row[c] : null);
    this.rows.push(copy);
    return this.rows.length - 1;
  };

  DataTable.prototype.addRows = function (rows) {
    if (typeof rows === "number") {
      for (var n = 0; n < rows; n++) this.addRow([]);
    } else {
      for (var i = 0; i < rows.length; i++) this.addRow(rows[i]);
    }
    return this.rows.length - 1;
  };

  DataTable.prototype.setValue = function (row, col, value) {
    this.rows[row][col] = value;
  };
  DataTable.prototype.getValue = function (row, col) {
    return this.rows[row][col];
  };
  DataTable.prototype.getNumberOfRows = function () {
    return this.rows.length;
  };
  DataTable.prototype.getNumberOfColumns = function () {
    return this.columns.length;
  };
  DataTable.prototype.getColumnLabel = function (col) {
    return this.columns[col].label;
  };
  DataTable.prototype.getColumnType = function (col) {
    return this.columns[col].type;
  };
  DataTable.prototype.getColumnRole = function (col) {
    return this.columns[col].role || "";
  };

  // ---- google.visualization.ColumnChart: fills a store entry, then draws it ------------------

  function ColumnChart(element) {
    this.element = element;
    this.last = null;
  }

  ColumnChart.prototype.draw = function (table, options) {
    var o = options || {};
    var el = this.element;
    var hAxis = o.hAxis || {};
    var vAxis = o.vAxis || {};
    var entry = entryFor(el);
    var map = mappingFor(entry.id);
    var rows = table.rows;

    entry.kind = "bars";
    entry.region = map && map.region ? map.region : null;
    entry.title = o.title || "";
    entry.xTitle = hAxis.title || "";
    entry.yTitle = vAxis.title || "";
    entry.width = num(o.width, el.clientWidth || 400);
    entry.height = num(o.height, el.clientHeight || 300);
    entry.axis = { y: { min: num(vAxis.minValue, 0), max: num(vAxis.maxValue, 0), lines: num(vAxis.gridlines && vAxis.gridlines.count, 5) } };
    entry.categories = rows.map(function (row) { return row[0] == null ? "" : String(row[0]); });
    entry.series = [];
    // The series of a table: each number column without a role.
    table.columns.forEach(function (col, c) {
      if (col.type !== "number" || col.role) return;
      var sr = seriesRecord(map, entry.series.length, col.label);
      sr.values = rows.map(function (row) { return row[c]; });
      if (map && map.bars && entry.series.length === 0) {
        sr.bars = entry.categories.map(function (category, r) {
          var b = map.bars[r] || {};
          var name = b.name || sr.name;
          return { name: name, label: category, token: b.token || (name ? tokenOf(name) : sr.token), tone: b.tone || "full" };
        });
      }
      entry.series.push(sr);
    });

    drawBars(el, entry);

    // Kept from ER1 (plain data, the same values as the store entry).
    this.last = {
      title: entry.title,
      hTitle: entry.xTitle,
      vTitle: entry.yTitle,
      categories: entry.categories.slice(),
      series: entry.series.map(function (s) { return { label: s.label, values: s.values.slice() }; })
    };
  };

  // ---- LabGrapher: fills a store entry, then draws it ------------------------------------------

  function LabGrapher(selector, options) {
    var o = options || {};
    var el = typeof selector === "string" ? document.querySelector(selector) : selector;
    var entry = entryFor(el);
    var map = mappingFor(entry.id);
    var state = {};

    entry.kind = "line";
    entry.region = null;
    entry.title = o.title || "";
    entry.xTitle = o.xlabel || "";
    entry.yTitle = o.ylabel || "";
    entry.width = (el && el.clientWidth) || 500;
    entry.height = (el && el.clientHeight) || 300;
    entry.axis = {
      x: { min: num(o.xmin, 0), max: num(o.xmax, 10), ticks: Math.max(1, num(o.xTickCount, 5)), interval: num(o.sampleInterval, 1) || 1 },
      y: { min: num(o.ymin, 0), max: num(o.ymax, 10), ticks: Math.max(1, num(o.yTickCount, 5)) }
    };
    entry.series = [];

    function draw() {
      if (!el) return;
      entry.width = el.clientWidth || entry.width;
      entry.height = el.clientHeight || entry.height;
      drawLines(el, entry, state);
    }

    var graph = {
      addSamples: function (values) {
        var list = Array.isArray(values) ? values : [values];
        var grew = false;
        while (entry.series.length < list.length) {
          entry.series.push(seriesRecord(map, entry.series.length, ""));
          grew = true;
        }
        for (var s = 0; s < list.length; s++) entry.series[s].values.push(Number(list[s]));
        if (!el) return;
        var sized = (el.clientWidth || entry.width) + "x" + (el.clientHeight || entry.height);
        if (grew || sized !== state.size || !extendLines(el, entry, state)) draw();
      },
      reset: function () {
        entry.series = [];
        draw();
      },
      // Plain data: one array of samples per series (kept from ER1).
      data: function () {
        return entry.series.map(function (s) { return s.values.slice(); });
      },
      options: o
    };
    draw();
    return graph;
  }

  // ---- install --------------------------------------------------------------------------

  // The two stylesheets this file's drawing needs. Linked from here so that the page's list of
  // stylesheets (markup.js, another unit's) need not change; a link already present is left.
  function stylesheet(href) {
    if (!document.head || document.querySelector('link[rel="stylesheet"][href="' + href + '"]')) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
  }
  stylesheet("charts-tokens.css");
  stylesheet("charts.css");

  window.google = {
    load: function () {},
    setOnLoadCallback: function (cb) {
      if (typeof cb === "function") window.setTimeout(cb, 0);
    },
    visualization: { DataTable: DataTable, ColumnChart: ColumnChart }
  };
  window.LabGrapher = LabGrapher;

  // What the tests and the rest of the shell may read. `use(id)` names the incarnation when
  // there is no shell around (tests); in the page it is `ErShell.model`.
  window.ErCharts = {
    SERIES: SERIES,
    MAPPING: MAPPING,
    tokenOf: tokenOf,
    store: STORE,
    snapshot: snapshot,
    use: function (model) { STORE.model = model || null; }
  };

  // ==== ER4's contract: window.hazbotGraph ========================================================
  // `get()` returns what every chart on the page holds now, as plain data: the store's snapshot.
  // It is read in the frame by sim-host's `readErGraph` / `erGraphRead`
  // (packages/sim-host/src/sims/evolution-readiness/graph.ts), which is the contract. ER4 built
  // this shape beside ER1's charts; since ER8 the store is the charts' own.
  //
  // Plan 028, unit GR (reverses plan 022 K11 "Graph control, highlight: not built"): `highlight(spec)` and
  // `highlighted()`, called by sim-host's `erGraphControl` (packages/sim-host/src/sims/evolution-readiness/
  // graph-control.ts) when Hazbot marks a series. See `highlightGraph` above.
  window.hazbotGraph = { get: snapshot, highlight: highlightGraph, highlighted: highlighted };
})(window, document);
