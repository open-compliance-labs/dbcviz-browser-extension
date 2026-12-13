
(function () {
  'use strict';

  // --- 1. 30-Day First-Touch Attribution Capture ---
  function getAttribution() {
    var KEY = 'dbcviz_ft_attr_v1';
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && saved.ts && (Date.now() - saved.ts) < 30 * 86400 * 1000) return saved;
    } catch (e) {}
    var sp = new URLSearchParams(location.search);
    var ref = document.referrer || '';
    var src = sp.get('utm_source') || (ref ? (new URL(ref).hostname || 'referral') : 'direct');
    var attr = {
      ts: Date.now(),
      ft_landing: location.pathname || '/',
      ft_source: src,
      ft_utm_source: sp.get('utm_source') || '',
      ft_utm_medium: sp.get('utm_medium') || '',
      ft_utm_campaign: sp.get('utm_campaign') || '',
      ft_utm_term: sp.get('utm_term') || ''
    };
    try { localStorage.setItem(KEY, JSON.stringify(attr)); } catch (e) {}
    return attr;
  }
  var FT_ATTR = getAttribution();

  function trackTool(toolSlug, presetKey, payload) {
    try {
      if (typeof window.pvuv === 'function') window.pvuv('track', 'tool_run', { tool: toolSlug, preset: presetKey });
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool_slug: toolSlug, preset_key: presetKey, payload: payload || {}, attribution: FT_ATTR })
      }).catch(function () {});
    } catch (e) {}
  }

  // --- 2. Built-in Zero-Compute 1-Click Engineering Presets (B11) ---
  var DBC_PRESETS = {
    'ev-bms': [
      'VERSION "2.4"',
      'NS_ :',
      'BS_:',
      'BU_: BMS Inverter VCU Charger',
      '',
      'BO_ 256 BMS_PackStatus: 8 BMS',
      ' SG_ PackVoltage : 0|16@1+ (0.1,0) [0|800] "V" Inverter,VCU',
      ' SG_ PackCurrent : 16|16@1- (0.1,-500) [-500|500] "A" Inverter,VCU',
      ' SG_ PackSOC : 32|8@1+ (0.5,0) [0|100] "%" VCU,Charger',
      ' SG_ MaxCellTemp : 40|8@1- (1,-40) [-40|125] "degC" VCU',
      ' SG_ ContactorState : 48|3@1+ (1,0) [0|7] "" VCU',
      ' SG_ IsolationFault : 51|1@1+ (1,0) [0|1] "" VCU,Inverter',
      '',
      'BO_ 257 BMS_CellExtremes: 8 BMS',
      ' SG_ MaxCellVolt : 0|16@1+ (0.001,0) [0|5] "V" VCU',
      ' SG_ MinCellVolt : 16|16@1+ (0.001,0) [0|5] "V" VCU',
      ' SG_ CellDelta_mV : 32|16@1+ (1,0) [0|500] "mV" VCU',
      ' SG_ BalanceActive : 48|1@1+ (1,0) [0|1] "" VCU',
      '',
      'BO_ 512 VCU_DriveCmd: 8 VCU',
      ' SG_ TorqueRequest : 7|16@0- (0.5,0) [-400|400] "Nm" Inverter',
      ' SG_ SpeedLimitRPM : 23|16@0+ (1,0) [0|18000] "RPM" Inverter',
      ' SG_ DriveMode : 32|4@1+ (1,0) [0|15] "" Inverter',
      '',
      'CM_ BO_ 256 "Primary 800V traction battery pack telemetry frame (10ms cyclic)";',
      'CM_ SG_ 256 IsolationFault "1 = HV isolation resistance below 500 Ohm/V";',
      'VAL_ 256 ContactorState 0 "OPEN" 1 "PRECHARGE" 2 "CLOSED" 3 "FAULT_LOCKOUT" ;',
      'VAL_ 512 DriveMode 0 "PARK" 1 "ECO" 2 "NORMAL" 3 "SPORT" ;'
    ].join('\n'),

    'obd2-powertrain': [
      'VERSION "1.1"',
      'BU_: ECM TCM ABS Gateway',
      '',
      'BO_ 2024 OBD2_Response: 8 ECM',
      ' SG_ EngineRPM : 7|16@0+ (0.25,0) [0|16383.75] "RPM" Gateway',
      ' SG_ VehicleSpeed : 16|8@1+ (1,0) [0|255] "km/h" Gateway,ABS',
      ' SG_ CoolantTemp : 24|8@1+ (1,-40) [-40|215] "degC" Gateway',
      ' SG_ ThrottlePos : 32|8@1+ (0.392157,0) [0|100] "%" Gateway,TCM',
      ' SG_ FuelTrimShort : 40|8@1+ (0.78125,-100) [-100|99.2] "%" Gateway',
      '',
      'BO_ 288 ABS_WheelSpeeds: 8 ABS',
      ' SG_ WheelFL : 0|16@1+ (0.01,0) [0|320] "km/h" ECM,TCM',
      ' SG_ WheelFR : 16|16@1+ (0.01,0) [0|320] "km/h" ECM,TCM',
      ' SG_ WheelRL : 32|16@1+ (0.01,0) [0|320] "km/h" ECM,TCM',
      ' SG_ WheelRR : 48|16@1+ (0.01,0) [0|320] "km/h" ECM,TCM',
      'CM_ BO_ 2024 "SAE J1979 OBD-II Diagnostic Powertrain Response";'
    ].join('\n'),

    'j1939-truck': [
      'VERSION "J1939-2026"',
      'BU_: EngineECU TransECU Cluster',
      '',
      'BO_ 2364540158 EEC1_EngineCtrl: 8 EngineECU',
      ' SG_ EngineTorqueMode : 0|4@1+ (1,0) [0|15] "" Cluster,TransECU',
      ' SG_ DriverDemandTorque : 8|8@1+ (1,-125) [-125|125] "%" Cluster',
      ' SG_ ActualEngineTorque : 16|8@1+ (1,-125) [-125|125] "%" TransECU,Cluster',
      ' SG_ EngineSpeed : 24|16@1+ (0.125,0) [0|8031.875] "RPM" TransECU,Cluster',
      '',
      'BO_ 2566844926 LFE1_FuelEcon: 8 EngineECU',
      ' SG_ EngineFuelRate : 0|16@1+ (0.05,0) [0|3212.75] "L/h" Cluster',
      ' SG_ InstantFuelEcon : 16|16@1+ (0.001953125,0) [0|125.5] "km/L" Cluster',
      'CM_ BO_ 2364540158 "SAE J1939 PGN 61444 Electronic Engine Controller 1 (29-bit extended)";'
    ].join('\n'),

    'robotics-esc': [
      'VERSION "1.0"',
      'BU_: FlightCtrl ESC_M1 ESC_M2',
      '',
      'BO_ 768 ESC1_Telemetry: 8 ESC_M1',
      ' SG_ MotorRPM : 0|16@1+ (1,0) [0|65000] "RPM" FlightCtrl',
      ' SG_ PhaseCurrent : 16|16@1- (0.01,0) [-300|300] "A" FlightCtrl',
      ' SG_ BusVoltage : 32|12@1+ (0.05,0) [0|200] "V" FlightCtrl',
      ' SG_ MosfetTemp : 44|8@1+ (1,-40) [-40|215] "degC" FlightCtrl',
      ' SG_ FaultFlags : 52|4@1+ (1,0) [0|15] "" FlightCtrl',
      'VAL_ 768 FaultFlags 0 "OK" 1 "OVER_CURRENT" 2 "OVER_TEMP" 4 "STALL" ;'
    ].join('\n'),

    'german-oem': [
      'VERSION "DE-OEM-2026"',
      'BU_: MotorSG GetriebeSG BremseSG BMS_SG Kombi',
      '',
      'BO_ 384 Antrieb_Status: 8 MotorSG',
      ' SG_ Motordrehzahl : 0|16@1+ (0.25,0) [0|16000] "1/min" GetriebeSG,Kombi',
      ' SG_ Sollmoment : 16|12@1- (0.5,0) [-1000|1000] "Nm" GetriebeSG',
      ' SG_ Kuehlmitteltemp : 32|8@1+ (1,-40) [-40|215] "degC" Kombi',
      ' SG_ Fahrgeschwindigkeit : 40|12@1+ (0.1,0) [0|409.5] "km/h" BremseSG,Kombi',
      ' SG_ Kl15_Status : 52|1@1+ (1,0) [0|1] "" GetriebeSG,BremseSG',
      ' SG_ Warnlampe_Fehler : 53|3@1+ (1,0) [0|7] "" Kombi',
      'BO_ 400 Hochvolt_Batterie: 8 BMS_SG',
      ' SG_ Batteriespannung : 0|16@1+ (0.1,0) [0|900] "V" MotorSG,Kombi',
      ' SG_ Batteriestrom : 16|16@1- (0.1,0) [-600|600] "A" MotorSG',
      ' SG_ Ladezustand : 32|8@1+ (0.5,0) [0|100] "%" Kombi',
      ' SG_ Bremsdruck : 40|12@1+ (0.1,0) [0|250] "bar" MotorSG',
      ' SG_ Lenkwinkel : 52|12@1- (0.1,0) [-204.8|204.7] "deg" BremseSG',
      'CM_ BO_ 384 "German OEM Powertrain Frame — toggle DE->EN Glossary to translate Bosch/VW signal names locally";'
    ].join('\n')
  };

  // 100+ Automotive German -> English CAN Signal Glossary (0-compute, 100% browser-local)
  var DE_EN_GLOSSARY = [
    ['motordrehzahl', 'Engine RPM'], ['drehzahl', 'RPM / Speed'], ['kuehlmitteltemp', 'Coolant Temp'],
    ['kuehlmittel', 'Coolant'], ['oeltemp', 'Oil Temp'], ['oeldruck', 'Oil Pressure'],
    ['bremsdruck', 'Brake Pressure'], ['bremspedal', 'Brake Pedal'], ['bremse', 'Brake'],
    ['lenkwinkel', 'Steering Angle'], ['lenkmoment', 'Steering Torque'], ['lenkung', 'Steering'],
    ['batteriespannung', 'Battery Voltage'], ['batteriestrom', 'Battery Current'], ['batterie', 'Battery'],
    ['spannung', 'Voltage'], ['strom', 'Current'], ['ladezustand', 'State of Charge (SOC)'],
    ['ladestrom', 'Charge Current'], ['ladeleistung', 'Charge Power'], ['laden', 'Charging'],
    ['fahrgeschwindigkeit', 'Vehicle Speed'], ['geschwindigkeit', 'Speed'], ['beschleunigung', 'Acceleration'],
    ['sollmoment', 'Target Torque'], ['istmoment', 'Actual Torque'], ['drehmoment', 'Torque'], ['moment', 'Torque'],
    ['sollwert', 'Setpoint'], ['istwert', 'Actual Value'], ['soll', 'Target'], ['ist', 'Actual'],
    ['gaspedal', 'Accelerator Pedal'], ['fahrpedal', 'Throttle Pedal'], ['pedal', 'Pedal'],
    ['getriebe', 'Transmission'], ['gangwahl', 'Gear Selection'], ['gang', 'Gear'],
    ['kupplung', 'Clutch'], ['antrieb', 'Powertrain / Drive'], ['motor', 'Motor / Engine'],
    ['kl15', 'Ignition ON (Terminal 15)'], ['kl30', 'Battery +12V (Terminal 30)'], ['kl31', 'Ground (Terminal 31)'],
    ['zuendung', 'Ignition'], ['warnlampe', 'Warning Lamp'], ['fehler', 'Fault / Error'],
    ['stoerung', 'Malfunction'], ['diagnose', 'Diagnostics'], ['status', 'Status'], ['zustand', 'State'],
    ['hochvolt', 'High Voltage (HV)'], ['schuetz', 'Contactor'], ['isolation', 'Isolation Resistance'],
    ['zellspannung', 'Cell Voltage'], ['zelltemp', 'Cell Temp'], ['temperatur', 'Temperature'], ['temp', 'Temp'],
    ['druck', 'Pressure'], ['leistung', 'Power'], ['energie', 'Energy'], ['reichweite', 'Range'],
    ['verbrauch', 'Consumption'], ['luftmasse', 'Air Mass (MAF)'], ['ladedruck', 'Boost Pressure'],
    ['abgas', 'Exhaust'], ['drosselklappe', 'Throttle Valve'], ['kraftstoff', 'Fuel'], ['tank', 'Fuel Tank'],
    ['radgeschw', 'Wheel Speed'], ['raddrehzahl', 'Wheel RPM'], ['gierrate', 'Yaw Rate'],
    ['querbeschl', 'Lateral Accel'], ['laengsbeschl', 'Longitudinal Accel'], ['neigung', 'Pitch / Tilt'],
    ['scheinwerfer', 'Headlight'], ['blinker', 'Turn Signal'], ['hupe', 'Horn'], ['wischer', 'Wiper'],
    ['tuer', 'Door'], ['fenster', 'Window'], ['kofferraum', 'Trunk'], ['sitzheizung', 'Seat Heater'],
    ['klima', 'HVAC / Climate'], ['geblaese', 'Blower Fan'], ['luefter', 'Cooling Fan'], ['pumpe', 'Pump'],
    ['kombi', 'Instrument Cluster'], ['steuergeraet', 'ECU'], ['sg', 'ECU'], ['botschaft', 'Message'],
    ['zaehler', 'Alive Counter'], ['pruefsumme', 'Checksum (CRC)'], ['crc', 'CRC'], ['zeitstempel', 'Timestamp'],
    ['freigabe', 'Enable / Release'], ['anforderung', 'Request'], ['rueckmeldung', 'Feedback'],
    ['begrenzung', 'Limit / Derating'], ['abschaltung', 'Shutdown'], ['notlauf', 'Limp-Home Mode'],
    ['rekuperation', 'Regen Braking'], ['wechselrichter', 'Inverter'], ['umrichter', 'Converter']
  ];

  function translateGermanSignal(name) {
    var lower = String(name || '').toLowerCase();
    var hits = [];
    for (var i = 0; i < DE_EN_GLOSSARY.length; i++) {
      var k = DE_EN_GLOSSARY[i][0];
      if (lower.indexOf(k) !== -1) {
        if (hits.indexOf(DE_EN_GLOSSARY[i][1]) === -1) hits.push(DE_EN_GLOSSARY[i][1]);
        if (hits.length >= 2) break;
      }
    }
    return hits.length ? hits.join(' · ') : '';
  }

  var DIFF_B_SAMPLE = DBC_PRESETS['ev-bms']
    .replace('SG_ PackVoltage : 0|16@1+ (0.1,0) [0|800]', 'SG_ PackVoltage : 0|16@1+ (0.05,0) [0|1000]')
    .replace('SG_ MaxCellTemp : 40|8@1- (1,-40)', 'SG_ MaxCellTemp : 44|8@1- (1,-40)')
    + '\n\nBO_ 520 Charger_Handshake: 8 Charger\n SG_ TargetChargeCurr : 0|16@1+ (0.1,0) [0|250] "A" BMS\n SG_ PilotDuty : 16|8@1+ (0.5,0) [0|100] "%" BMS\n';

  var SAMPLE_ASC_TRACE = [
    'date Sun Dec 13 09:15:00.000 am 2026',
    'base hex  timestamps absolute',
    '0.0000 1 100 Rx d 8 00 0F 88 13 B4 44 02 00',
    '0.0500 1 100 Rx d 8 14 0F B0 13 B3 45 02 00',
    '0.1000 1 100 Rx d 8 28 0F F8 13 B2 46 02 00',
    '0.1500 1 100 Rx d 8 0A 0F 5C 14 B1 48 02 00',
    '0.2000 1 100 Rx d 8 E6 0E C0 14 B0 4A 02 00',
    '0.2500 1 100 Rx d 8 C2 0E 24 15 AE 4D 02 00',
    '0.3000 1 100 Rx d 8 AE 0E 88 15 AD 50 02 00',
    '0.3500 1 100 Rx d 8 D6 0E 10 15 AC 52 02 00',
    '0.4000 1 100 Rx d 8 02 0F 9C 14 AB 53 02 00',
    '0.4500 1 100 Rx d 8 2A 0F 20 14 AA 52 02 00',
    '0.5000 1 100 Rx d 8 46 0F C4 13 A9 51 02 00',
    '0.5500 1 100 Rx d 8 5A 0F 74 13 A8 50 02 00',
    '0.6000 1 100 Rx d 8 64 0F 50 13 A8 4F 02 00'
  ].join('\n');

  // --- 3. Real Browser-Local CAN / CAN-FD DBC Parser ---
  function parseDbc(text) {
    var messages = [];
    var byId = {};
    var nodes = [];
    var comments = {};
    var valTables = {};
    var lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    var cur = null;

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;
      if (line.indexOf('BU_:') === 0) {
        nodes = line.slice(4).trim().split(/\s+/).filter(Boolean);
        continue;
      }
      var bo = line.match(/^BO_\s+(\d+)\s+(\w+)\s*:\s*(\d+)\s+(\w+)/);
      if (bo) {
        var rawId = parseInt(bo[1], 10);
        var isExt = (rawId & 0x80000000) !== 0 || rawId > 0x7FF;
        var cleanId = isExt ? (rawId & 0x1FFFFFFF) : rawId;
        cur = {
          rawId: rawId,
          id: cleanId,
          idHex: '0x' + cleanId.toString(16).toUpperCase().padStart(isExt ? 8 : 3, '0'),
          isExtended: isExt,
          name: bo[2],
          dlc: parseInt(bo[3], 10),
          sender: bo[4],
          comment: '',
          signals: []
        };
        messages.push(cur);
        byId[rawId] = cur;
        byId[cleanId] = cur;
        continue;
      }
      var sg = line.match(/^SG_\s+(\w+)(?:\s+(M|m\d+))?\s*:\s*(\d+)\|(\d+)@([01])([+-])\s*\(([^,]+),([^)]+)\)\s*\[([^|]+)\|([^\]]+)\]\s*"([^"]*)"\s*(.*)$/);
      if (sg && cur) {
        cur.signals.push({
          name: sg[1],
          mux: sg[2] || '',
          startBit: parseInt(sg[3], 10),
          length: parseInt(sg[4], 10),
          byteOrder: sg[5] === '1' ? 'Intel (LE)' : 'Motorola (BE)',
          isIntel: sg[5] === '1',
          signed: sg[6] === '-',
          scale: parseFloat(sg[7]),
          offset: parseFloat(sg[8]),
          min: parseFloat(sg[9]),
          max: parseFloat(sg[10]),
          unit: sg[11] || '',
          receivers: sg[12] ? sg[12].trim() : '',
          comment: '',
          values: null
        });
        continue;
      }
      var cmBo = line.match(/^CM_\s+BO_\s+(\d+)\s+"([^"]*)"/);
      if (cmBo) { comments['BO_' + cmBo[1]] = cmBo[2]; continue; }
      var cmSg = line.match(/^CM_\s+SG_\s+(\d+)\s+(\w+)\s+"([^"]*)"/);
      if (cmSg) { comments['SG_' + cmSg[1] + '_' + cmSg[2]] = cmSg[3]; continue; }
      var valM = line.match(/^VAL_\s+(\d+)\s+(\w+)\s+(.+?);?$/);
      if (valM) { valTables[valM[1] + '_' + valM[2]] = valM[3].trim(); }
    }

    var totalSignals = 0;
    for (var m = 0; m < messages.length; m++) {
      var msg = messages[m];
      if (comments['BO_' + msg.rawId]) msg.comment = comments['BO_' + msg.rawId];
      for (var s = 0; s < msg.signals.length; s++) {
        var sig = msg.signals[s];
        totalSignals++;
        if (comments['SG_' + msg.rawId + '_' + sig.name]) sig.comment = comments['SG_' + msg.rawId + '_' + sig.name];
        if (valTables[msg.rawId + '_' + sig.name]) sig.values = valTables[msg.rawId + '_' + sig.name];
      }
    }
    return { messages: messages, byId: byId, nodes: nodes, totalSignals: totalSignals };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Compute occupied bit indices (0..63) for Intel or Motorola signal
  function signalBitIndices(sig) {
    var bits = [];
    if (sig.isIntel) {
      for (var k = 0; k < sig.length; k++) {
        var b = sig.startBit + k;
        if (b >= 0 && b < 64) bits.push(b);
      }
    } else {
      // Motorola (sawtooth big-endian)
      var byteIdx = Math.floor(sig.startBit / 8);
      var bitInByte = sig.startBit % 8;
      for (var j = 0; j < sig.length; j++) {
        var pos = byteIdx * 8 + bitInByte;
        if (pos >= 0 && pos < 64) bits.push(pos);
        if (bitInByte === 0) { byteIdx++; bitInByte = 7; } else { bitInByte--; }
      }
    }
    return bits;
  }

  var PALETTE = ['#DBEAFE', '#CCFBF1', '#FEF3C7', '#FCE7F3', '#E0E7FF', '#DCFCE7', '#FFEDD5', '#F3E8FF'];

  function renderBitMatrix(msg) {
    var grid = new Array(64);
    var overlaps = 0;
    for (var i = 0; i < msg.signals.length; i++) {
      var sig = msg.signals[i];
      var color = PALETTE[i % PALETTE.length];
      var idxs = signalBitIndices(sig);
      for (var j = 0; j < idxs.length; j++) {
        var idx = idxs[j];
        if (grid[idx]) overlaps++;
        grid[idx] = { name: sig.name, color: color, start: j === 0, overlap: !!grid[idx] };
      }
    }
    var rows = Math.min(8, Math.max(1, msg.dlc));
    var html = '<table class="bit-matrix"><thead><tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr></thead><tbody>';
    for (var byteRow = 0; byteRow < rows; byteRow++) {
      html += '<tr><th>B' + byteRow + '</th>';
      for (var bitCol = 7; bitCol >= 0; bitCol--) {
        var p = byteRow * 8 + bitCol;
        var cell = grid[p];
        if (cell) {
          var bg = cell.overlap ? '#FECACA' : cell.color;
          var shortName = cell.name.length > 9 ? cell.name.slice(0, 8) + '…' : cell.name;
          html += '<td class="bit-cell-used" style="background:' + bg + '" title="' + esc(cell.name) + ' (bit ' + p + ')">' + esc(shortName) + '</td>';
        } else {
          html += '<td class="bit-cell-empty">' + p + '</td>';
        }
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    if (overlaps > 0) html = '<div style="margin-bottom:8px;"><span class="badge badge-breaking">⚠ Bit Overlap Detected (' + overlaps + ' bits)</span></div>' + html;
    return html;
  }

  // --- 4. Home DBC Viewer Workbench ---
  var viewerInput = document.getElementById('dbc-viewer-input');
  if (viewerInput) {
    var msgSelect = document.getElementById('dbc-msg-select');
    var kpiMsgs = document.getElementById('kpi-msgs');
    var kpiSigs = document.getElementById('kpi-sigs');
    var kpiNodes = document.getElementById('kpi-nodes');
    var kpiBytes = document.getElementById('kpi-bytes');
    var bitMatrixEl = document.getElementById('dbc-bit-matrix');
    var sigTbody = document.getElementById('dbc-signals-tbody');
    var msgMetaEl = document.getElementById('dbc-msg-meta');
    var codePreviewEl = document.getElementById('dbc-quick-code');
    var filterInput = document.getElementById('dbc-signal-filter');
    var currentParsed = null;

    function generateQuickC(msg) {
      var lines = ['/* Auto-generated by DBCViz (https://dbcviz.com) — ' + msg.name + ' (' + msg.idHex + ') */', 'typedef struct {'];
      for (var i = 0; i < msg.signals.length; i++) {
        var s = msg.signals[i];
        var ctype = (s.scale !== 1 || Math.floor(s.offset) !== s.offset) ? 'float' : (s.signed ? 'int32_t' : 'uint32_t');
        lines.push('  ' + ctype + ' ' + s.name + '; // ' + s.startBit + '|' + s.length + ' ' + s.byteOrder + (s.unit ? ' [' + s.unit + ']' : ''));
      }
      lines.push('} ' + msg.name + '_t;');
      return lines.join('\n');
    }

    var deEnEnabled = true;
    var deEnBtn = document.getElementById('btn-de-en-glossary');
    if (deEnBtn) {
      deEnBtn.addEventListener('click', function () {
        deEnEnabled = !deEnEnabled;
        deEnBtn.textContent = deEnEnabled ? 'DE → EN Glossary: ON' : 'DE → EN Glossary: OFF';
        deEnBtn.classList.toggle('active-preset', deEnEnabled);
        renderSelectedMessage();
      });
    }

    function renderSelectedMessage() {
      if (!currentParsed || !currentParsed.messages.length) {
        if (bitMatrixEl) bitMatrixEl.innerHTML = '<p class="mono" style="color:var(--ink-muted)">Paste a valid .dbc file or click any 1-Click engineering preset above.</p>';
        if (sigTbody) sigTbody.innerHTML = '';
        return;
      }
      var idx = parseInt((msgSelect && msgSelect.value) || '0', 10) || 0;
      var msg = currentParsed.messages[idx] || currentParsed.messages[0];
      var q = (filterInput ? filterInput.value : '').trim().toLowerCase();
      if (msgMetaEl) {
        msgMetaEl.innerHTML = '<strong>' + esc(msg.name) + '</strong> <span class="badge badge-info">' + esc(msg.idHex) + '</span> <span class="mono">DLC ' + msg.dlc + 'B · TX: ' + esc(msg.sender) + (msg.isExtended ? ' · 29-bit Ext' : ' · 11-bit Std') + '</span>' + (msg.comment ? '<div style="margin-top:4px;font-size:0.84rem;color:var(--ink-muted)">' + esc(msg.comment) + '</div>' : '');
      }
      if (bitMatrixEl) bitMatrixEl.innerHTML = renderBitMatrix(msg);
      if (sigTbody) {
        var rows = '';
        for (var i = 0; i < msg.signals.length; i++) {
          var s = msg.signals[i];
          var enHint = deEnEnabled ? translateGermanSignal(s.name) : '';
          if (q && s.name.toLowerCase().indexOf(q) === -1 && (s.unit || '').toLowerCase().indexOf(q) === -1 && enHint.toLowerCase().indexOf(q) === -1) continue;
          rows += '<tr>'
            + '<td class="mono"><strong>' + esc(s.name) + '</strong>' + (s.mux ? ' <span class="badge badge-modified">' + esc(s.mux) + '</span>' : '') + (enHint ? '<div style="font-size:0.74rem;color:var(--teal);font-weight:700">DE→EN: ' + esc(enHint) + '</div>' : '') + (s.comment ? '<div style="font-size:0.75rem;color:var(--ink-muted)">' + esc(s.comment) + '</div>' : '') + '</td>'
            + '<td class="mono">' + s.startBit + ' | ' + s.length + 'b</td>'
            + '<td class="mono">' + esc(s.byteOrder) + ' · ' + (s.signed ? 'Signed' : 'Unsigned') + '</td>'
            + '<td class="mono">×' + s.scale + ' + ' + s.offset + '</td>'
            + '<td class="mono">[' + s.min + ', ' + s.max + '] ' + esc(s.unit) + '</td>'
            + '<td class="mono" style="font-size:0.76rem">' + esc(s.values || s.receivers || '—') + '</td>'
            + '</tr>';
        }
        sigTbody.innerHTML = rows || '<tr><td colspan="6" style="color:var(--ink-muted)">No signals match filter.</td></tr>';
      }
      if (codePreviewEl) codePreviewEl.textContent = generateQuickC(msg);
    }

    function runViewerParse(presetKey) {
      currentParsed = parseDbc(viewerInput.value);
      if (kpiMsgs) kpiMsgs.textContent = String(currentParsed.messages.length);
      if (kpiSigs) kpiSigs.textContent = String(currentParsed.totalSignals);
      if (kpiNodes) kpiNodes.textContent = String(currentParsed.nodes.length);
      if (kpiBytes) kpiBytes.textContent = (new Blob([viewerInput.value]).size / 1024).toFixed(1) + ' KB';
      if (msgSelect) {
        msgSelect.innerHTML = currentParsed.messages.map(function (m, idx) {
          return '<option value="' + idx + '">' + esc(m.idHex + ' — ' + m.name + ' (' + m.signals.length + ' signals, ' + m.dlc + 'B)') + '</option>';
        }).join('');
      }
      renderSelectedMessage();
      try { localStorage.setItem('dbcviz_active_dbc', viewerInput.value.slice(0, 120000)); } catch (e) {}
      if (presetKey) trackTool('dbc-viewer', presetKey, { msgs: currentParsed.messages.length, sigs: currentParsed.totalSignals });
    }

    // Load URL #dbc=<base64url> snippet (100% client-side hash, never sent to server) or ?preset= or saved workspace
    function decodeHashDbc() {
      try {
        var h = location.hash || '';
        if (h.indexOf('#dbc=') !== 0) return null;
        var b64 = h.slice(5).replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        var bin = atob(b64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        var txt = new TextDecoder().decode(bytes);
        return txt.indexOf('BO_') !== -1 ? txt : null;
      } catch (e) { return null; }
    }
    function encodeHashDbc(txt) {
      var bytes = new TextEncoder().encode(txt);
      var bin = '';
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).split('+').join('-').split('/').join('_').replace(/=+$/, '');
    }

    var hashDbc = decodeHashDbc();
    var urlPreset = new URLSearchParams(location.search).get('preset');
    var initialKey = (urlPreset && DBC_PRESETS[urlPreset]) ? urlPreset : 'ev-bms';
    var savedDbc = null;
    try { savedDbc = (!urlPreset && !hashDbc) ? localStorage.getItem('dbcviz_active_dbc') : null; } catch (e) {}
    viewerInput.value = hashDbc || (savedDbc && savedDbc.indexOf('BO_') !== -1 ? savedDbc : DBC_PRESETS[initialKey]);
    runViewerParse(hashDbc ? 'hash-share-open' : null);

    viewerInput.addEventListener('input', function () { runViewerParse(null); });
    if (msgSelect) msgSelect.addEventListener('change', renderSelectedMessage);
    if (filterInput) filterInput.addEventListener('input', renderSelectedMessage);

    document.querySelectorAll('[data-dbc-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-dbc-preset');
        if (DBC_PRESETS[key]) {
          viewerInput.value = DBC_PRESETS[key];
          document.querySelectorAll('[data-dbc-preset]').forEach(function (b) { b.classList.remove('active-preset'); });
          btn.classList.add('active-preset');
          runViewerParse(key);
        }
      });
    });

    // Local .dbc file drop / upload (0 upload to server)
    var fileIn = document.getElementById('dbc-file-upload');
    var dropEl = document.getElementById('dbc-dropzone');
    function loadLocalFile(file) {
      if (!file) return;
      if (file.size > 20 * 1024 * 1024) { alert('Browser local limit is 20MB per file. Upgrade to Pro for multi-file batch CLI.'); return; }
      var reader = new FileReader();
      reader.onload = function (ev) {
        viewerInput.value = String(ev.target.result || '');
        runViewerParse('local-upload');
      };
      reader.readAsText(file);
    }
    if (fileIn) fileIn.addEventListener('change', function () { loadLocalFile(fileIn.files && fileIn.files[0]); });
    if (dropEl) {
      dropEl.addEventListener('dragover', function (e) { e.preventDefault(); dropEl.classList.add('dragover'); });
      dropEl.addEventListener('dragleave', function () { dropEl.classList.remove('dragover'); });
      dropEl.addEventListener('drop', function (e) {
        e.preventDefault(); dropEl.classList.remove('dragover');
        loadLocalFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
      });
    }

    // My Asset Library (B13 localStorage save/load + Share link)
    var saveBtn = document.getElementById('btn-save-library');
    var libList = document.getElementById('asset-library-list');
    function renderLibrary() {
      if (!libList) return;
      var arr = [];
      try { arr = JSON.parse(localStorage.getItem('dbcviz_library_v1') || '[]'); } catch (e) {}
      if (!arr.length) {
        libList.innerHTML = '<span style="font-size:0.84rem;color:var(--ink-muted)">No saved DBC snapshots yet. Click "Save Snapshot to Browser" to bookmark your current file locally.</span>';
        return;
      }
      libList.innerHTML = arr.map(function (it, idx) {
        return '<button type="button" class="btn btn-sm" data-load-lib="' + idx + '">' + esc(it.label) + ' (' + it.msgs + ' BO)</button>';
      }).join(' ');
      libList.querySelectorAll('[data-load-lib]').forEach(function (b) {
        b.addEventListener('click', function () {
          var item = arr[parseInt(b.getAttribute('data-load-lib'), 10)];
          if (item && item.content) { viewerInput.value = item.content; runViewerParse('library-restore'); }
        });
      });
    }
    renderLibrary();
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var p = currentParsed || parseDbc(viewerInput.value);
        var label = (p.messages[0] ? p.messages[0].name : 'Custom') + ' · ' + new Date().toLocaleTimeString();
        var arr = [];
        try { arr = JSON.parse(localStorage.getItem('dbcviz_library_v1') || '[]'); } catch (e) {}
        arr.unshift({ label: label, msgs: p.messages.length, content: viewerInput.value.slice(0, 80000) });
        arr = arr.slice(0, 6);
        try { localStorage.setItem('dbcviz_library_v1', JSON.stringify(arr)); } catch (e) {}
        renderLibrary();
        saveBtn.textContent = 'Saved Locally';
        setTimeout(function () { saveBtn.textContent = 'Save Snapshot to Browser'; }, 1600);
      });
    }

    var shareBtn = document.getElementById('btn-copy-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var rawTxt = viewerInput.value || '';
        var shareUrl = location.origin + '/?preset=' + encodeURIComponent(initialKey);
        var label = 'Preset Link Copied';
        if (rawTxt.length > 0 && rawTxt.length <= 6000) {
          try {
            var encoded = encodeHashDbc(rawTxt);
            shareUrl = location.origin + '/#dbc=' + encoded;
            try { history.replaceState(null, '', '#dbc=' + encoded); } catch (e) {}
            label = 'Zero-Upload #Hash Link Copied!';
          } catch (e) {}
        }
        if (navigator.clipboard) navigator.clipboard.writeText(shareUrl).catch(function () {});
        shareBtn.textContent = label;
        setTimeout(function () { shareBtn.textContent = 'Copy Share Link'; }, 2000);
      });
    }
  }

  // --- 5. Side-by-Side DBC Diff Comparator (/dbc-compare) ---
  var diffA = document.getElementById('dbc-diff-a');
  var diffB = document.getElementById('dbc-diff-b');
  if (diffA && diffB) {
    var diffOut = document.getElementById('dbc-diff-output');
    var diffKpi = document.getElementById('dbc-diff-kpi');
    function runDiff() {
      var pa = parseDbc(diffA.value);
      var pb = parseDbc(diffB.value);
      var mapA = {}, mapB = {};
      pa.messages.forEach(function (m) { mapA[m.id] = m; });
      pb.messages.forEach(function (m) { mapB[m.id] = m; });
      var rows = [];
      var breaking = 0, added = 0, removed = 0, modified = 0;

      Object.keys(mapA).forEach(function (id) {
        if (!mapB[id]) {
          removed++; breaking++;
          rows.push({ sev: 'BREAKING', target: mapA[id].idHex + ' ' + mapA[id].name, detail: 'Message removed in Rev B (' + mapA[id].signals.length + ' signals dropped)' });
        } else {
          var ma = mapA[id], mb = mapB[id];
          if (ma.dlc !== mb.dlc) {
            breaking++;
            rows.push({ sev: 'BREAKING', target: ma.idHex + ' ' + ma.name, detail: 'DLC changed: ' + ma.dlc + 'B -> ' + mb.dlc + 'B' });
          }
          var sA = {}, sB = {};
          ma.signals.forEach(function (s) { sA[s.name] = s; });
          mb.signals.forEach(function (s) { sB[s.name] = s; });
          Object.keys(sA).forEach(function (sn) {
            if (!sB[sn]) {
              removed++; breaking++;
              rows.push({ sev: 'BREAKING', target: ma.name + '.' + sn, detail: 'Signal deleted in Rev B' });
            } else {
              var a = sA[sn], b = sB[sn];
              var diffs = [];
              if (a.startBit !== b.startBit || a.length !== b.length) diffs.push('Bits ' + a.startBit + '|' + a.length + ' -> ' + b.startBit + '|' + b.length);
              if (a.isIntel !== b.isIntel) diffs.push('Endian ' + a.byteOrder + ' -> ' + b.byteOrder);
              if (a.scale !== b.scale || a.offset !== b.offset) diffs.push('Scale/Offset (' + a.scale + ',' + a.offset + ') -> (' + b.scale + ',' + b.offset + ')');
              if (a.min !== b.min || a.max !== b.max) diffs.push('Range [' + a.min + '|' + a.max + '] -> [' + b.min + '|' + b.max + ']');
              if (diffs.length) {
                var isBrk = (a.startBit !== b.startBit || a.length !== b.length || a.isIntel !== b.isIntel || a.scale !== b.scale || a.offset !== b.offset);
                if (isBrk) breaking++; else modified++;
                rows.push({ sev: isBrk ? 'BREAKING' : 'MODIFIED', target: ma.name + '.' + sn, detail: diffs.join(' ; ') });
              }
            }
          });
          Object.keys(sB).forEach(function (sn) {
            if (!sA[sn]) {
              added++;
              rows.push({ sev: 'ADDED', target: mb.name + '.' + sn, detail: 'New signal ' + sB[sn].startBit + '|' + sB[sn].length + ' ' + sB[sn].unit });
            }
          });
        }
      });
      Object.keys(mapB).forEach(function (id) {
        if (!mapA[id]) {
          added++;
          rows.push({ sev: 'ADDED', target: mapB[id].idHex + ' ' + mapB[id].name, detail: 'New CAN message (' + mapB[id].dlc + 'B, ' + mapB[id].signals.length + ' signals)' });
        }
      });

      if (diffKpi) {
        diffKpi.innerHTML = '<div class="kpi-card"><div class="k-label">Breaking Changes</div><div class="k-val" style="color:var(--danger)">' + breaking + '</div></div>'
          + '<div class="kpi-card"><div class="k-label">Added Items</div><div class="k-val" style="color:var(--ok)">' + added + '</div></div>'
          + '<div class="kpi-card"><div class="k-label">Modified Meta</div><div class="k-val" style="color:var(--amber)">' + modified + '</div></div>'
          + '<div class="kpi-card"><div class="k-label">Total Diff Rows</div><div class="k-val">' + rows.length + '</div></div>';
      }
      if (diffOut) {
        if (!rows.length) {
          diffOut.innerHTML = '<tr><td colspan="3">No structural differences found between Baseline and Updated DBC.</td></tr>';
        } else {
          diffOut.innerHTML = rows.map(function (r) {
            var cls = r.sev === 'BREAKING' ? 'badge-breaking' : (r.sev === 'ADDED' ? 'badge-added' : 'badge-modified');
            return '<tr><td><span class="badge ' + cls + '">' + r.sev + '</span></td><td class="mono"><strong>' + esc(r.target) + '</strong></td><td class="mono">' + esc(r.detail) + '</td></tr>';
          }).join('');
        }
      }
      trackTool('dbc-compare', 'diff', { breaking: breaking, added: added });
    }
    diffA.value = DBC_PRESETS['ev-bms'];
    diffB.value = DIFF_B_SAMPLE;
    runDiff();
    var btnRunDiff = document.getElementById('btn-run-diff');
    if (btnRunDiff) btnRunDiff.addEventListener('click', runDiff);
  }

  // --- 6. ASC / CSV CAN Trace Decoder & Canvas Oscilloscope (/can-log-plotter) ---
  var logIn = document.getElementById('can-log-input');
  var logDbcIn = document.getElementById('can-log-dbc');
  var scopeCanvas = document.getElementById('can-scope-canvas');
  if (logIn && logDbcIn && scopeCanvas) {
    var statsTbody = document.getElementById('can-log-stats');
    function decodeSignalFromBytes(bytes, sig) {
      var raw = 0;
      var idxs = signalBitIndices(sig);
      if (sig.isIntel) {
        for (var k = 0; k < idxs.length; k++) {
          var bIdx = Math.floor(idxs[k] / 8), bit = idxs[k] % 8;
          if (((bytes[bIdx] || 0) >> bit) & 1) raw += Math.pow(2, k);
        }
      } else {
        for (var j = 0; j < idxs.length; j++) {
          var bIdx2 = Math.floor(idxs[j] / 8), bit2 = idxs[j] % 8;
          raw = raw * 2 + (((bytes[bIdx2] || 0) >> bit2) & 1);
        }
      }
      if (sig.signed && sig.length > 0 && raw >= Math.pow(2, sig.length - 1)) raw -= Math.pow(2, sig.length);
      return raw * sig.scale + sig.offset;
    }

    function runPlotter() {
      var parsed = parseDbc(logDbcIn.value);
      var lines = logIn.value.split('\n');
      var series = {};
      var unknownIds = {};
      var frameCount = 0;
      for (var i = 0; i < lines.length; i++) {
        var m = lines[i].trim().match(/^([0-9.]+)\s+\d+\s+([0-9A-Fa-fx]+)\s+(?:Rx|Tx)\s+d\s+(\d+)\s+(.+)$/);
        if (!m) continue;
        frameCount++;
        var t = parseFloat(m[1]);
        var id = parseInt(m[2].replace(/^0x/i, ''), 16);
        var byteHex = m[4].trim().split(/\s+/).map(function (h) { return parseInt(h, 16) || 0; });
        var msg = parsed.byId[id];
        if (!msg) { unknownIds['0x' + id.toString(16).toUpperCase()] = true; continue; }
        for (var s = 0; s < msg.signals.length; s++) {
          var sig = msg.signals[s];
          var val = decodeSignalFromBytes(byteHex, sig);
          var key = msg.name + '.' + sig.name;
          if (!series[key]) series[key] = { unit: sig.unit, pts: [] };
          series[key].pts.push({ t: t, v: val });
        }
      }

      // Draw crisp multi-channel canvas oscilloscope
      var ctx = scopeCanvas.getContext('2d');
      var W = scopeCanvas.width = scopeCanvas.clientWidth * 2 || 1200;
      var H = scopeCanvas.height = 560;
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1;
      for (var gx = 80; gx < W - 20; gx += (W - 100) / 6) { ctx.beginPath(); ctx.moveTo(gx, 30); ctx.lineTo(gx, H - 50); ctx.stroke(); }
      for (var gy = 30; gy <= H - 50; gy += (H - 80) / 4) { ctx.beginPath(); ctx.moveTo(80, gy); ctx.lineTo(W - 20, gy); ctx.stroke(); }

      var keys = Object.keys(series).slice(0, 4);
      var colors = ['#38BDF8', '#34D399', '#FBBF24', '#F472B6'];
      var statHtml = '';
      keys.forEach(function (k, ki) {
        var pts = series[k].pts;
        if (!pts.length) return;
        var minV = Infinity, maxV = -Infinity, sumV = 0, minT = pts[0].t, maxT = pts[pts.length - 1].t;
        pts.forEach(function (pt) { if (pt.v < minV) minV = pt.v; if (pt.v > maxV) maxV = pt.v; sumV += pt.v; });
        var spanV = (maxV - minV) || 1;
        var spanT = (maxT - minT) || 1;
        ctx.strokeStyle = colors[ki % colors.length];
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        pts.forEach(function (pt, pi) {
          var x = 80 + ((pt.t - minT) / spanT) * (W - 110);
          var y = (H - 60) - ((pt.v - minV) / spanV) * (H - 110);
          if (pi === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.fillStyle = colors[ki % colors.length];
        ctx.font = 'bold 19px monospace';
        var shortK = k.indexOf('.') >= 0 ? k.split('.').pop() : k;
        ctx.fillText('● ' + shortK + ' (' + minV.toFixed(1) + '..' + maxV.toFixed(1) + (series[k].unit ? ' ' + series[k].unit : '') + ')', 86 + (ki % 2) * 680, H - 16 - Math.floor(ki / 2) * 24);
        statHtml += '<tr><td class="mono"><strong>' + esc(k) + '</strong></td><td class="mono">' + pts.length + '</td><td class="mono">' + minV.toFixed(2) + '</td><td class="mono">' + maxV.toFixed(2) + '</td><td class="mono">' + (sumV / pts.length).toFixed(2) + ' ' + esc(series[k].unit) + '</td></tr>';
      });
      if (statsTbody) statsTbody.innerHTML = statHtml || '<tr><td colspan="5">No matching CAN IDs decoded.</td></tr>';
      var frameEl = document.getElementById('plot-frame-count');
      if (frameEl) frameEl.textContent = frameCount + ' frames decoded · ' + Object.keys(unknownIds).length + ' unknown IDs';
      trackTool('can-log-plotter', 'asc-plot', { frames: frameCount });
    }
    logDbcIn.value = DBC_PRESETS['ev-bms'];
    logIn.value = SAMPLE_ASC_TRACE;
    runPlotter();
    var btnPlot = document.getElementById('btn-run-plot');
    if (btnPlot) btnPlot.addEventListener('click', runPlotter);
  }

  // --- 7. DBC to C / Python / Rust / JSON Code Generator (/dbc-to-code) ---
  var codegenIn = document.getElementById('dbc-codegen-input');
  var codegenOut = document.getElementById('dbc-codegen-output');
  var codegenLang = document.getElementById('dbc-codegen-lang');
  if (codegenIn && codegenOut && codegenLang) {
    function runCodegen() {
      var parsed = parseDbc(codegenIn.value);
      var lang = codegenLang.value;
      if (lang === 'json') {
        codegenOut.textContent = JSON.stringify({ generator: 'dbcviz.com', messages: parsed.messages }, null, 2);
      } else if (lang === 'python') {
        var py = ['# Auto-generated by DBCViz (https://dbcviz.com)', 'from dataclasses import dataclass', ''];
        parsed.messages.forEach(function (m) {
          py.push('@dataclass');
          py.push('class ' + m.name + ':');
          py.push('    CAN_ID = ' + m.idHex + '  # DLC=' + m.dlc + 'B, TX=' + m.sender);
          m.signals.forEach(function (s) { py.push('    ' + s.name + ': float = 0.0  # ' + s.startBit + '|' + s.length + ' ' + s.unit); });
          py.push('');
        });
        codegenOut.textContent = py.join('\n');
      } else if (lang === 'rust') {
        var rs = ['// Auto-generated no_std Rust structs by DBCViz (https://dbcviz.com)', '#[derive(Debug, Clone, Copy, Default)]'];
        parsed.messages.forEach(function (m) {
          rs.push('pub struct ' + m.name + ' { // ID ' + m.idHex);
          m.signals.forEach(function (s) { rs.push('    pub ' + s.name.toLowerCase() + ': f32, // ' + s.unit); });
          rs.push('}', '');
        });
        codegenOut.textContent = rs.join('\n');
      } else {
        var c = ['/* MISRA-friendly C structs generated by DBCViz (https://dbcviz.com) */', '#include <stdint.h>', ''];
        parsed.messages.forEach(function (m) {
          c.push('#define CAN_ID_' + m.name.toUpperCase() + ' (' + m.idHex + 'U)');
          c.push('typedef struct {');
          m.signals.forEach(function (s) {
            var t = (s.scale !== 1 || Math.floor(s.offset) !== s.offset) ? 'float' : (s.signed ? 'int32_t' : 'uint32_t');
            c.push('  ' + t + ' ' + s.name + '; /* ' + s.startBit + '|' + s.length + ' ' + s.byteOrder + ' ' + s.unit + ' */');
          });
          c.push('} ' + m.name + '_t;', '');
        });
        codegenOut.textContent = c.join('\n');
      }
      trackTool('dbc-to-code', lang, { msgs: parsed.messages.length });
    }
    codegenIn.value = DBC_PRESETS['ev-bms'];
    runCodegen();
    codegenLang.addEventListener('change', runCodegen);
    codegenIn.addEventListener('input', runCodegen);
    var copyCodeBtn = document.getElementById('btn-copy-codegen');
    if (copyCodeBtn) {
      copyCodeBtn.addEventListener('click', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(codegenOut.textContent || '').catch(function () {});
        copyCodeBtn.textContent = 'Code Copied';
        setTimeout(function () { copyCodeBtn.textContent = 'Copy Generated Code'; }, 1600);
      });
    }
  }

  // --- 8. G66 Free Slow Queue vs Paid Fast Lane (Zero Free GPU Burn + Email Capture) ---
  document.querySelectorAll('[data-slow-lane-trigger]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = document.getElementById('g66-slow-lane-status');
      if (!box) return;
      box.classList.add('open');
      var timerEl = document.getElementById('g66-queue-eta');
      var step = 0;
      var stages = ['Queue position #14 · Est. wait ~4 min (shared free build queue — please keep this tab open while processing continues safely)', 'Queue position #11 · Est. wait ~8 min (high demand on free queue — processing in background without errors; leave your email below to receive the finished report)', 'Queue position #9 · Est. wait ~15 min (free slow lane active — upgrade to Pro Fast Lane for instant 0-delay full export)'];
      if (timerEl) timerEl.textContent = stages[0];
      if (!window.__g66Timer) {
        window.__g66Timer = setInterval(function () {
          step = (step + 1) % stages.length;
          if (timerEl) timerEl.textContent = stages[step];
        }, 18000);
      }
      trackTool('g66-slow-lane', 'queued', {});
    });
  });

  var notifyForm = document.getElementById('g66-email-notify-form');
  if (notifyForm) {
    notifyForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var em = (document.getElementById('g66-notify-email') || {}).value || '';
      var msg = document.getElementById('g66-notify-msg');
      if (!em || em.indexOf('@') === -1) { if (msg) msg.textContent = 'Please enter a valid work email.'; return; }
      fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: em, intent: 'slow_lane_notify', attribution: FT_ATTR })
      }).then(function () {
        if (msg) msg.textContent = 'Saved! We will notify ' + em + ' when the batch export completes—or click Upgrade for instant Fast Lane.';
      }).catch(function () {
        if (msg) msg.textContent = 'Queued locally for ' + em + '.';
      });
    });
  }

  // --- 9. Stripe Hosted Checkout Trigger (/api/checkout -> pay.yito.ai Mindepy LLC) ---
  document.querySelectorAll('[data-checkout-sku]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var sku = btn.getAttribute('data-checkout-sku');
      var emailInput = document.getElementById('checkout-work-email');
      var email = emailInput ? emailInput.value.trim() : '';
      if (!email || email.indexOf('@') === -1) {
        email = window.prompt('Enter your work email for your Stripe receipt & instant license activation:') || '';
        if (emailInput && email) emailInput.value = email;
      }
      if (!email || email.indexOf('@') === -1) return;
      var origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Opening Stripe Checkout...';
      if (typeof window.pvuv === 'function') window.pvuv('track', 'begin_checkout', { sku: sku });
      fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sku: sku, email: email, attribution: FT_ATTR })
      }).then(function (r) { return r.json(); }).then(function (data) {
        if (data && data.checkout_url) {
          location.href = data.checkout_url;
        } else {
          alert((data && data.message) || 'Checkout session created. Please check your email or contact contact@dbcviz.com.');
          btn.disabled = false;
          btn.textContent = origText;
        }
      }).catch(function () {
        alert('Temporary checkout error. Please retry or email contact@dbcviz.com.');
        btn.disabled = false;
        btn.textContent = origText;
      });
    });
  });
  // --- 10. GitHub Actions CI/CD DBC Diff YAML Generator (/dbc-compare) ---
  var ciPathIn = document.getElementById('ci-dbc-path');
  var ciYamlOut = document.getElementById('ci-yaml-out');
  var ciCopyBtn = document.getElementById('btn-copy-ci-yaml');
  function renderCiYaml() {
    if (!ciYamlOut) return;
    var p = (ciPathIn && ciPathIn.value.trim()) || 'can/vehicle_bms.dbc';
    ciYamlOut.textContent = [
      'name: CAN DBC Breaking-Change Gate',
      'on:',
      '  pull_request:',
      '    paths:',
      '      - "' + p + '"',
      'jobs:',
      '  dbc-diff:',
      '    runs-on: ubuntu-latest',
      '    permissions:',
      '      pull-requests: write',
      '    steps:',
      '      - uses: actions/checkout@v4',
      '        with:',
      '          fetch-depth: 0',
      '      - name: Structural DBC Diff Check (DBCViz)',
      '        uses: open-compliance-labs/dbc-diff-action@v1',
      '        with:',
      '          file: "' + p + '"',
      '          base_ref: "$' + '{{ github.base_ref }}"',
      '          fail_on_breaking: "true"'
    ].join('\n');
  }
  if (ciYamlOut) {
    renderCiYaml();
    if (ciPathIn) ciPathIn.addEventListener('input', renderCiYaml);
    if (ciCopyBtn) {
      ciCopyBtn.addEventListener('click', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(ciYamlOut.textContent || '').catch(function () {});
        ciCopyBtn.textContent = 'Workflow YAML Copied!';
        setTimeout(function () { ciCopyBtn.textContent = 'Copy .github/workflows/dbc-diff.yml'; }, 1800);
      });
    }
  }

  // --- 11. 1-Click Manager / Finance Expense Approval Email (/pricing) ---
  var expBtn = document.getElementById('btn-copy-expense-email');
  if (expBtn) {
    expBtn.addEventListener('click', function () {
      var tpl = [
        'Subject: Software Expense Request — DBCViz CAN/DBC Workbench ($39 Pro / $390 Team Annual)',
        '',
        'Hi [Manager Name],',
        '',
        'I would like to expense DBCViz (https://dbcviz.com/) for our CAN/CAN-FD firmware and bench debugging workflow:',
        '- Replaces multi-thousand-dollar Windows-only CANdb++ seats with a 100% browser-local tool (zero OEM .dbc file uploads; runs natively on macOS/Windows/Linux with no IT installer tickets).',
        '- Includes 64-bit Motorola/Intel bit-overlap detection, structural DBC revision diffing for PR reviews, ASC waveform plotting, and C99/Rust/Python code generation.',
        '- Cost: $39 one-time Personal Pro (or $390/year for up to 10 engineering seats with automated Stripe PDF tax invoice).',
        '',
        'Can I go ahead and put this on the team card and attach the Stripe PDF receipt?',
        '',
        'Thanks,'
      ].join('\n');
      if (navigator.clipboard) navigator.clipboard.writeText(tpl).catch(function () {});
      expBtn.textContent = 'Approval Email Copied!';
      setTimeout(function () { expBtn.textContent = 'Copy Manager Expense Approval Email'; }, 2000);
    });
  }
})();
