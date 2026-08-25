/**
 * 学生端角色扮演评价表 · 课堂即时反馈系统（对齐教师端 6 项口径）
 * Task 3 体检报告转述・角色扮演评价
 * 纯 Node.js 实现，无需安装任何依赖
 *
 * 本地启动：node server.js
 * 学生端：http://localhost:3000/
 * 教师大屏：http://localhost:3000/teacher.html
 * 部署到 Render 等 PaaS 时，端口读取 process.env.PORT
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 3000;
const TOTAL_STUDENTS = 24;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'submissions.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
};

/* ==================== 数据存储 ==================== */

let submissions = {}; // { seatNumber: { ...formData } }

function loadData() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    submissions = JSON.parse(raw);
  } catch (e) {
    submissions = {};
  }
}

function saveData() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(submissions, null, 2));
  } catch (e) {
    console.error('保存数据失败:', e.message);
  }
}

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

/* ==================== 统计计算（6 项，对齐教师端） ==================== */

function calculateStats() {
  const all = Object.values(submissions);
  const count = all.length;

  const submittedSeats = Object.keys(submissions).map(Number).sort((a, b) => a - b);
  const missingSeats = [];
  for (let i = 1; i <= TOTAL_STUDENTS; i++) {
    if (!submissions[i]) missingSeats.push(i);
  }

  return {
    total: count,
    expectedTotal: TOTAL_STUDENTS,
    seats: submittedSeats,
    missingSeats: missingSeats,
    items: [
      {
        id: 'q1',
        label: '适度、区间化表述',
        labelEn: 'Mild/range-based descriptions',
        type: 'count',
        identified: all.filter(s => parseInt(s.q1_count) >= 1).length,
        notIdentified: all.filter(s => parseInt(s.q1_count) < 1).length,
      },
      {
        id: 'q2',
        label: '健康指标清晰讲解',
        labelEn: 'Clear explanation of health indicators',
        type: 'yesno',
        yes: all.filter(s => s.q2_yesno === 'Yes').length,
        no: all.filter(s => s.q2_yesno === 'No').length,
      },
      {
        id: 'q3',
        label: '共情句式运用',
        labelEn: 'Empathy sentence patterns',
        type: 'count',
        identified: all.filter(s => parseInt(s.q3_count) >= 1).length,
        notIdentified: all.filter(s => parseInt(s.q3_count) < 1).length,
      },
      {
        id: 'q4',
        label: '主动问询沟通',
        labelEn: 'Active inquiries',
        type: 'count',
        identified: all.filter(s => parseInt(s.q4_count) >= 1).length,
        notIdentified: all.filter(s => parseInt(s.q4_count) < 1).length,
      },
      {
        id: 'q5',
        label: '太极拳恰当介绍',
        labelEn: 'Tai Chi introduced appropriately',
        type: 'yesno',
        yes: all.filter(s => s.q5_yesno === 'Yes').length,
        no: all.filter(s => s.q5_yesno === 'No').length,
      },
      {
        id: 'q6',
        label: '自然的文化表达',
        labelEn: 'Natural cultural expression',
        type: 'yesno',
        yes: all.filter(s => s.q6_yesno === 'Yes').length,
        no: all.filter(s => s.q6_yesno === 'No').length,
      },
    ],
  };
}

/* ==================== 模拟数据生成（6 项，与教师端预设一致） ==================== */

function generateDemoData() {
  const data = {};
  const ts = Date.now();

  const N = {
    q1_yes: ['"slightly above the normal range"', '"borderline high" — mild expression used',
             '"slightly elevated" — professional wording', 'used "a bit above reference range"'],
    q1_no:  ['said "high" directly, too blunt', 'used "abnormal" without softening',
             'no mild interval descriptions detected', 'missed borderline / slightly language'],
    q2_yes: ['clear flow: BP → LDL → lifestyle advice', 'step-by-step explanation, easy to follow',
             'logical structure from results to advice'],
    q2_no:  ['information felt scattered and abrupt', 'jumped between topics without transition'],
    q3_yes: ['"I totally get that you feel anxious" — good empathy',
             '"I understand your concern" — warm response',
             'acknowledged client anxiety before advising',
             '"Don\'t worry, let me explain" — comforting'],
    q4_yes: ['asked about daily diet and salt intake', 'inquired about exercise and sleep habits',
             'asked "What do you usually eat?" — good inquiry'],
    q4_no:  ['no active inquiry; jumped to conclusions', 'did not ask about lifestyle before advising'],
    q5_yes: ['introduced Tai Chi as Chinese wellness practice',
             'mentioned Tai Chi for health benefits', 'recommended traditional Chinese exercise'],
    q6_yes: ['Tai Chi mentioned naturally in lifestyle advice',
             'smooth cultural reference, not forced', 'cultural element blended into conversation'],
    q6_no:  ['cultural mention felt abrupt / forced', 'Tai Chi introduced too suddenly'],
  };

  function pick(arr, i) { return arr[i % arr.length]; }
  // 预设达成人数（与教师端静态展示一致）：
  const IDENTIFIED = { q1: 19, q3: 20, q4: 15 }; // 数字项：识别人数
  const YES = { q2: 16, q5: 18, q6: 17 };        // 单选：选 Yes 人数

  for (let seat = 1; seat <= 24; seat++) {
    const rec = { seatNumber: seat, timestamp: ts + seat };

    // q1 适度、区间化表述：seats 1-19 识别（19人）, 20-24 未识别
    if (seat <= IDENTIFIED.q1) {
      rec.q1_count = 1 + (seat % 3);
      rec.q1_notes = pick(N.q1_yes, seat);
    } else {
      rec.q1_count = 0;
      rec.q1_notes = pick(N.q1_no, seat);
    }

    // q2 健康指标清晰讲解：seats 1-16 Yes（16人）, 17-24 No
    if (seat <= YES.q2) {
      rec.q2_yesno = 'Yes';
      rec.q2_notes = pick(N.q2_yes, seat);
    } else {
      rec.q2_yesno = 'No';
      rec.q2_notes = pick(N.q2_no, seat);
    }

    // q3 共情句式运用：seats 1-20 识别（20人）, 21-24 未识别
    if (seat <= IDENTIFIED.q3) {
      rec.q3_count = 1 + (seat % 3);
      rec.q3_notes = pick(N.q3_yes, seat);
    } else {
      rec.q3_count = 0;
      rec.q3_notes = pick(N.q3_no ? N.q3_no : N.q1_no, seat);
    }

    // q4 主动问询沟通：seats 1-15 识别（15人）, 16-24 未识别
    if (seat <= IDENTIFIED.q4) {
      rec.q4_count = 1 + (seat % 2);
      rec.q4_notes = pick(N.q4_yes, seat);
    } else {
      rec.q4_count = 0;
      rec.q4_notes = pick(N.q4_no, seat);
    }

    // q5 太极拳恰当介绍：seats 1-18 Yes（18人）, 19-24 No
    if (seat <= YES.q5) {
      rec.q5_yesno = 'Yes';
      rec.q5_notes = pick(N.q5_yes, seat);
    } else {
      rec.q5_yesno = 'No';
      rec.q5_notes = pick(N.q6_no, seat);
    }

    // q6 自然的文化表达：seats 1-17 Yes（17人）, 18-24 No
    if (seat <= YES.q6) {
      rec.q6_yesno = 'Yes';
      rec.q6_notes = pick(N.q6_yes, seat);
    } else {
      rec.q6_yesno = 'No';
      rec.q6_notes = pick(N.q6_no, seat);
    }

    data[seat] = rec;
  }
  return data;
}

