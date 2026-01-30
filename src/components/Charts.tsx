import React from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/theme';

interface ComparisonChartProps {
  subjects: {
    name: string;
    average: number;
    color: string;
  }[];
}

interface ProgressChartProps {
  label: string;
  completed: number;
  total: number;
  color: string;
}

// (Removed unused legacy chart prop interfaces)

/**
 * Bar Chart Component - Shows subject comparison with vertical bars
 */
export const BarChart: React.FC<ComparisonChartProps> = ({ subjects }) => {
  const labels = subjects.map(s => s.name);
  const values = subjects.map(s => s.average);
  const colors = subjects.map(s => s.color);
  const chartHeight = 260;
  const minWidth = Dimensions.get('window').width - SPACING.lg * 2 - 20;
  const barSlot = 60;
  const totalChartWidth = Math.max(minWidth, Math.max(1, labels.length) * barSlot + 40);

  const html = `<!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="initial-scale=1, maximum-scale=1" />
      <style>
        html, body { margin:0; padding:0; background:#ffffff; }
        #wrap { width:${totalChartWidth}px; height:${chartHeight}px; }
        #c { width:${totalChartWidth}px; height:${chartHeight}px; }
      </style>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    </head>
    <body>
      <div id="wrap">
        <canvas id="c"></canvas>
      </div>
      <script>
        const labels = ${JSON.stringify(labels)};
        const values = ${JSON.stringify(values)};
        const colors = ${JSON.stringify(colors)};
        const ctx = document.getElementById('c').getContext('2d');
        const ratio = window.devicePixelRatio || 1;
        const canvas = document.getElementById('c');
        canvas.width = ${totalChartWidth} * ratio;
        canvas.height = ${chartHeight} * ratio;
        canvas.style.width='${totalChartWidth}px';
        canvas.style.height='${chartHeight}px';
        ctx.scale(ratio, ratio);
        new Chart(ctx, {
          type: 'bar',
          data: {
            labels,
            datasets: [{
              data: values,
              backgroundColor: colors,
              borderColor: colors,
              borderWidth: 1,
              borderRadius: 6,
            }]
          },
          options: {
            responsive: false,
            maintainAspectRatio: false,
            animation: { duration: 300 },
            plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
            scales: {
              x: { grid: { display: false } },
              y: { beginAtZero: true, max: 100, grid: { color:'#e5e7eb' }, ticks: { stepSize: 25 } }
            }
          }
        });
      </script>
    </body>
  </html>`;

  return (
    <View style={styles.chartContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <WebView
          originWhitelist={["*"]}
          source={{ html }}
          style={{ width: totalChartWidth, height: chartHeight, backgroundColor: 'transparent' }}
          androidLayerType="hardware"
          scrollEnabled={false}
        />
      </ScrollView>
    </View>
  );
};

/**
 * Circular Progress Chart - Shows lesson completion for a subject
 */
export const CircularProgress: React.FC<ProgressChartProps> = ({
  label,
  completed,
  total,
  color,
}) => {
  const chartHeight = 180;
  const chartWidth = 180;
  const remaining = Math.max(0, total - completed);

  const html = `<!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="initial-scale=1, maximum-scale=1" />
      <style>
        html, body { margin:0; padding:0; background:#ffffff; }
        #wrap { width:${chartWidth}px; height:${chartHeight}px; position:relative; }
        #c { width:${chartWidth}px; height:${chartHeight}px; }
        #center { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; font-family:system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
        #pct { font-weight:700; font-size:22px; color:${color}; }
        #lbl { color:#6b7280; font-size:12px; }
      </style>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    </head>
    <body>
      <div id="wrap">
        <canvas id="c"></canvas>
        <div id="center">
          <div id="pct">${Math.round((completed/Math.max(1,total))*100)}%</div>
          <div id="lbl">${label}</div>
        </div>
      </div>
      <script>
        const ctx = document.getElementById('c').getContext('2d');
        const ratio = window.devicePixelRatio || 1;
        const canvas = document.getElementById('c');
        canvas.width = ${chartWidth} * ratio;
        canvas.height = ${chartHeight} * ratio;
        canvas.style.width='${chartWidth}px';
        canvas.style.height='${chartHeight}px';
        ctx.scale(ratio, ratio);
        new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: ['Completed', 'Remaining'],
            datasets: [{
              data: [${completed}, ${remaining}],
              backgroundColor: ['${color}', '#e5e7eb'],
              borderWidth: 0
            }]
          },
          options: {
            cutout: '70%',
            responsive: false,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: false } }
          }
        });
      </script>
    </body>
  </html>`;

  return (
    <View style={styles.progressContainer}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        style={{ width: chartWidth, height: chartHeight, backgroundColor: 'transparent' }}
        androidLayerType="hardware"
        scrollEnabled={false}
      />
      <Text style={styles.progressDetails}>
        {completed} of {total} lessons
      </Text>
    </View>
  );
};

/**
 * Line Chart Component - Shows performance trend over time
 */
export const LineChart: React.FC<{
  dataPoints: number[];
  labels: string[];
  color: string;
}> = ({ dataPoints, labels, color }) => {
  const chartHeight = 220;
  const minWidth = Dimensions.get('window').width - SPACING.lg * 2 - 20;
  const pointSpacing = 60;
  const totalChartWidth = Math.max(minWidth, Math.max(1, dataPoints.length) * pointSpacing);

  const hexToRgba = (hex: string, alpha: number) => {
    const h = hex.replace('#', '');
    const bigint = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const html = `<!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="initial-scale=1, maximum-scale=1" />
      <style>
        html, body { margin:0; padding:0; background:#ffffff; }
        #wrap { width:${totalChartWidth}px; height:${chartHeight}px; }
        #c { width:${totalChartWidth}px; height:${chartHeight}px; }
      </style>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    </head>
    <body>
      <div id="wrap">
        <canvas id="c"></canvas>
      </div>
      <script>
        const labels = ${JSON.stringify(labels)};
        const dataPoints = ${JSON.stringify(dataPoints)};
        const color = ${JSON.stringify(color)};
        const ctx = document.getElementById('c').getContext('2d');
        const deviceRatio = window.devicePixelRatio || 1;
        const canvas = document.getElementById('c');
        canvas.width = ${totalChartWidth} * deviceRatio;
        canvas.height = ${chartHeight} * deviceRatio;
        canvas.style.width = '${totalChartWidth}px';
        canvas.style.height = '${chartHeight}px';
        ctx.scale(deviceRatio, deviceRatio);
        const chart = new Chart(ctx, {
          type: 'line',
          data: {
            labels,
            datasets: [{
              data: dataPoints,
              borderColor: color,
              backgroundColor: '${hexToRgba(color, 0.15)}',
              fill: true,
              pointRadius: 3,
              pointHoverRadius: 4,
              tension: 0.35,
              borderWidth: 2
            }]
          },
          options: {
            responsive: false,
            maintainAspectRatio: false,
            animation: { duration: 300 },
            plugins: {
              legend: { display: false },
              tooltip: {
                mode: 'index', intersect: false,
                callbacks: { label: (ctx) => 'Score: ' + ctx.parsed.y }
              }
            },
            scales: {
              x: {
                title: { display: false },
                grid: { display: false },
                ticks: { maxRotation: 0, minRotation: 0 }
              },
              y: {
                beginAtZero: true,
                max: 100,
                grid: { color: '#e5e7eb' },
                ticks: { stepSize: 25 }
              }
            }
          }
        });
      </script>
    </body>
  </html>`;

  return (
    <View style={styles.lineChartContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <WebView
          originWhitelist={["*"]}
          source={{ html }}
          style={{ width: totalChartWidth, height: chartHeight, backgroundColor: 'transparent' }}
          androidLayerType="hardware"
          scrollEnabled={false}
        />
      </ScrollView>
    </View>
  );
};

/**
 * Pie Chart Component - Shows grade distribution
 */
export const PieChart: React.FC<{
  data: { label: string; value: number; color: string }[];
}> = ({ data }) => {
  const labels = data.map(d => d.label);
  const values = data.map(d => d.value);
  const colors = data.map(d => d.color);
  const total = values.reduce((a,b)=>a+b,0);
  const chartHeight = 220;
  const chartWidth = Math.max(260, labels.length * 60);

  const html = `<!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="initial-scale=1, maximum-scale=1" />
      <style>
        html, body { margin:0; padding:0; background:#ffffff; }
        #wrap { width:${chartWidth}px; height:${chartHeight}px; }
        #c { width:${chartWidth}px; height:${chartHeight}px; }
      </style>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    </head>
    <body>
      <div id="wrap">
        <canvas id="c"></canvas>
      </div>
      <script>
        const ctx = document.getElementById('c').getContext('2d');
        const ratio = window.devicePixelRatio || 1;
        const canvas = document.getElementById('c');
        canvas.width = ${chartWidth} * ratio;
        canvas.height = ${chartHeight} * ratio;
        canvas.style.width='${chartWidth}px';
        canvas.style.height='${chartHeight}px';
        ctx.scale(ratio, ratio);
        new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: ${JSON.stringify(labels)},
            datasets: [{ data: ${JSON.stringify(values)}, backgroundColor: ${JSON.stringify(colors)}, borderWidth: 0 }]
          },
          options: {
            cutout: '45%',
            responsive: false,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } }
          }
        });
      </script>
    </body>
  </html>`;

  return (
    <View style={styles.pieChartContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <WebView
          originWhitelist={["*"]}
          source={{ html }}
          style={{ width: chartWidth, height: chartHeight, backgroundColor: 'transparent' }}
          androidLayerType="hardware"
          scrollEnabled={false}
        />
      </ScrollView>
    </View>
  );
};

/**
 * Horizontal Bar Chart - For comparing multiple metrics
 */
export const HorizontalBarChart: React.FC<{
  data: {
    label: string;
    value: number;
    color: string;
  }[];
  maxValue?: number;
}> = ({ data, maxValue = 100 }) => {
  const labels = data.map(d => d.label);
  const values = data.map(d => d.value);
  const colors = data.map(d => d.color);
  const rowHeight = 40;
  const chartHeight = Math.max(140, labels.length * rowHeight + 40);
  const chartWidth = Math.max(320, 16 * 16 * 10); // ensure readable width

  const html = `<!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="initial-scale=1, maximum-scale=1" />
      <style>
        html, body { margin:0; padding:0; background:#ffffff; }
        #wrap { width:${chartWidth}px; height:${chartHeight}px; }
        #c { width:${chartWidth}px; height:${chartHeight}px; }
      </style>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    </head>
    <body>
      <div id="wrap">
        <canvas id="c"></canvas>
      </div>
      <script>
        const ctx = document.getElementById('c').getContext('2d');
        const ratio = window.devicePixelRatio || 1;
        const canvas = document.getElementById('c');
        canvas.width = ${chartWidth} * ratio;
        canvas.height = ${chartHeight} * ratio;
        canvas.style.width='${chartWidth}px';
        canvas.style.height='${chartHeight}px';
        ctx.scale(ratio, ratio);
        new Chart(ctx, {
          type: 'bar',
          data: {
            labels: ${JSON.stringify(labels)},
            datasets: [{ data: ${JSON.stringify(values)}, backgroundColor: ${JSON.stringify(colors)}, borderRadius: 6 }]
          },
          options: {
            indexAxis: 'y',
            responsive: false,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: true } },
            scales: {
              x: { beginAtZero: true, max: ${maxValue}, grid: { color: '#e5e7eb' } },
              y: { grid: { display: false } }
            }
          }
        });
      </script>
    </body>
  </html>`;

  return (
    <View style={styles.horizontalChartContainer}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        style={{ width: chartWidth, height: chartHeight, backgroundColor: 'transparent' }}
        androidLayerType="hardware"
        scrollEnabled={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  // Bar Chart Styles
  chartContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.md,
  },
  chartBackground: {
    flexDirection: 'row',
    height: 240,
    marginBottom: SPACING.md,
  },
  yAxisLabels: {
    width: 30,
    justifyContent: 'space-between',
    paddingRight: SPACING.md,
  },
  yAxisLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    color: COLORS.light.textSecondary,
    fontWeight: '500',
    textAlign: 'right',
  },
  barsContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.sm,
  },
  barGroup: {
    alignItems: 'center',
  },
  barWrapper: {
    height: 200,
    justifyContent: 'flex-end',
    marginBottom: SPACING.md,
  },
  bar: {
    width: 40,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  barValueLabel: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '700',
  },
  barLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    color: COLORS.light.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
    maxWidth: 50,
  },
  xAxisLine: {
    height: 2,
    backgroundColor: COLORS.light.border,
  },

  // Progress Chart Styles
  progressContainer: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  circleWrapper: {
    position: 'relative',
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  circle: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 8,
  },
  circleCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentageText: {
    fontSize: TYPOGRAPHY.h2.fontSize,
    fontWeight: '700',
    color: COLORS.primary,
  },
  progressLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    color: COLORS.light.textSecondary,
    fontWeight: '600',
  },
  progressDetails: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    color: COLORS.light.textSecondary,
    fontWeight: '500',
  },

  // Line Chart Styles
  lineChartContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.md,
  },
  gridLine: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: COLORS.light.border,
  },
  dataPoint: {
    position: 'absolute',
    width: 10,
    height: 10,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  markValueLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  point: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  connectionLine: {
    position: 'absolute',
    height: 2,
    left: 4,
  },
  xAxisLabelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  xAxisLabelText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    color: COLORS.light.textSecondary,
    fontWeight: '500',
  },

  // Pie Chart Styles
  pieChartContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.md,
  },
  pieContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  pieDiagram: {
    position: 'relative',
    width: 160,
    height: 160,
  },
  pieSegment: {
    position: 'absolute',
  },
  pieCenterCircle: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.white,
    alignSelf: 'center',
    marginTop: -80,
  },
  pieLegend: {
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: SPACING.md,
  },
  legendLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    color: COLORS.light.text,
    fontWeight: '500',
  },

  // Horizontal Bar Chart Styles
  horizontalChartContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.md,
  },
  horizontalBarItem: {
    marginBottom: SPACING.lg,
  },
  horizontalBarLabel: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '600',
    color: COLORS.light.text,
    marginBottom: SPACING.sm,
  },
  horizontalBarBg: {
    height: 24,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  horizontalBar: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: SPACING.sm,
  },
  horizontalBarValue: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default {
  BarChart,
  CircularProgress,
  LineChart,
  PieChart,
  HorizontalBarChart,
};
