const fs = require('fs');
const data = fs.readFileSync('./data.json', 'utf8');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>NYC Taxi Analytics Dashboard</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"><\/script>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #e2e8f0; padding: 20px; }
  .container { max-width: 1400px; margin: 0 auto; }
  h1 { font-size: 1.8rem; margin-bottom: 24px; color: #f8fafc; }
  h1 small { font-size: 0.9rem; color: #64748b; font-weight: 400; }
  .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
  .kpi-card { background: #1e293b; border-radius: 12px; padding: 20px; border: 1px solid #334155; }
  .kpi-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #94a3b8; margin-bottom: 4px; }
  .kpi-value { font-size: 1.5rem; font-weight: 700; color: #f8fafc; }
  .chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
  .chart-card { background: #1e293b; border-radius: 12px; padding: 20px; border: 1px solid #334155; }
  .chart-card.full { grid-column: 1 / -1; }
  .chart-title { font-size: 0.9rem; font-weight: 600; color: #cbd5e1; margin-bottom: 16px; }
  .chart-container { position: relative; }
  .chart-container.h300 { height: 300px; }
  .chart-container.h350 { height: 350px; }
  .chart-container.h400 { height: 400px; }
  .anomaly-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; }
  .anomaly-item { text-align: center; padding: 12px; background: #0f172a; border-radius: 8px; }
  .anomaly-value { font-size: 1.3rem; font-weight: 700; color: #f87171; }
  .anomaly-label { font-size: 0.7rem; color: #94a3b8; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.03em; }
  @media (max-width: 768px) { .chart-grid { grid-template-columns: 1fr; } .kpi-grid { grid-template-columns: repeat(2, 1fr); } }
<\/style>
<\/head>
<body>
<div class="container">
  <h1>NYC Taxi Analytics Dashboard <small>gold layer</small></h1>
  <div id="kpis" class="kpi-grid"><\/div>
  <div class="chart-grid">
    <div class="chart-card full"><div class="chart-title">Daily Trips</div><div class="chart-container h300"><canvas id="dailyChart"><\/canvas><\/div><\/div>
    <div class="chart-card"><div class="chart-title">Trips by Hour / Day of Week</div><div class="chart-container h300"><canvas id="heatmapChart"><\/canvas><\/div><\/div>
    <div class="chart-card"><div class="chart-title">Revenue by Hour / Day of Week</div><div class="chart-container h300"><canvas id="revenueHeatmapChart"><\/canvas><\/div><\/div>
  <\/div>
  <div class="chart-grid">
    <div class="chart-card full"><div class="chart-title">Top Pickup Zones</div><div class="chart-container h350"><canvas id="zonesChart"><\/canvas><\/div><\/div>
  <\/div>
  <div class="chart-grid">
    <div class="chart-card"><div class="chart-title">Payment Type & Trip Breakdown</div><div class="chart-container h350"><canvas id="whatChart"><\/canvas><\/div><\/div>
    <div class="chart-card"><div class="chart-title">Borough Distribution</div><div class="chart-container h350"><canvas id="boroughChart"><\/canvas><\/div><\/div>
  <\/div>
  <div class="chart-grid">
    <div class="chart-card full"><div class="chart-title">Data Quality Anomalies</div><div id="anomalies"><\/div><\/div>
  <\/div>
<\/div>
<script>
const data = ${data};

const e = data.extent;
document.getElementById('kpis').innerHTML = [
  { label: 'Total Trips', value: (e.total_trips / 1e6).toFixed(2) + 'M' },
  { label: 'Total Revenue', value: '$' + (e.total_revenue / 1e6).toFixed(2) + 'M' },
  { label: 'Avg Fare', value: '$' + Number(e.avg_fare).toFixed(2) },
  { label: 'Avg Distance', value: Number(e.avg_distance).toFixed(2) + ' mi' },
  { label: 'Avg Duration', value: Math.round(e.avg_duration / 60) + ' min' },
  { label: 'Total Distance', value: (e.total_distance / 1e6).toFixed(2) + 'M mi' },
].map(k => '<div class="kpi-card"><div class="kpi-label">' + k.label + '<\/div><div class="kpi-value">' + k.value + '<\/div><\/div>').join('');

const daily = {};
data.when.forEach(d => { daily[d.pickup_date] = (daily[d.pickup_date] || 0) + d.total_trips; });
const dailyLabels = Object.keys(daily).sort();
const dailyData = dailyLabels.map(d => daily[d]);
new Chart(document.getElementById('dailyChart'), {
  type: 'line',
  data: { labels: dailyLabels, datasets: [{ label: 'Trips', data: dailyData, borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.3, pointRadius: 1 }] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
    scales: { x: { ticks: { color: '#64748b', maxTicksLimit: 12 }, grid: { color: '#1e293b' } },
             y: { ticks: { color: '#64748b', callback: v => (v/1000).toFixed(0)+'k' }, grid: { color: '#1e293b' } } } }
});

const hourLabels = Array.from({length: 24}, (_, i) => (i+'').padStart(2,':00'));
const dowLabels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const tripMatrix = dowLabels.map(() => Array(24).fill(0));
const revMatrix = dowLabels.map(() => Array(24).fill(0));
data.when.forEach(d => {
  const dow = (d.pickup_day_of_week - 1 + 7) % 7;
  if (dow >= 0 && dow < 7) { tripMatrix[dow][d.pickup_hour] += d.total_trips; revMatrix[dow][d.pickup_hour] += d.total_revenue; }
});

function makeHeatmap(canvasId, matrix, fmt) {
  const maxVal = Math.max(...matrix.flat());
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  canvas.width = 24*20 + 80;
  canvas.height = 7*20 + 30;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(24*20, 7*20);
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 24; col++) {
      const v = matrix[row][col];
      const intensity = maxVal > 0 ? v / maxVal : 0;
      const r = Math.round(15 + intensity * 50);
      const g = Math.round(30 + intensity * 130);
      const b = Math.round(70 + intensity * 246);
      for (let py = 0; py < 20; py++) {
        for (let px = 0; px < 20; px++) {
          const idx = ((row * 20 + py) * 24 * 20 + (col * 20 + px)) * 4;
          imgData.data[idx] = r;
          imgData.data[idx+1] = g;
          imgData.data[idx+2] = b;
          imgData.data[idx+3] = 255;
        }
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  ctx.font = '11px -apple-system, sans-serif';
  ctx.fillStyle = '#94a3b8';
  dowLabels.forEach((l, i) => { ctx.fillText(l, 24*20 + 6, i*20 + 14); });
  ctx.textAlign = 'center';
  for (let h = 0; h < 24; h+=3) { ctx.fillText(h+':00', h*20 + 10, 7*20 + 14); }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = '9px -apple-system, sans-serif';
  ctx.fillText(fmt(maxVal), 24*20 + 4, 7*20 + 4);
}
makeHeatmap('heatmapChart', tripMatrix, v => (v/1000).toFixed(1)+'k');
makeHeatmap('revenueHeatmapChart', revMatrix, v => '$'+(v/1000).toFixed(0)+'k');

const topZones = data.where.slice(0, 15);
new Chart(document.getElementById('zonesChart'), {
  type: 'bar',
  data: {
    labels: topZones.map(z => z.Zone.length > 20 ? z.Zone.slice(0,18)+'..' : z.Zone),
    datasets: [
      { label: 'Trips', data: topZones.map(z => z.total_trips), backgroundColor: '#3b82f6', order: 1, yAxisID: 'y' },
      { label: 'Avg Fare ($)', data: topZones.map(z => +z.avg_fare.toFixed(2)), backgroundColor: '#f59e0b', order: 2, yAxisID: 'y1', type: 'line', borderColor: '#f59e0b', pointRadius: 3, pointBackgroundColor: '#f59e0b' }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#94a3b8' } } },
    scales: {
      x: { ticks: { color: '#64748b', maxRotation: 45 }, grid: { color: '#1e293b' } },
      y: { position: 'left', ticks: { color: '#64748b', callback: v => (v/1000).toFixed(0)+'k' }, grid: { color: '#1e293b' } },
      y1: { position: 'right', ticks: { color: '#64748b', callback: v => '$'+v }, grid: { display: false } }
    }
  }
});

const payTypes = {};
data.what.forEach(d => {
  const key = d.payment_type_label;
  if (!payTypes[key]) payTypes[key] = { trips: 0, revenue: 0 };
  payTypes[key].trips += d.total_trips;
  payTypes[key].revenue += d.total_trips * d.avg_fare;
});
const payLabels = Object.keys(payTypes);
const payTrips = payLabels.map(l => payTypes[l].trips);
const payColors = { Card: '#3b82f6', Cash: '#10b981', Other: '#f59e0b' };
new Chart(document.getElementById('whatChart'), {
  type: 'doughnut',
  data: { labels: payLabels, datasets: [{ data: payTrips, backgroundColor: payLabels.map(l => payColors[l] || '#64748b'), borderColor: '#1e293b', borderWidth: 3 }] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 16 } }, tooltip: { callbacks: { label: ctx => ctx.label + ': ' + (ctx.parsed / 1e6).toFixed(2) + 'M trips' } } } }
});

const boroughs = {};
data.where.forEach(d => {
  const b = d.Borough || 'Unknown';
  if (!boroughs[b]) boroughs[b] = { trips: 0, revenue: 0 };
  boroughs[b].trips += d.total_trips;
  boroughs[b].revenue += d.total_revenue;
});
const borLabels = Object.keys(boroughs);
const borTrips = borLabels.map(l => boroughs[l].trips);
const borColors = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#64748b'];
new Chart(document.getElementById('boroughChart'), {
  type: 'doughnut',
  data: { labels: borLabels, datasets: [{ data: borTrips, backgroundColor: borColors.slice(0, borLabels.length), borderColor: '#1e293b', borderWidth: 3 }] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 16 } }, tooltip: { callbacks: { label: ctx => ctx.label + ': ' + (ctx.parsed / 1e6).toFixed(2) + 'M trips' } } } }
});

const anom = data.anomalies[0] || {};
const items = [
  { label: 'Zero Distance', value: anom.zero_distance },
  { label: 'Zero Duration', value: anom.zero_duration },
  { label: 'Zero Passenger', value: anom.zero_passenger },
  { label: 'Neg/Zero Fare', value: anom.negative_or_zero_fare },
  { label: 'Neg/Zero Total', value: anom.negative_or_zero_total },
  { label: 'Neg Tip', value: anom.negative_tip },
  { label: 'Extreme Dist', value: anom.extreme_distance },
  { label: 'High Passenger', value: anom.high_passenger },
];
document.getElementById('anomalies').innerHTML =
  '<div class="anomaly-grid">' +
  items.map(i => '<div class="anomaly-item"><div class="anomaly-value">' + Number(i.value).toLocaleString() + '<\/div><div class="anomaly-label">' + i.label + '<\/div><\/div>').join('') +
  '<\/div>';
<\/script>
<\/body>
<\/html>`;

fs.writeFileSync('./index.html', html);
console.log('Dashboard written successfully (' + (html.length / 1024).toFixed(0) + ' KB)');