/* ==================== HTTP 工具函数 ==================== */

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { resolve({}); }
    });
    req.on('error', reject);
  });
}

function sendJSON(res, data, status) {
  res.writeHead(status || 200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function serveStatic(res, pathname) {
  let filePath = pathname === '/' ? '/index.html' : pathname;
  const fullPath = path.join(PUBLIC_DIR, filePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    sendJSON(res, { error: 'Forbidden' }, 403);
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      const htmlPath = fullPath + '.html';
      fs.readFile(htmlPath, (err2, data2) => {
        if (err2) {
          sendJSON(res, { error: 'Not Found: ' + pathname }, 404);
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(data2);
        }
      });
      return;
    }
    const ext = path.extname(fullPath);
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    res.end(data);
  });
}

/* ==================== HTTP 服务器 ==================== */

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ===== API 路由 =====

  if (pathname === '/api/submit' && method === 'POST') {
    const body = await readBody(req);
    const seat = parseInt(body.seatNumber);
    if (!seat || seat < 1 || seat > TOTAL_STUDENTS) {
      return sendJSON(res, { success: false, error: '座号无效，请选择 1-24' }, 400);
    }
    submissions[seat] = { ...body, seatNumber: seat, timestamp: Date.now() };
    saveData();
    return sendJSON(res, {
      success: true,
      seatNumber: seat,
      total: Object.keys(submissions).length,
    });
  }

  if (pathname === '/api/stats' && method === 'GET') {
    return sendJSON(res, calculateStats());
  }

  if (pathname === '/api/status' && method === 'GET') {
    const seat = parsedUrl.searchParams.get('seat');
    const result = {
      submitted: Object.keys(submissions).length,
      total: TOTAL_STUDENTS,
    };
    if (seat) {
      result.mySeat = parseInt(seat);
      result.mySubmitted = !!submissions[parseInt(seat)];
    }
    return sendJSON(res, result);
  }

  if (pathname === '/api/reset' && method === 'POST') {
    submissions = {};
    saveData();
    return sendJSON(res, { success: true, message: '全部数据已清空' });
  }

  if (pathname === '/api/demo' && method === 'POST') {
    submissions = generateDemoData();
    saveData();
    return sendJSON(res, {
      success: true,
      message: '模拟数据已加载（24人）',
      total: Object.keys(submissions).length,
    });
  }

  // 服务器信息（用浏览器实际访问的 host 生成公网二维码，兼容 Render 等 PaaS）
  if (pathname === '/api/info' && method === 'GET') {
    const host = req.headers.host;
    const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0];
    const base = `${proto}://${host}`;
    return sendJSON(res, {
      host: host,
      studentUrl: base,
      teacherUrl: base + '/teacher.html',
    });
  }

  // ===== 静态文件 =====
  serveStatic(res, pathname);
});

/* ==================== 启动 ==================== */

loadData();
server.listen(PORT, '0.0.0.0', () => {
  const external = process.env.RENDER_EXTERNAL_URL || '';
  console.log('');
  console.log('  ═══════════════════════════════════════════');
  console.log('   学生端角色扮演评价表 · 课堂即时反馈系统');
  console.log('  ═══════════════════════════════════════════');
  console.log('');
  if (external) {
    console.log('  ▸ 公网地址（部署环境）:');
    console.log('    ' + external);
    console.log('  ▸ 学生端: ' + external + '/');
    console.log('  ▸ 教师大屏: ' + external + '/teacher.html');
  } else {
    const ip = getLocalIP();
    console.log('  ▸ 学生端（本机/局域网）:');
    console.log('    http://' + ip + ':' + PORT);
    console.log('  ▸ 教师大屏:');
    console.log('    http://' + ip + ':' + PORT + '/teacher.html');
  }
  console.log('');
  console.log('  按 Ctrl+C 停止服务器');
  console.log('');
});
