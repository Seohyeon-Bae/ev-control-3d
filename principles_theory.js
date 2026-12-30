(() => {
 'use strict';
 // Concise equations, board parameters, and plain-language explanations for all 20 Principles labs.
 // Values match principles_live.js, principles.js, and principles_labs_b.js.
 const v = (sym, sub, p) => {
  const base = sym.startsWith('Δ') ? 'Δ<i>' + sym.slice(1) + '</i>' : '<i>' + sym + '</i>';
  if (sub && p) return '<span class="plSym">' + base + '<span class="plSS"><sup>' + p + '</sup><sub>' + sub + '</sub></span></span>';
  return base + (sub ? '<sub>' + sub + '</sub>' : '') + (p ? '<sup>' + p + '</sup>' : '');
 };
 const frac = (a, b) => '<span class="plFrac"><span>' + a + '</span><span>' + b + '</span></span>';
 const op = s => '<span class="plOp">' + s + '</span>';
 const dot = '<span class="plDot">·</span>';
 const big = s => '<span class="plBig">' + s + '</span>';
 const over = s => '<span class="plOver">' + s + '</span>';
 const abs = s => '<span class="plAbs">' + s + '</span>';
 const fence = (s, p) => p
  ? '<span class="plPow"><span class="plFence">' + s + '</span><sup>' + p + '</sup></span>'
  : '<span class="plFence">' + s + '</span>';
 const group = (...exprs) => '<span class="plEqGroup">' + exprs.map(e => '<span class="plExpr">' + e + '</span>').join('') + '</span>';
 const cond = (expr, note) => '<span class="plEqGroup"><span class="plExpr">' + expr + '</span><span class="plCond">(' + note + ')</span></span>';

 window.EV_PRINCIPLES_THEORY = {
  'battery-pack': {
   ko: {
    eqs: [
     {label: '단자 출력 전압', html: v('V','bus') + op('=') + v('V','oc') + op('−') + v('I','load') + dot + v('R','int')},
     {label: '내부 발열 손실', html: v('P','loss') + op('=') + v('I','load','2') + dot + v('R','int')}
    ],
    vars: [
     [v('V','oc'), '무부하 전압 48 V (직렬 96 V)'],
     [v('R','int'), '내부저항 0.098 Ω (병렬) / 0.122 Ω (단독)'],
     [v('I','load'), '부하 전류 (병렬이면 팩당 절반)']
    ],
    body: '전류가 클수록 ' + v('I','load') + dot + v('R','int') + '만큼 전압이 빠지고 발열은 전류 제곱으로 뛴다. 병렬 2팩은 저항을 0.098 Ω으로 낮추고 전류도 반씩 나눠 전압이 덜 처진다.'
   },
   en: {
    eqs: [
     {label: 'Terminal voltage', html: v('V','bus') + op('=') + v('V','oc') + op('−') + v('I','load') + dot + v('R','int')},
     {label: 'Internal heat loss', html: v('P','loss') + op('=') + v('I','load','2') + dot + v('R','int')}
    ],
    vars: [
     [v('V','oc'), 'No-load voltage, 48 V (96 V series)'],
     [v('R','int'), 'Internal resistance, 0.098 Ω parallel / 0.122 Ω single'],
     [v('I','load'), 'Load current (split equally in parallel)']
    ],
    body: 'Higher current drops terminal voltage by ' + v('I','load') + dot + v('R','int') + ' and raises heat with current squared. Two packs in parallel cut resistance to 0.098 Ω and halve each pack’s share.'
   }
  },

  'precharge-rc': {
   ko: {
    eqs: [
     {label: 'RC 충전 전압', html: group(v('v','C') + '(' + v('t') + ')' + op('=') + v('V','s') + '(1' + op('−') + 'e<sup>−<i>t</i>/<i>τ</i></sup>)', v('τ') + op('=') + v('R') + dot + v('C'))},
     {label: '투입 순간 돌입 전류', html: v('I','inrush') + op('=') + frac(v('V','s') + op('−') + v('v','C') + '(' + v('t') + ')', v('R','loop'))}
    ],
    vars: [
     [v('τ','pre'), '충전 시정수 약 1초 (1 kΩ × 1 mF)'],
     [v('τ','bleed'), '방전 시정수 47초 (47 kΩ × 1 mF)'],
     [v('R','loop'), '주회로 저항 0.119 Ω (직결 돌입 약 403 A)']
    ],
    body: '빈 커패시터를 바로 연결하면 48 V가 0.119 Ω에 걸려 약 403 A가 몰린다. 1 kΩ으로 먼저 채우면 3초 만에 95%까지 올라가고 끌 때는 47 kΩ으로 ' + v('τ') + ' = 47초씩 천천히 빠진다.'
   },
   en: {
    eqs: [
     {label: 'RC charging curve', html: group(v('v','C') + '(' + v('t') + ')' + op('=') + v('V','s') + '(1' + op('−') + 'e<sup>−<i>t</i>/<i>τ</i></sup>)', v('τ') + op('=') + v('R') + dot + v('C'))},
     {label: 'Switch-on inrush', html: v('I','inrush') + op('=') + frac(v('V','s') + op('−') + v('v','C') + '(' + v('t') + ')', v('R','loop'))}
    ],
    vars: [
     [v('τ','pre'), 'Charge time constant ~1 s (1 kΩ × 1 mF)'],
     [v('τ','bleed'), 'Discharge time constant 47 s (47 kΩ × 1 mF)'],
     [v('R','loop'), 'Main loop resistance 0.119 Ω (~403 A direct)']
    ],
    body: 'Connecting an empty capacitor directly puts 48 V across 0.119 Ω, pulling about 403 A. Precharging through 1 kΩ reaches 95% in 3 s, while the 47 kΩ bleeder drains slowly (' + v('τ') + ' = 47 s).'
   }
  },

  'dcdc-supply': {
   ko: {
    eqs: [
     {label: '강압 출력 전압', html: group(v('V','out') + op('=') + v('D') + dot + v('V','in'), v('D') + op('=') + frac(v('t','on'), v('T')))},
     {label: '48 V측 입력 전류', html: v('I','in') + op('=') + frac(v('P','out') + ' / ' + v('η') + op('+') + v('P','idle'), v('V','in'))}
    ],
    vars: [
     [v('D'), 'ON 시간 비율 (48 V 입력 시 50%)'],
     [v('η') + ', ' + v('P','idle'), '효율 90%, 대기 손실 1.44 W'],
     [v('V','min'), '동작 하한 35 V (미만이면 24 V 차단)']
    ],
    body: '저항으로 열을 내지 않고 스위칭 비율 ' + v('D') + '로 전압을 낮춰 효율이 90%에 이른다. 24 V 부하 전력이 같다면 배터리 전압이 내려갈수록 48 V측 전류 ' + v('I','in') + '은 오히려 늘어난다.'
   },
   en: {
    eqs: [
     {label: 'Buck output voltage', html: group(v('V','out') + op('=') + v('D') + dot + v('V','in'), v('D') + op('=') + frac(v('t','on'), v('T')))},
     {label: '48 V input current', html: v('I','in') + op('=') + frac(v('P','out') + ' / ' + v('η') + op('+') + v('P','idle'), v('V','in'))}
    ],
    vars: [
     [v('D'), 'Switch ON ratio (50% at 48 V)'],
     [v('η') + ', ' + v('P','idle'), '90% efficiency, 1.44 W idle loss'],
     [v('V','min'), '35 V minimum (24 V drops out below)']
    ],
    body: 'Switching at duty ' + v('D') + ' steps 48 V down to 24 V at 90% efficiency without resistive heat. For the same 24 V load, a lower battery voltage draws more 48 V current until cutoff at 35 V.'
   }
  },

  'contactor-hold': {
   ko: {
    eqs: [
     {label: '전자석 흡인력', html: v('F','mag') + op('∝') + frac('(' + v('N') + dot + v('I','coil') + ')<sup>2</sup>', v('g','','2'))},
     {label: '전류 제어 배율', html: 'Gain' + op('=') + frac(v('I','drive'), v('I','coil'))}
    ],
    vars: [
     [v('I','coil'), '24 V 코일 전류 0.375 A (9 W)'],
     [v('g'), '고정·가동 철심 사이 간격'],
     [v('I','drive'), '주접점 전류 (최대 55 A, 약 147배)']
    ],
    body: '자석 힘은 철심 간격 ' + v('g') + '의 제곱에 반비례해 접점이 가까워질수록 세게 붙고 24 V 코일과 48 V 주전원은 완전히 절연된다. 코일 전류가 끊기면 스프링이 접점을 바로 열어 전원을 끊는다.'
   },
   en: {
    eqs: [
     {label: 'Magnetic pull force', html: v('F','mag') + op('∝') + frac('(' + v('N') + dot + v('I','coil') + ')<sup>2</sup>', v('g','','2'))},
     {label: 'Current switching ratio', html: 'Gain' + op('=') + frac(v('I','drive'), v('I','coil'))}
    ],
    vars: [
     [v('I','coil'), '24 V coil current, 0.375 A (9 W)'],
     [v('g'), 'Gap between fixed and moving cores'],
     [v('I','drive'), 'Main contact current (up to 55 A, 147×)']
    ],
    body: 'Magnetic pull grows as 1/' + v('g','','2') + ' as the core closes, keeping the 24 V coil isolated from the 48 V bus. Lose coil current, and the spring snaps the main contacts open right away.'
   }
  },

  'diode-protection': {
   ko: {
    eqs: [
     {label: '직결 시 병렬 순환전류', html: v('I','circ') + op('=') + frac(abs(v('V','1') + op('−') + v('V','2')), v('R','1') + op('+') + v('R','2'))},
     {label: '다이오드 도통 손실', html: v('P','D') + op('=') + v('V','F') + dot + v('I','pack')}
    ],
    vars: [
     [v('R','1') + ', ' + v('R','2'), '각 팩 내부저항 0.122 Ω (합 0.244 Ω)'],
     [v('V','F'), '다이오드 순방향 강하 0.4 V'],
     ['역류 차단', v('V','pack') + ' < ' + v('V','bus') + '이면 전류 차단']
    ],
    body: '두 팩 저항 합이 0.244 Ω뿐이라 직결하면 4 V 차이로도 16.4 A가 헛돌고 거꾸로 꽂으면 552 A 단락이 난다. 다이오드는 이 역류를 막는 대신 0.4 V 강하 손실이 생기고 회생 충전도 함께 막는다.'
   },
   en: {
    eqs: [
     {label: 'Direct circulating current', html: v('I','circ') + op('=') + frac(abs(v('V','1') + op('−') + v('V','2')), v('R','1') + op('+') + v('R','2'))},
     {label: 'Diode conduction loss', html: v('P','D') + op('=') + v('V','F') + dot + v('I','pack')}
    ],
    vars: [
     [v('R','1') + ', ' + v('R','2'), 'Pack resistances, 0.122 Ω each (0.244 Ω total)'],
     [v('V','F'), 'Diode forward drop, 0.4 V'],
     ['Blocking', 'Stops current whenever ' + v('V','pack') + ' < ' + v('V','bus')]
    ],
    body: 'With just 0.244 Ω between packs, a 4 V mismatch circulates 16.4 A and a reversed pack shorts at 552 A. Blocking diodes stop both faults, trading away a 0.4 V drop and regen charging.'
   }
  },

  'bldc-hall': {
   ko: {
    eqs: [
     {label: '전기 주파수', html: v('f','e') + op('=') + frac(v('p'), '2') + dot + frac('RPM', '60')},
     {label: '전자기 토크', html: v('T') + op('=') + v('K','t') + dot + v('I','phase') + dot + 'sin(' + v('δ') + ')'}
    ],
    vars: [
     [v('p') + '/2', '극쌍수 2 (4극: 1회전 = 12단계)'],
     [v('δ'), '코일과 자석 사이각 (약 90° 유지)'],
     [v('f','e'), '1,500 RPM에서 50 Hz (초당 300회 전환)']
    ],
    body: '코일 전환을 전기각 60°마다 맞춰 자계 사이각 ' + v('δ') + '를 90° 부근에 유지해야 회전력이 최대가 된다. 상선이나 홀선 순서가 섞이면 ' + v('δ') + '가 어긋나 평균 토크가 0이 되면서 축이 돌지 못한다.'
   },
   en: {
    eqs: [
     {label: 'Electrical frequency', html: v('f','e') + op('=') + frac(v('p'), '2') + dot + frac('RPM', '60')},
     {label: 'Electromagnetic torque', html: v('T') + op('=') + v('K','t') + dot + v('I','phase') + dot + 'sin(' + v('δ') + ')'}
    ],
    vars: [
     [v('p') + '/2', '2 pole pairs (4-pole: 12 steps per turn)'],
     [v('δ'), 'Coil-to-magnet angle (held near 90°)'],
     [v('f','e'), '50 Hz at 1,500 RPM (300 steps/s)']
    ],
    body: 'Switching phases every 60° electrical keeps field angle ' + v('δ') + ' near 90° for peak torque. Miswired phase or Hall leads shift ' + v('δ') + ' off angle, collapsing average torque to zero.'
   }
  },

  'pwm-inverter': {
   ko: {
    eqs: [
     {label: 'PWM 평균 전압', html: v('V','avg') + op('=') + v('D') + dot + v('V','bus')},
     {label: '전류 리플', html: v('ΔI','pp') + op('=') + frac(v('V','bus') + dot + v('D') + '(1' + op('−') + v('D') + ')', v('L') + dot + v('f','sw'))}
    ],
    vars: [
     [v('D'), 'ON 시간 비율 (50%일 때 출렁임 최대)'],
     [v('L'), '코일 인덕턴스 0.3 mH'],
     [v('f','sw'), '스위칭 주파수 4–20 kHz (기본 16 kHz, 전환 100 ns)']
    ],
    body: '코일 인덕턴스 ' + v('L') + '이 48 V 펄스를 고르게 다듬어 모터는 평균 전압 ' + v('D') + dot + v('V','bus') + '만 느낀다. 주파수 ' + v('f','sw') + '를 높이면 전류 출렁임은 줄지만 초당 전환이 늘어 스위칭 열손실이 커진다.'
   },
   en: {
    eqs: [
     {label: 'Average PWM voltage', html: v('V','avg') + op('=') + v('D') + dot + v('V','bus')},
     {label: 'Current ripple', html: v('ΔI','pp') + op('=') + frac(v('V','bus') + dot + v('D') + '(1' + op('−') + v('D') + ')', v('L') + dot + v('f','sw'))}
    ],
    vars: [
     [v('D'), 'Duty cycle (ripple peaks at 50%)'],
     [v('L'), 'Winding inductance, 0.3 mH'],
     [v('f','sw'), 'Switching frequency, 4–20 kHz (16 kHz nominal, 100 ns)']
    ],
    body: 'Winding inductance ' + v('L') + ' smooths 48 V pulses so the motor responds to the average voltage ' + v('D') + dot + v('V','bus') + '. Raising ' + v('f','sw') + ' shrinks current ripple, but adds switching heat each cycle.'
   }
  },

  'throttle-lock': {
   ko: {
    eqs: [
     {label: '홀 페달 신호 전압', html: cond(v('V','sig') + op('=') + '0.8' + op('+') + '3.4' + dot + frac(v('x'), '100'), '0.8–4.2 V')},
     {label: '응답 곡선 목표 회전수', html: 'RPM<sub>ref</sub>' + op('=') + 'RPM<sub>max</sub>' + dot + fence(frac(v('x') + op('−') + '4', '96'), v('γ'))}
    ],
    vars: [
     ['0.8–4.2 V', '정상 범위 (0.5 V 미만 단선, 4.5 V 초과 합선)'],
     [v('x') + ' ≤ 4%', '초기 불감대 (흔들림 오출발 방지)'],
     [v('γ'), '응답 지수 1.65 (에코) / 1.0 (선형) / 0.65 (스포츠)']
    ],
    body: '정상 신호를 0.8–4.2 V 안에 두고 양끝을 비워 두면 0 V 단선과 5 V 합선을 바로 가려낸다. 4% 불감대를 넘긴 입력은 ' + v('γ') + '제곱으로 바뀌어 ' + v('γ') + '가 작은 스포츠일수록 초반 반응이 빠르다.'
   },
   en: {
    eqs: [
     {label: 'Hall pedal signal', html: cond(v('V','sig') + op('=') + '0.8' + op('+') + '3.4' + dot + frac(v('x'), '100'), '0.8–4.2 V')},
     {label: 'Target speed curve', html: 'RPM<sub>ref</sub>' + op('=') + 'RPM<sub>max</sub>' + dot + fence(frac(v('x') + op('−') + '4', '96'), v('γ'))}
    ],
    vars: [
     ['0.8–4.2 V', 'Valid range (< 0.5 V open, > 4.5 V short)'],
     [v('x') + ' ≤ 4%', 'Deadzone (blocks noise creep)'],
     [v('γ'), 'Curve exponent, 1.65 Eco / 1.0 Linear / 0.65 Sport']
    ],
    body: 'Keeping valid signals in 0.8–4.2 V leaves guard bands at 0 V and 5 V for wiring faults. Past the 4% deadzone, a smaller ' + v('γ') + ' (0.65 in Sport) makes low-pedal response sharper.'
   }
  },

  'shaft-loads': {
   ko: {
    eqs: [
     {label: '회전 운동 방정식', html: v('J') + dot + frac('d' + v('ω'), 'd' + v('t')) + op('=') + v('T','motor') + op('−') + v('T','load') + '(' + v('ω') + ')' + op('−') + v('T','fric') + '(' + v('ω') + ')'},
     {label: '모터 토크와 상전류', html: v('T','motor') + op('=') + v('K','t') + dot + v('I','phase')}
    ],
    vars: [
     [v('J'), '관성 (무부하 0.18 vs 플라이휠 4.68 mkg·m²)'],
     [v('T','load'), '팬 ∝ ' + v('ω','','2') + ' / 다이노 2.12 · 3.74 N·m'],
     [v('K','t'), '토크 상수 0.089 N·m/A (정속 전류 = 총토크 / ' + v('K','t') + ')']
    ],
    body: '속도가 바뀔 때는 관성 항 ' + v('J') + '(d' + v('ω') + '/d' + v('t') + ') 때문에 무거운 부하일수록 출발과 정지가 느리다. 일정 속도에 이르면 d' + v('ω') + '/d' + v('t') + ' = 0이 되어 관성은 빠지고 부하·마찰 토크 합에 비례한 전류만 흐른다.'
   },
   en: {
    eqs: [
     {label: 'Rotational dynamics', html: v('J') + dot + frac('d' + v('ω'), 'd' + v('t')) + op('=') + v('T','motor') + op('−') + v('T','load') + '(' + v('ω') + ')' + op('−') + v('T','fric') + '(' + v('ω') + ')'},
     {label: 'Motor torque & current', html: v('T','motor') + op('=') + v('K','t') + dot + v('I','phase')}
    ],
    vars: [
     [v('J'), 'Inertia (0.18 bare vs 4.68 mkg·m² flywheel)'],
     [v('T','load'), 'Fan ∝ ' + v('ω','','2') + ' / Dyno 2.12 or 3.74 N·m'],
     [v('K','t'), 'Torque constant 0.089 N·m/A (steady ' + v('I') + ' = total ' + v('T') + ' / ' + v('K','t') + ')']
    ],
    body: 'While speed changes, ' + v('J') + '(d' + v('ω') + '/d' + v('t') + ') slows heavy loads like the flywheel. At steady speed d' + v('ω') + '/d' + v('t') + ' = 0, inertia drops out and current matches total torque over ' + v('K','t') + '.'
   }
  },

  'backemf-current': {
   ko: {
    eqs: [
     {label: '역기전력', html: v('E','b') + op('=') + v('K','e') + dot + v('ω')},
     {label: '모터 상전류', html: v('I','phase') + op('=') + frac(v('V','bus') + op('−') + v('E','b'), v('R','eff'))}
    ],
    vars: [
     [v('K','e'), '역기전력 상수 0.089 V·s/rad (' + v('ω') + ' = 2π·RPM / 60)'],
     [v('R','eff'), '등가 저항 0.144 Ω (코일 + 전원측)'],
     [v('I','lim'), '컨트롤러 상한 55 A (0 RPM 이론치 약 333 A)']
    ],
    body: '코일에 남는 전압은 ' + v('V','bus') + ' − ' + v('E','b') + '뿐이라 출발 순간엔 48 V가 0.144 Ω에 다 걸려 55 A 제한에 닿는다. 5,000 RPM에서는 ' + v('E','b') + '가 46.6 V까지 올라 1.4 V만 남아 전류가 크게 줄어든다.'
   },
   en: {
    eqs: [
     {label: 'Back-EMF', html: v('E','b') + op('=') + v('K','e') + dot + v('ω')},
     {label: 'Motor phase current', html: v('I','phase') + op('=') + frac(v('V','bus') + op('−') + v('E','b'), v('R','eff'))}
    ],
    vars: [
     [v('K','e'), 'Back-EMF constant 0.089 V·s/rad (' + v('ω') + ' = 2π·RPM / 60)'],
     [v('R','eff'), 'Effective resistance 0.144 Ω (winding + bus)'],
     [v('I','lim'), 'Controller cap 55 A (~333 A unclamped at 0 RPM)']
    ],
    body: 'Only ' + v('V','bus') + ' − ' + v('E','b') + ' pushes current through 0.144 Ω, so launch hits the 55 A cap right away. At 5,000 RPM, ' + v('E','b') + ' climbs to 46.6 V, leaving just 1.4 V and low steady current.'
   }
  },

  'regen-diode': {
   ko: {
    eqs: [
     {label: '승압 전압', html: v('V','boost') + op('=') + v('E','b') + op('+') + v('L') + dot + frac('d' + v('i'), 'd' + v('t')) + op('>') + v('V','bat')},
     {label: '회생 전력', html: v('P','regen') + op('=') + v('η') + dot + '(' + v('E','b') + dot + v('I','brk') + op('−') + v('I','brk','2') + dot + v('R','m') + ')'}
    ],
    vars: [
     [v('R','m'), '권선 저항 0.041 Ω'],
     [v('η'), '승압 회생 효율 86%'],
     ['180–460 RPM', '460 RPM 이하 감쇠, 180 RPM 미만 중단']
    ],
    body: '하단 스위치가 권선에 전류를 모았다 끊으면 유도 전압이 역기전력에 더해져 48 V 위로 올라간다. 제동 전류를 너무 키우면 권선 열손실이 제곱으로 불어 충전량이 줄고 180 RPM 아래에서는 승압이 멈춘다.'
   },
   en: {
    eqs: [
     {label: 'Boost voltage', html: v('V','boost') + op('=') + v('E','b') + op('+') + v('L') + dot + frac('d' + v('i'), 'd' + v('t')) + op('>') + v('V','bat')},
     {label: 'Regen power', html: v('P','regen') + op('=') + v('η') + dot + '(' + v('E','b') + dot + v('I','brk') + op('−') + v('I','brk','2') + dot + v('R','m') + ')'}
    ],
    vars: [
     [v('R','m'), 'Winding resistance 0.041 Ω'],
     [v('η'), 'Boost regen efficiency 86%'],
     ['180–460 RPM', 'Fades below 460 RPM, stops at 180 RPM']
    ],
    body: 'Switching the winding stacks inductive voltage onto back-EMF, lifting it above 48 V. Pushing brake current too high squares winding heat loss, and boost stops below 180 RPM.'
   }
  },

  'brake-modes': {
   ko: {
    eqs: [
     {label: '아날로그 제동 신호', html: cond(v('V','brk') + op('=') + '0.8' + op('+') + '3.4' + dot + frac(v('x'), '100'), '0.8–4.2 V')},
     {label: '제동 토크', html: v('T','brk') + op('=') + '−' + v('K','t') + dot + v('I','brk')}
    ],
    vars: [
     [v('V','brk'), '홀 센서 0.8–4.2 V (초기 10% 불감대)'],
     [v('I','brk'), '회생 상전류 3–30 A (접촉기 개방 시 0 A)'],
     [v('K','t'), '토크 상수 0.089 N·m/A (30 A에서 2.67 N·m)']
    ],
    body: '아날로그 페달은 10%를 넘기면 밟은 깊이에 맞춰 제동 전류를 3 A에서 30 A까지 매끄럽게 키운다. 스위치 방식은 중간 단계 없이 바로 30 A가 걸리거나 접촉기가 열려 전기 제동이 사라진다.'
   },
   en: {
    eqs: [
     {label: 'Analog brake signal', html: cond(v('V','brk') + op('=') + '0.8' + op('+') + '3.4' + dot + frac(v('x'), '100'), '0.8–4.2 V')},
     {label: 'Braking torque', html: v('T','brk') + op('=') + '−' + v('K','t') + dot + v('I','brk')}
    ],
    vars: [
     [v('V','brk'), 'Hall signal 0.8–4.2 V (10% deadzone)'],
     [v('I','brk'), 'Regen phase current 3–30 A (0 A if MC opens)'],
     [v('K','t'), 'Torque constant 0.089 N·m/A (2.67 N·m at 30 A)']
    ],
    body: 'Past the 10% deadzone, the analog pedal scales brake current smoothly from 3 A to 30 A. A switch jumps straight to 30 A, or opens the contactor so electrical braking drops to zero.'
   }
  },

  'plc-interlock': {
   ko: {
    eqs: [
     {label: '변속 자기유지 논리', html: v('M','D') + op('=') + v('M','0') + dot + '(BRK' + dot + v('D','↑') + op('+') + v('M','D') + ')' + dot + over('N') + dot + over('R')},
     {label: '접촉기 출력 조건', html: 'MC' + op('=') + v('M','0') + dot + '(' + v('M','D') + op('+') + v('M','R') + ')' + dot + over('BRK')}
    ],
    vars: [
     [v('T','scan'), '스캔 주기 25 ms (입력 → 연산 → 출력)'],
     [v('D','↑'), '누른 첫 스캔 1회만 켜지는 상승 접점'],
     [over('BRK'), '브레이크를 떼면 닫히는 B접점 (회생 모드 예외)']
    ],
    body: '상승 접점(↑)은 누른 첫 25 ms 스캔에만 닫혀 그때 브레이크가 켜져 있어야 기어가 유지된다. ' + over('N') + dot + over('R') + ' 접점이 두 기어가 겹치는 일을 막고 ' + over('BRK') + ' 접점은 페달을 놓아야 접촉기를 붙인다.'
   },
   en: {
    eqs: [
     {label: 'Shift latch logic', html: v('M','D') + op('=') + v('M','0') + dot + '(BRK' + dot + v('D','↑') + op('+') + v('M','D') + ')' + dot + over('N') + dot + over('R')},
     {label: 'Contactor output', html: 'MC' + op('=') + v('M','0') + dot + '(' + v('M','D') + op('+') + v('M','R') + ')' + dot + over('BRK')}
    ],
    vars: [
     [v('T','scan'), '25 ms scan cycle (read → solve → output)'],
     [v('D','↑'), 'Rising edge, true for 1 scan when pressed'],
     [over('BRK'), 'NC brake contact, closes on pedal release']
    ],
    body: 'The ↑ contact closes only for the first 25 ms scan, so the brake must already be on to latch the gear. ' + over('N') + ' and ' + over('R') + ' prevent dual gears, and ' + over('BRK') + ' keeps the contactor open until release.'
   }
  },

  'ssr-flasher': {
   ko: {
    eqs: [
     {label: 'SSR 도통 발열', html: v('P','SSR') + op('=') + v('V','on') + dot + v('I','load')},
     {label: '플리커 점멸 주기', html: v('T') + op('=') + '2' + dot + v('R') + dot + v('C') + dot + 'ln 2'}
    ],
    vars: [
     [v('V','on'), 'SSR 켜짐 전압강하 약 1 V (제어 입력 24 V · 15 mA)'],
     [v('R') + ', ' + v('C'), '다이얼 저항 · 100 µF 커패시터'],
     [v('T'), '기본 주기 720 ms (켜짐·꺼짐 각 360 ms)']
    ],
    body: 'SSR은 LED 빛으로 스위치를 켜 접점 튕김이 없지만 켜진 동안 약 1 V가 걸려 전류가 클수록 방열판이 뜨거워진다. 플리커는 램프가 이어진 동안 커패시터가 24 V의 1/3과 2/3를 오가며 일정 박자로 켜고 끈다.'
   },
   en: {
    eqs: [
     {label: 'SSR conduction heat', html: v('P','SSR') + op('=') + v('V','on') + dot + v('I','load')},
     {label: 'Flasher period', html: v('T') + op('=') + '2' + dot + v('R') + dot + v('C') + dot + 'ln 2'}
    ],
    vars: [
     [v('V','on'), 'SSR on-drop ≈ 1 V (24 V, 15 mA control)'],
     [v('R') + ', ' + v('C'), 'Dial resistor and 100 µF capacitor'],
     [v('T'), 'Default period 720 ms (360 ms on, 360 ms off)']
    ],
    body: 'The SSR uses LED light so contacts never bounce, while its ~1 V drop heats the sink with current. With the lamp connected, the capacitor cycles between 1/3 and 2/3 of 24 V to time each flash.'
   }
  },

  'relay-isolation': {
   ko: {
    eqs: [
     {label: '코일 구동 전류', html: v('I','coil') + op('=') + frac(v('P','coil'), v('V','coil'))},
     {label: '접점 부하 전류', html: v('I','load') + op('=') + frac(v('P','load'), v('V','sig'))}
    ],
    vars: [
     [v('I','coil'), '24 V 코일 0.226 W → 9.4 mA 고정'],
     [v('V','sig'), '방향지시등 24 V (17.9 mA) / 제어 신호 5 V (5.0 mA)'],
     ['절연', '코일과 접점은 자력으로만 연동, 공통 도선 없음']
    ],
    body: '24 V 코일과 접점 쪽은 전선 없이 자기력으로만 이어져 두 회로가 완전히 분리된다. 5 V 제어 신호와 24 V 램프 전원이 PLC와 섞이지 않고 표시등 세 개만 봐도 끊긴 구간을 바로 찾는다.'
   },
   en: {
    eqs: [
     {label: 'Coil drive current', html: v('I','coil') + op('=') + frac(v('P','coil'), v('V','coil'))},
     {label: 'Contact load current', html: v('I','load') + op('=') + frac(v('P','load'), v('V','sig'))}
    ],
    vars: [
     [v('I','coil'), '24 V coil at 0.226 W → 9.4 mA steady'],
     [v('V','sig'), 'Turn lamp 24 V (17.9 mA) / dry inputs 5 V (5.0 mA)'],
     ['Isolation', 'Magnetic pull only, no shared wire']
    ],
    body: 'The 24 V coil and contact side share no wire, linking only by magnetic pull so the two circuits stay apart. That keeps 5 V inputs and 24 V lamps off the PLC, and the three LEDs show which side failed.'
   }
  },

  'anl-fuse': {
   ko: {
    eqs: [
     {label: '용단 열적분', html: v('Q') + op('=') + big('∫') + v('I','','2') + dot + v('R','f') + ' d' + v('t')},
     {label: '예열 시 용단 시간', html: v('t','melt') + op('=') + v('t','cold') + dot + '(1' + op('−') + v('q') + ')'}
    ],
    vars: [
     [v('I','n'), 'ANL 정격 50 A (1.1배인 55 A까지 버팀)'],
     [v('r'), '전류 배수 ' + v('I') + '/' + v('I','n') + ' (2배 약 1.2 s, 400 A 단락 1.5 ms)'],
     [v('q'), '남은 열 축적 비율 0–1 (식은 상태는 0)']
    ],
    body: '퓨즈는 순간 전류가 아니라 좁은 목에 쌓인 열이 녹는점에 닿을 때 끊어진다. 정격의 1.1배를 넘으면 전류 제곱만큼 빨리 달아오르고 식기 전 남은 열 ' + v('q') + '가 있으면 더 빨리 녹는다.'
   },
   en: {
    eqs: [
     {label: 'Melting heat integral', html: v('Q') + op('=') + big('∫') + v('I','','2') + dot + v('R','f') + ' d' + v('t')},
     {label: 'Pre-heated melt time', html: v('t','melt') + op('=') + v('t','cold') + dot + '(1' + op('−') + v('q') + ')'}
    ],
    vars: [
     [v('I','n'), 'ANL rating 50 A (holds up to 1.1× = 55 A)'],
     [v('r'), 'Current multiple ' + v('I') + '/' + v('I','n') + ' (~1.2 s at 2×, 1.5 ms at 400 A)'],
     [v('q'), 'Stored heat fraction 0–1 (0 when cold)']
    ],
    body: 'A fuse opens when heat in its narrow neck reaches melting point, not the instant it passes the rating. Above 1.1× rating, heating grows with ' + v('I','','2') + ', and leftover heat ' + v('q') + ' cuts the hold time.'
   }
  },

  'mcb-trip': {
   ko: {
    eqs: [
     {label: '열동 트립', html: cond(v('t','th') + op('=') + frac('9', v('r','','2') + op('−') + '1.21') + ' s', '1.1 < ' + v('r') + ' < 5')},
     {label: '전자 순시 트립', html: cond(v('t','mag') + op('=') + '9 ms', v('I') + ' ≥ 5' + v('I','n'))}
    ],
    vars: [
     [v('r'), '차단기 정격 배수 ' + v('I') + '/' + v('I','n') + ' (63 A 기준 순시 315 A)'],
     ['단락 전류', '전원측 552 A (0.087 Ω) / 부하측 403 A (0.119 Ω)'],
     ['보호 협조', '부하측 50 A 퓨즈(1.5 ms)가 63 A MCB(9 ms)보다 먼저 차단']
    ],
    body: '정격의 5배 미만 과부하에서는 바이메탈이 열에 휘어 천천히 걸쇠를 풀고 5배(315 A) 이상 단락에서는 전자석이 9 ms 만에 당긴다. 부하측 단락(403 A)은 50 A 퓨즈가 약 1.5 ms 만에 먼저 끊어 차단기를 지킨다.'
   },
   en: {
    eqs: [
     {label: 'Thermal trip', html: cond(v('t','th') + op('=') + frac('9', v('r','','2') + op('−') + '1.21') + ' s', '1.1 < ' + v('r') + ' < 5')},
     {label: 'Magnetic instant trip', html: cond(v('t','mag') + op('=') + '9 ms', v('I') + ' ≥ 5' + v('I','n'))}
    ],
    vars: [
     [v('r'), 'Breaker multiple ' + v('I') + '/' + v('I','n') + ' (315 A magnetic at 63 A)'],
     ['Fault A', 'Supply side 552 A (0.087 Ω) / load side 403 A (0.119 Ω)'],
     ['Coordination', 'Load-side 50 A fuse (~1.5 ms) clears before 63 A MCB (9 ms)']
    ],
    body: 'Below 5× rating, heat bends the bimetal strip slowly into the latch; at 5× (315 A) or more, the solenoid trips in 9 ms. A 403 A load short melts the 50 A fuse in ~1.5 ms before the 63 A breaker reacts.'
   }
  },

  'short-awg': {
   ko: {
    eqs: [
     {label: '단락 전류', html: v('I','short') + op('=') + frac(v('V','bat'), v('R','loop'))},
     {label: '전선 온도 상승률', html: frac('d' + v('T'), 'd' + v('t')) + op('∝') + fence(frac(v('I'), v('A')), '2')}
    ],
    vars: [
     [v('R','wire'), v('ρ') + v('L') + '/' + v('A') + ' (구리 비저항 0.01724 Ω·mm²/m)'],
     [v('A'), '10 AWG 5.26 / 16 AWG 1.31 / 22 AWG 0.326 mm²'],
     [v('c'), '구리 비열 385 J/(kg·K), 구리 질량은 단면적 ' + v('A') + '에 비례']
    ],
    body: '전선 단면적이 1/4로 줄면 저항은 4배 커지고 구리 양도 1/4로 줄어 같은 전류에서 온도 상승 속도가 16배 뛴다. 특히 22 AWG는 선 저항 때문에 단락 전류가 315 A 아래로 떨어져 차단이 늦어지는 사이 피복이 녹는다.'
   },
   en: {
    eqs: [
     {label: 'Short-circuit current', html: v('I','short') + op('=') + frac(v('V','bat'), v('R','loop'))},
     {label: 'Wire heating rate', html: frac('d' + v('T'), 'd' + v('t')) + op('∝') + fence(frac(v('I'), v('A')), '2')}
    ],
    vars: [
     [v('R','wire'), v('ρ') + v('L') + '/' + v('A') + ' (copper ρ = 0.01724 Ω·mm²/m)'],
     [v('A'), '5.26 (10 AWG) / 1.31 (16 AWG) / 0.326 mm² (22 AWG)'],
     [v('c'), 'Copper specific heat 385 J/(kg·K); mass scales with ' + v('A')]
    ],
    body: 'Quartering wire area raises resistance 4× with a quarter the copper mass, jumping d' + v('T') + '/d' + v('t') + ' 16×. On 22 AWG, wire resistance drags fault current below 315 A, delaying trip while insulation melts.'
   }
  },

  'contact-lug': {
   ko: {
    eqs: [
     {label: '접점 발열', html: v('P','c') + op('=') + v('I','','2') + dot + v('R','c')},
     {label: '정상 단자 온도', html: v('T','ss') + op('=') + v('T','amb') + op('+') + v('R','th') + dot + v('P','c')}
    ],
    vars: [
     [v('R','c'), 'XT90 0.5 / 링 1 / 맨선 14 / 느슨함 35 mΩ'],
     ['산화막', '표면 부식 시 접촉 저항 2.5배 증가'],
     [v('R','th'), '단자 열저항 12 °C/W (주위 온도 25 °C)']
    ],
    body: '접촉 저항이 수십 mΩ만 되어도 30 A가 흐르면 좁은 한 점에 수십 W 열이 몰려 단자 온도가 150 °C를 넘긴다. 기밀 압착과 스프링 접점은 닿는 점을 늘리고 공기를 막아 산화와 과열을 함께 줄인다.'
   },
   en: {
    eqs: [
     {label: 'Contact heating', html: v('P','c') + op('=') + v('I','','2') + dot + v('R','c')},
     {label: 'Steady terminal temperature', html: v('T','ss') + op('=') + v('T','amb') + op('+') + v('R','th') + dot + v('P','c')}
    ],
    vars: [
     [v('R','c'), 'XT90 0.5 / ring 1 / bare 14 / loose 35 mΩ'],
     ['Oxide', 'Surface oxidation multiplies ' + v('R','c') + ' by 2.5×'],
     [v('R','th'), 'Thermal resistance 12 °C/W above 25 °C ambient']
    ],
    body: 'Even tens of milliohms at a loose joint focus tens of watts into one spot at 30 A, pushing past 150 °C. Gas-tight crimps add touch points and seal out air, preventing oxide overheating.'
   }
  },

  'common-busbar': {
   ko: {
    eqs: [
     {label: '공통 귀환 전류 (KCL)', html: v('I','ret') + op('=') + big('∑') + v('I','k')},
     {label: '쇼팅 바 전위', html: v('V','bar') + op('=') + v('V','s') + op('−') + v('I') + dot + v('R','load')}
    ],
    vars: [
     [v('I','ret'), '4개 분기 합계 100 mA (전조등 36 + 좌 18 + 우 18 + 릴레이 28 mA)'],
     ['TB8 바', '12극 15 A 금속 쇼팅 바 (공통 0 V 귀환)'],
     [v('V','bar'), '정상 0 V / 공통선 단선 시 ' + v('I') + ' = 0으로 24 V 부동']
    ],
    body: '공통 귀환선 한 가닥에는 켜진 모든 부하의 전류가 합쳐져 흐른다. 이 선이 끊어지면 전류가 0이 되어 부하 양단 전압강하가 사라지고 쇼팅 바 전체가 24 V로 뜬다.'
   },
   en: {
    eqs: [
     {label: 'Common return current (KCL)', html: v('I','ret') + op('=') + big('∑') + v('I','k')},
     {label: 'Busbar potential', html: v('V','bar') + op('=') + v('V','s') + op('−') + v('I') + dot + v('R','load')}
    ],
    vars: [
     [v('I','ret'), 'Sum of 4 branches: 100 mA (36 + 18 + 18 + 28 mA)'],
     ['TB8 bar', '12P 15 A metal shorting bar (shared 0 V return)'],
     [v('V','bar'), '0 V normal / floats to 24 V when common return opens']
    ],
    body: 'One shared return wire carries the sum of every active branch current. If it opens, zero current leaves no voltage drop across the loads, pulling the entire busbar up to 24 V.'
   }
  }
 };
})();
