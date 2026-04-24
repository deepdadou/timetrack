#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const os = require('os');

// ANSI Color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m'
};

// Data file path
const DATA_DIR = path.join(os.homedir(), '.timetrack');
const DATA_FILE = path.join(DATA_DIR, 'timers.json');

// Ensure data directory and file exist
function initData() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ timers: [], active: null }, null, 2));
  }
}

// Read data
function readData() {
  initData();
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  } catch (e) {
    return { timers: [], active: null };
  }
}

// Write data
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Format duration in human readable format
function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

// Format date
function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Get today's date range
function getTodayRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

// Get this week's date range
function getWeekRange() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return { start, end };
}

// Commands
function startTimer(project = 'default') {
  const data = readData();
  
  if (data.active) {
    console.log(`${colors.yellow}⚠ Timer already running for project: ${colors.cyan}${data.active.project}${colors.reset}`);
    console.log(`${colors.dim}Use 'timetrack stop' to stop it first.${colors.reset}`);
    return;
  }
  
  data.active = {
    project,
    startTime: Date.now()
  };
  
  writeData(data);
  console.log(`${colors.green}✓ Timer started${colors.reset} for project ${colors.cyan}${project}${colors.reset}`);
  console.log(`${colors.dim}Start time: ${formatDate(data.active.startTime)}${colors.reset}`);
}

function stopTimer() {
  const data = readData();
  
  if (!data.active) {
    console.log(`${colors.yellow}⚠ No active timer running${colors.reset}`);
    return;
  }
  
  const endTime = Date.now();
  const duration = endTime - data.active.startTime;
  
  const timer = {
    project: data.active.project,
    startTime: data.active.startTime,
    endTime,
    duration
  };
  
  data.timers.push(timer);
  data.active = null;
  writeData(data);
  
  console.log(`${colors.green}✓ Timer stopped${colors.reset} for project ${colors.cyan}${timer.project}${colors.reset}`);
  console.log(`${colors.dim}Duration: ${colors.yellow}${formatDuration(duration)}${colors.reset}`);
}

function showStatus() {
  const data = readData();
  
  if (!data.active) {
    console.log(`${colors.yellow}No active timer${colors.reset}`);
    return;
  }
  
  const currentDuration = Date.now() - data.active.startTime;
  
  console.log(`\n${colors.bright}${colors.bgBlue} ACTIVE TIMER ${colors.reset}\n`);
  console.log(`${colors.cyan}Project:${colors.reset} ${data.active.project}`);
  console.log(`${colors.cyan}Started:${colors.reset} ${formatDate(data.active.startTime)}`);
  console.log(`${colors.cyan}Duration:${colors.reset} ${colors.yellow}${formatDuration(currentDuration)}${colors.reset}`);
  console.log();
}

function showLog(filter = 'today', projectName = null) {
  const data = readData();
  let timers = data.timers;
  
  // Filter by project if specified
  if (projectName) {
    timers = timers.filter(t => t.project === projectName);
  }
  
  // Filter by time range
  let timeFilter = '';
  if (filter === 'today') {
    const range = getTodayRange();
    timers = timers.filter(t => t.startTime >= range.start.getTime());
    timeFilter = 'Today';
  } else if (filter === 'week') {
    const range = getWeekRange();
    timers = timers.filter(t => t.startTime >= range.start.getTime());
    timeFilter = 'This Week';
  } else {
    timeFilter = 'All Time';
  }
  
  if (timers.length === 0) {
    console.log(`${colors.yellow}No timer entries found${filter !== 'all' ? ` for ${timeFilter}` : ''}${colors.reset}`);
    return;
  }
  
  console.log(`\n${colors.bright}${colors.bgGreen} TIME LOG: ${timeFilter.toUpperCase()} ${colors.reset}\n`);
  
  let totalDuration = 0;
  timers.forEach((timer, index) => {
    totalDuration += timer.duration;
    console.log(`${colors.dim}${String(index + 1).padStart(3)}.${colors.reset} ${colors.cyan}${timer.project.padEnd(15)}${colors.reset} ${formatDuration(timer.duration).padStart(12)} ${colors.dim}${formatDate(timer.startTime)}${colors.reset}`);
  });
  
  console.log(`${colors.dim}${'─'.repeat(50)}${colors.reset}`);
  console.log(`${colors.bright}Total:${colors.reset} ${colors.yellow}${formatDuration(totalDuration)}${colors.reset} across ${timers.length} entries\n`);
}

