const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ===== Data storage (in-memory) =====
// Key: student browserId, Value: submission object
const submissions = new Map();

// ===== API =====

// Student submit
app.post('/api/submit', (req, res) => {
  const { browserId, fields } = req.body;
  if (!browserId || !fields) {
    return res.status(400).json({ ok: false, msg: 'missing data' });
  }
  submissions.set(browserId, {
    browserId,
    timestamp: Date.now(),
    fields
  });
  res.json({ ok: true, msg: '评价表已提交！' });
});

// Teacher get stats
app.get('/api/stats', (req, res) => {
  const all = Array.from(submissions.values());
  const total = all.length;

  const stats = {
    totalParticipants: total,
    targetTotal: 24,
    items: {
      // 1. 使用柔和区间描述 (number >= 1)
      mildInterval: {
        label: '使用柔和区间描述',
        identified: all.filter(s => (s.fields.mildInterval?.count || 0) >= 1).length,
        total: total,
        type: 'number'
      },
      // 2. 信息讲解条理清晰 (Yes/No)
      logicalInfo: {
        label: '信息讲解条理清晰',
        yes: all.filter(s => s.fields.logicalInfo?.value === 'yes').length,
        no: all.filter(s => s.fields.logicalInfo?.value === 'no').length,
        total: total,
        type: 'yesno'
      },
      // 3. 共情句型运用 (number >= 1)
      empathyPatterns: {
        label: '共情句型运用',
        identified: all.filter(s => (s.fields.empathyPatterns?.count || 0) >= 1).length,
        total: total,
        type: 'number'
      },
      // 4. 有效主动问诊 (number >= 1)
      activeInquiry: {
        label: '有效主动问诊',
        identified: all.filter(s => (s.fields.activeInquiry?.count || 0) >= 1).length,
        total: total,
        type: 'number'
      },
      // 5. 沟通礼貌友好 (Yes/No)
      politeComm: {
        label: '沟通礼貌友好',
        yes: all.filter(s => s.fields.politeComm?.value === 'yes').length,
        no: all.filter(s => s.fields.politeComm?.value === 'no').length,
        total: total,
        type: 'yesno'
      },
      // 6. 主动介绍中华康养文化 (Yes/No)
      wellnessIntro: {
        label: '主动介绍中华康养文化',
        yes: all.filter(s => s.fields.wellnessIntro?.value === 'yes').length,
        no: all.filter(s => s.fields.wellnessIntro?.value === 'no').length,
        total: total,
        type: 'yesno'
      },
      // 7. 文化表达自然，无生硬植入 (Yes/No)
      naturalExpression: {
        label: '文化表达自然，无生硬植入',
        yes: all.filter(s => s.fields.naturalExpression?.value === 'yes').length,
        no: all.filter(s => s.fields.naturalExpression?.value === 'no').length,
        total: total,
        type: 'yesno'
      }
    }
  };

  res.json({ ok: true, stats });
});

// Load demo data
app.post('/api/demo', (req, res) => {
  submissions.clear();

  // Demo data distribution:
  // 1. mildInterval: 20 identified (>=1), 4 not (0)
  // 2. logicalInfo: 22 yes, 2 no
  // 3. empathyPatterns: 24 identified
  // 4. activeInquiry: 22 identified, 2 not
  // 5. politeComm: 24 yes
  // 6. wellnessIntro: 24 yes
  // 7. naturalExpression: 22 yes, 2 no

  const demoNotes = {
    mildInterval: 'Student observed clear usage of mild interval descriptions in the medical report.',
    logicalInfo: 'Information was well-organized and easy to follow.',
    empathyPatterns: 'Several empathetic expressions were noted during the role-play.',
    activeInquiry: 'Active questioning was observed to engage the patient.',
    politeComm: 'Communication remained courteous and professional throughout.',
    wellnessIntro: 'Chinese wellness concepts were introduced naturally.',
    naturalExpression: 'Cultural elements blended smoothly into the dialogue.'
  };

  for (let i = 0; i < 24; i++) {
    const id = `demo_${i}`;
    const fields = {
      // mildInterval: first 20 identified, last 4 not
      mildInterval: {
        count: i < 20 ? Math.floor(Math.random() * 3) + 1 : 0,
        notes: i < 20 ? demoNotes.mildInterval : 'Not clearly observed.'
      },
      // logicalInfo: first 22 yes, last 2 no
      logicalInfo: {
        value: i < 22 ? 'yes' : 'no',
        notes: i < 22 ? demoNotes.logicalInfo : 'Information needed better organization.'
      },
      // empathyPatterns: all 24 identified
      empathyPatterns: {
        count: Math.floor(Math.random() * 3) + 1,
        notes: demoNotes.empathyPatterns
      },
      // activeInquiry: first 22 identified, last 2 not
      activeInquiry: {
        count: i < 22 ? Math.floor(Math.random() * 2) + 1 : 0,
        notes: i < 22 ? demoNotes.activeInquiry : 'Limited active questioning.'
      },
      // politeComm: all 24 yes
      politeComm: {
        value: 'yes',
        notes: demoNotes.politeComm
      },
      // wellnessIntro: all 24 yes
      wellnessIntro: {
        value: 'yes',
        notes: demoNotes.wellnessIntro
      },
      // naturalExpression: first 22 yes, last 2 no
      naturalExpression: {
        value: i < 22 ? 'yes' : 'no',
        notes: i < 22 ? demoNotes.naturalExpression : 'Cultural content felt slightly forced.'
      }
    };

    submissions.set(id, {
      browserId: id,
      timestamp: Date.now() - (24 - i) * 1000,
      fields
    });
  }

  res.json({ ok: true, msg: 'Demo data loaded: 24 simulated students', count: 24 });
});

// Reset all data
app.post('/api/reset', (req, res) => {
  const count = submissions.size;
  submissions.clear();
  res.json({ ok: true, msg: `Cleared ${count} submissions` });
});

// Landing redirect
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n========================================`);
  console.log(`  Task3 Role-Play Evaluation System`);
  console.log(`  Server running on port ${PORT}`);
  console.log(`  Local:    http://localhost:${PORT}`);
  console.log(`  LAN:      http://[your-ip]:${PORT}`);
  console.log(`========================================\n`);
});
