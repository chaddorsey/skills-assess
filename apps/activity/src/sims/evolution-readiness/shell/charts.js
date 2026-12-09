// Plan 022 (K7), unit ER1: the charts are ours. The models are not edited for them.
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
//     gridlines.count}, legend (.position "none"), colors
//   LabGrapher(selector, options) -> {addSamples(values), reset()}
//     options read: title, xlabel, ylabel, xmin, xmax, ymin, ymax, xTickCount, yTickCount,
//     sampleInterval, dataColors
//
// Every bar is a `rect.er-bar` with `data-row`, `data-series` and `data-value` (the value the
// model set); every line is a `polyline.er-line` with `data-series`. Each chart also keeps its
// data, so ER4's `window.hazbotGraph.get()` can read it without reading the drawing. The look in
// this unit is plain; ER8 restyles it (series colours as tokens).
(function (window, document) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  // Fallback series colours when a model names none (Google Charts' first four defaults).
  var DEFAULT_COLORS = ["#3366cc", "#dc3912", "#ff9900", "#109618"];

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

  // A step of 1, 2 or 5 times a power of ten, at least `raw`.
  function niceStep(raw) {
    if (!(raw > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  function svgOpen(width, height, kind) {
    return '<svg xmlns="' + SVG_NS + '" class="er-chart er-chart-' + kind + '" width="' + width + '" height="' + height +
      '" viewBox="0 0 ' + width + " " + height + '">';
  }

  function text(x, y, cls, s, extra) {
    return '<text class="' + cls + '" x="' + round(x) + '" y="' + round(y) + '"' + (extra || "") + ">" + esc(s) + "</text>";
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

  // ---- google.visualization.ColumnChart ----------------------------------------------------

  function styleColor(style) {
    var m = /color\s*:\s*([^;]+)/.exec(String(style || ""));
    return m ? m[1].trim() : null;
  }

  // The series of a table: each number column without a role, with the style column after it.
  function seriesOf(table) {
    var out = [];
    for (var c = 0; c < table.columns.length; c++) {
      var col = table.columns[c];
      if (col.type !== "number" || col.role) continue;
      var next = table.columns[c + 1];
      out.push({ column: c, label: col.label, style: next && next.role === "style" ? c + 1 : -1 });
    }
    return out;
  }

  function ColumnChart(element) {
    this.element = element;
    this.last = null;
  }

  ColumnChart.prototype.draw = function (table, options) {
    var o = options || {};
    var el = this.element;
    var width = num(o.width, el.clientWidth || 400);
    var height = num(o.height, el.clientHeight || 300);
    var hAxis = o.hAxis || {};
    var vAxis = o.vAxis || {};
    var series = seriesOf(table);
    var rows = table.rows;
    var legendShown = series.length > 1 && !(o.legend === "none" || (o.legend && o.legend.position === "none"));

    var dataMax = 0;
    var dataMin = 0;
    for (var r = 0; r < rows.length; r++) {
      for (var s = 0; s < series.length; s++) {
        var v = Number(rows[r][series[s].column]);
        if (isFinite(v)) {
          dataMax = Math.max(dataMax, v);
          dataMin = Math.min(dataMin, v);
        }
      }
    }
    var lines = num(vAxis.gridlines && vAxis.gridlines.count, 5);
    if (lines < 2) lines = 5;
    var yMin = Math.min(num(vAxis.minValue, 0), dataMin);
    var yWant = Math.max(num(vAxis.maxValue, 0), dataMax);
    if (yWant <= yMin) yWant = yMin + 1;
    var step = niceStep((yWant - yMin) / (lines - 1));
    var yMax = yMin + step * Math.max(lines - 1, Math.ceil((yWant - yMin) / step));

    var top = o.title ? 30 : 12;
    var left = 52;
    var right = 12;
    var bottom = (hAxis.title ? 44 : 28) + (legendShown ? 22 : 0);
    var plotW = Math.max(10, width - left - right);
    var plotH = Math.max(10, height - top - bottom);
    var y = function (val) { return top + plotH - ((val - yMin) / (yMax - yMin)) * plotH; };

    var out = [svgOpen(width, height, "bars")];
    if (o.title) out.push(text(width / 2, 20, "er-title", o.title, ' text-anchor="middle"'));
    for (var t = yMin; t <= yMax + step / 2; t += step) {
      out.push('<line class="er-grid" x1="' + left + '" x2="' + (left + plotW) + '" y1="' + round(y(t)) + '" y2="' + round(y(t)) + '"/>');
      out.push(text(left - 6, y(t) + 4, "er-tick", round(t), ' text-anchor="end"'));
    }
    var group = rows.length ? plotW / rows.length : plotW;
    var barW = series.length ? (group * 0.7) / series.length : 0;
    for (r = 0; r < rows.length; r++) {
      var gx = left + r * group + group * 0.15;
      for (s = 0; s < series.length; s++) {
        var raw = rows[r][series[s].column];
        var val = isFinite(Number(raw)) && raw !== null ? Number(raw) : 0;
        var color = (series[s].style >= 0 && styleColor(rows[r][series[s].style])) ||
          (o.colors && o.colors[s]) || DEFAULT_COLORS[s % DEFAULT_COLORS.length];
        var y0 = y(Math.max(yMin, Math.min(0, yMax)));
        var y1 = y(val);
        out.push('<rect class="er-bar" data-row="' + r + '" data-series="' + s + '" data-value="' + esc(raw) +
          '" x="' + round(gx + s * barW) + '" y="' + round(Math.min(y0, y1)) + '" width="' + round(barW) +
          '" height="' + round(Math.abs(y1 - y0)) + '" fill="' + esc(color) + '"/>');
      }
      out.push(text(left + r * group + group / 2, top + plotH + 16, "er-tick", rows[r][0] == null ? "" : rows[r][0], ' text-anchor="middle"'));
    }
    out.push('<line class="er-axis" x1="' + left + '" x2="' + (left + plotW) + '" y1="' + (top + plotH) + '" y2="' + (top + plotH) + '"/>');
    if (hAxis.title) out.push(text(left + plotW / 2, top + plotH + 36, "er-axis-title", hAxis.title, ' text-anchor="middle"'));
    if (vAxis.title) {
      out.push(text(14, top + plotH / 2, "er-axis-title", vAxis.title,
        ' text-anchor="middle" transform="rotate(-90 14 ' + round(top + plotH / 2) + ')"'));
    }
    if (legendShown) {
      var lx = left;
      var ly = height - 10;
      for (s = 0; s < series.length; s++) {
        var first = rows.length && series[s].style >= 0 ? styleColor(rows[0][series[s].style]) : null;
        var swatch = first || (o.colors && o.colors[s]) || DEFAULT_COLORS[s % DEFAULT_COLORS.length];
        out.push('<rect class="er-legend-swatch" x="' + lx + '" y="' + (ly - 9) + '" width="10" height="10" fill="' + esc(swatch) + '"/>');
        out.push(text(lx + 14, ly, "er-legend-label", series[s].label));
        lx += 24 + 7 * String(series[s].label).length;
      }
    }
    out.push("</svg>");
    el.innerHTML = out.join("");

    this.last = {
      title: o.title || "",
      hTitle: hAxis.title || "",
      vTitle: vAxis.title || "",
      categories: rows.map(function (row) { return row[0]; }),
      series: series.map(function (sr) {
        return { label: sr.label, values: rows.map(function (row) { return row[sr.column]; }) };
      })
    };
  };

  // ---- LabGrapher ---------------------------------------------------------------------------

  function rgb(c) {
    return Array.isArray(c) ? "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")" : String(c);
  }

  function LabGrapher(selector, options) {
    var o = options || {};
    var el = typeof selector === "string" ? document.querySelector(selector) : selector;
    var data = [];
    var interval = num(o.sampleInterval, 1);

    function draw() {
      if (!el) return;
      var width = el.clientWidth || 500;
      var height = el.clientHeight || 300;
      var n = 0;
      var yHi = num(o.ymax, 10);
      var yLo = num(o.ymin, 0);
      for (var s = 0; s < data.length; s++) {
        n = Math.max(n, data[s].length);
        for (var i = 0; i < data[s].length; i++) {
          if (isFinite(data[s][i])) {
            yHi = Math.max(yHi, data[s][i]);
            yLo = Math.min(yLo, data[s][i]);
          }
        }
      }
      var xLo = num(o.xmin, 0);
      var xHi = Math.max(num(o.xmax, 10), n > 0 ? (n - 1) * interval : 0);
      if (xHi <= xLo) xHi = xLo + 1;
      if (yHi <= yLo) yHi = yLo + 1;
      var top = o.title ? 30 : 12;
      var left = 52;
      var right = 12;
      var bottom = o.xlabel ? 44 : 28;
      var plotW = Math.max(10, width - left - right);
      var plotH = Math.max(10, height - top - bottom);
      var px = function (x) { return left + ((x - xLo) / (xHi - xLo)) * plotW; };
      var py = function (v) { return top + plotH - ((v - yLo) / (yHi - yLo)) * plotH; };

      var out = [svgOpen(width, height, "lines")];
      if (o.title) out.push(text(width / 2, 20, "er-title", o.title, ' text-anchor="middle"'));
      var yTicks = Math.max(1, num(o.yTickCount, 5));
      for (var k = 0; k <= yTicks; k++) {
        var yv = yLo + ((yHi - yLo) * k) / yTicks;
        out.push('<line class="er-grid" x1="' + left + '" x2="' + (left + plotW) + '" y1="' + round(py(yv)) + '" y2="' + round(py(yv)) + '"/>');
        out.push(text(left - 6, py(yv) + 4, "er-tick", Math.round(yv), ' text-anchor="end"'));
      }
      var xTicks = Math.max(1, num(o.xTickCount, 5));
      for (k = 0; k <= xTicks; k++) {
        var xv = xLo + ((xHi - xLo) * k) / xTicks;
        out.push('<line class="er-grid" x1="' + round(px(xv)) + '" x2="' + round(px(xv)) + '" y1="' + top + '" y2="' + (top + plotH) + '"/>');
        out.push(text(px(xv), top + plotH + 16, "er-tick", Math.round(xv), ' text-anchor="middle"'));
      }
      out.push('<line class="er-axis" x1="' + left + '" x2="' + (left + plotW) + '" y1="' + (top + plotH) + '" y2="' + (top + plotH) + '"/>');
      out.push('<line class="er-axis" x1="' + left + '" x2="' + left + '" y1="' + top + '" y2="' + (top + plotH) + '"/>');
      for (s = 0; s < data.length; s++) {
        var pts = [];
        for (i = 0; i < data[s].length; i++) {
          if (isFinite(data[s][i])) pts.push(round(px(xLo + i * interval)) + "," + round(py(data[s][i])));
        }
        var color = o.dataColors && o.dataColors[s] ? rgb(o.dataColors[s]) : DEFAULT_COLORS[s % DEFAULT_COLORS.length];
        out.push('<polyline class="er-line" data-series="' + s + '" stroke="' + esc(color) + '" points="' + pts.join(" ") + '"/>');
      }
      if (o.xlabel) out.push(text(left + plotW / 2, top + plotH + 36, "er-axis-title", o.xlabel, ' text-anchor="middle"'));
      if (o.ylabel) {
        out.push(text(14, top + plotH / 2, "er-axis-title", o.ylabel,
          ' text-anchor="middle" transform="rotate(-90 14 ' + round(top + plotH / 2) + ')"'));
      }
      out.push("</svg>");
      el.innerHTML = out.join("");
    }

    var graph = {
      addSamples: function (values) {
        var list = Array.isArray(values) ? values : [values];
        while (data.length < list.length) data.push([]);
        for (var s = 0; s < list.length; s++) data[s].push(Number(list[s]));
        draw();
      },
      reset: function () {
        data = [];
        draw();
      },
      // Plain data: one array of samples per series (for ER4's graph read and the tests).
      data: function () {
        return data.map(function (series) { return series.slice(); });
      },
      options: o
    };
    draw();
    return graph;
  }

  // ---- install --------------------------------------------------------------------------

  window.google = {
    load: function () {},
    setOnLoadCallback: function (cb) {
      if (typeof cb === "function") window.setTimeout(cb, 0);
    },
    visualization: { DataTable: DataTable, ColumnChart: ColumnChart }
  };
  window.LabGrapher = LabGrapher;
})(window, document);