function showReport() {
  const data = readData();
  
  if (data.timers.length === 0) {
    console.log(`${colors.yellow}No timer data available${colors.reset}`);
    return;
  }
  
  // Group by project
  const byProject = {};
  data.timers.forEach(timer => {
    if (!byProject[timer.project]) {
      byProject[timer.project] = {
        totalDuration: 0,
        count: 0
      };
    }
    byProject[timer.project].totalDuration += timer.duration;
    byProject[timer.project].count++;
  });
  
  console.log(`\n${colors.bright}${colors.bgMagenta} REPORT: BY PROJECT ${colors.reset}\n`);
  
  const projects = Object.keys(byProject).sort((a, b) => byProject[b].totalDuration - byProject[a].totalDuration);
  
  projects.forEach(project => {
    const stats = byProject[project];
    console.log(`${colors.cyan}${project.padEnd(15)}${colors.reset} ${colors.yellow}${formatDuration(stats.totalDuration).padStart(12)}${colors.reset} ${colors.dim}(${stats.count} sessions)${colors.reset}`);
  });
  
  const totalDuration = data.timers.reduce((sum, t) => sum + t.duration, 0);
  console.log(`${colors.dim}${'─'.repeat(50)}${colors.reset}`);
  console.log(`${colors.bright}Grand Total:${colors.reset} ${colors.yellow}${formatDuration(totalDuration)}${colors.reset} across ${projects.length} projects\n`);
}

function exportData(format = 'json') {
  const data = readData();
  
  if (data.timers.length === 0) {
    console.log(`${colors.yellow}No timer data to export${colors.reset}`);
    return;
  }
  
  if (format === 'json') {
    const outputPath = path.join(DATA_DIR, 'export.json');
    fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
    console.log(`${colors.green}✓ Data exported to ${outputPath}${colors.reset}`);
  } else if (format === 'csv') {
    const outputPath = path.join(DATA_DIR, 'export.csv');
    const headers = 'Project,Start Time,End Time,Duration (seconds)';
    const rows = data.timers.map(t => {
      return `${t.project},${new Date(t.startTime).toISOString()},${new Date(t.endTime).toISOString()},${Math.floor(t.duration / 1000)}`;
    });
    fs.writeFileSync(outputPath, [headers, ...rows].join('\n'));
    console.log(`${colors.green}✓ Data exported to ${outputPath}${colors.reset}`);
  } else {
    console.log(`${colors.red}Unknown format: ${format}. Use 'json' or 'csv'.${colors.reset}`);
  }
}

function showHelp() {
  console.log(`
${colors.bright}${colors.cyan}timetrack${colors.reset} - Simple time tracking CLI

${colors.yellow}Usage:${colors.reset}
  timetrack <command> [options]

${colors.yellow}Commands:${colors.reset}
  ${colors.green}start${colors.reset} [project]    Start a timer for a project (default: "default")
  ${colors.green}stop${colors.reset}              Stop the current timer
  ${colors.green}status${colors.reset}             Show the active timer status
  ${colors.green}log${colors.reset} [filter]       Show time log
                      Filters: today, week, all (default: today)
  ${colors.green}report${colors.reset}             Show summary by project
  ${colors.green}export${colors.reset} [format]    Export data as json or csv (default: json)

${colors.yellow}Examples:${colors.reset}
  timetrack start my-project
  timetrack stop
  timetrack status
  timetrack log today
  timetrack log week
  timetrack log all
  timetrack report
  timetrack export csv

${colors.dim}Data stored in: ${DATA_FILE}${colors.reset}
`);
}

// Main
const args = process.argv.slice(2);
const command = args[0] || 'help';

switch (command) {
  case 'start':
    startTimer(args[1] || 'default');
    break;
  case 'stop':
    stopTimer();
    break;
  case 'status':
    showStatus();
    break;
  case 'log':
    if (args[1] && ['today', 'week', 'all'].includes(args[1])) {
      showLog(args[1], args[2]);
    } else {
      showLog('today', args[1]);
    }
    break;
  case 'report':
    showReport();
    break;
  case 'export':
    exportData(args[1] || 'json');
    break;
  case 'help':
  case '--help':
  case '-h':
    showHelp();
    break;
  default:
    console.log(`${colors.red}Unknown command: ${command}${colors.reset}`);
    showHelp();
    process.exit(1);
}
