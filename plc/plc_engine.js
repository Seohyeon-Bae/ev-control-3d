/* ============================================================================
 * 전기차 동아리 제어반 · PLC 시뮬레이션 엔진
 * 기준: 전기차 PLC (1).xgwx (2024-06-28 저장) NewProgram 기반 수정안 (우측 지시 P00030 → P0002A)
 * 순수 오프라인 자립형 모듈 (외부 라이브러리 없음)
 * ============================================================================ */

(function (global) {
  'use strict';

  const IO_INPUT_META = [
    { addr: 'P00000', sym: 'START_IN',        name: '시동 버튼',              box: 'C1',         kind: '버튼(상승에지)',        basis: '확인(2024 .xgwx · 영상 V3)',                          status: 'verified' },
    { addr: 'P00001', sym: 'D_IN',            name: 'D(전진) 버튼',           box: 'C2',         kind: '버튼(브레이크+상승에지)', basis: '확인(2024 .xgwx · 실동작 정정: 브레이크 중 상승에지만)', status: 'verified' },
    { addr: 'P00002', sym: 'N_IN',            name: 'N(중립) 버튼',           box: 'C2',         kind: '버튼(상승에지)',        basis: '확인(2024 .xgwx · 실동작 정정: 시동 중 언제든 가능)',   status: 'verified' },
    { addr: 'P00003', sym: 'R_IN',            name: 'R(후진) 버튼',           box: 'C2',         kind: '버튼(브레이크+상승에지)', basis: '확인(2024 .xgwx · 실동작 정정: 브레이크 중 상승에지만)', status: 'verified' },
    { addr: 'P00004', sym: 'BRAKE',           name: '브레이크 리미트',         box: 'C3',         kind: '리미트 스위치',         basis: '확인(2024 .xgwx · D/R 변속 허용·MC 차단·SSR 유지)',    status: 'verified' },
    { addr: 'P00005', sym: 'HORN_IN',         name: '경적(실물 미설치 · 예비)', box: '미설치(예비)', kind: '조작 없음(비활성)',    basis: '실물 미설치 확정(원본 P00005 예비 · 물리 단자/조작 없음)', status: 'uninstalled', disabled: true },
    { addr: 'P00006', sym: 'LAMP_IN',         name: '전후등 스위치',           box: 'C4',         kind: '선택 스위치',          basis: '확인(2024 .xgwx · 시동과 무관)',                      status: 'verified' },
    { addr: 'P00007', sym: 'LTS_IN',          name: '좌 방향지시',             box: 'C4',         kind: '3위치 선택(좌)',       basis: '확인(2024 .xgwx · 영상 V2 · 시동과 무관)',             status: 'verified' },
    { addr: 'P00008', sym: 'RTS_IN',          name: '우 방향지시',             box: 'C4',         kind: '3위치 선택(우)',       basis: '확인(2024 .xgwx · 영상 V2 · 시동과 무관)',             status: 'verified' },
    { addr: 'P00009', sym: 'EMERGENCY_LIGHT', name: '비상점멸 버튼',           box: 'C4',         kind: '버튼(CTR · 독립)',     basis: '확인(2024 .xgwx · 영상 V2 · 시동과 무관)',             status: 'verified' }
  ];

  const IO_OUTPUT_META = [
    { addr: 'P00020', sym: 'PWR',        name: '전원 표시등',              com: 'COM0', target: 'C5 POWER 램프(노랑 · U단자)',                                       basis: '확인(2024 .xgwx · 설명서 7-17 · 표시등 노랑)',                 status: 'verified' },
    { addr: 'P00021', sym: 'START_OUT',  name: '시동 표시 / SSR 제어',     com: 'COM0', target: 'C5 START(노랑) + A12-4(빨강, 두 가닥)→B7 12번 극→B2 SSR 3(+) + 컨트롤러 PWR(7)(추정 · K4 미사용)', basis: '시동 중 SSR 상시 ON 사용자 확인 · P21 2가닥(표시등 황+코일 적)/A12-4/B7 추정', status: 'estimated' },
    { addr: 'P00022', sym: 'D_OUT',      name: 'D 표시 / B8 CH1',          com: 'COM0', target: 'C6 D(노랑) + A12-1(빨강, 두 가닥)→B7(9~13적)→B8 CH1(추정)',          basis: '출력·단자대 경유 확인 · 2가닥(황+적)·B7 배정 추정',             status: 'estimated' },
    { addr: 'P00023', sym: 'N_OUT',      name: 'N 표시등',                 com: 'COM0', target: 'C6 N 램프(노랑 · A판 연결 · U단자)',                                 basis: '확인(2024 .xgwx · 영상 V3 · 표시등 노랑)',                     status: 'verified' },
    { addr: 'P00024', sym: 'R_OUT',      name: 'R·후진 / B8 CH2',          com: 'COM1', target: 'C6 R·C7 후진(노랑) + A12-2(빨강, 두 가닥)→B7(9~13적)→B8 CH2',        basis: '출력·단자대 경유 확인 · 2가닥(황+적)·B7 배정 추정',             status: 'estimated' },
    { addr: 'P00025', sym: 'MC_PWR',     name: '전자접촉기(MC-40a) 제어',   com: 'COM1', target: 'A12-5(빨강 1가닥)→B7(9~13적)→B3 MC-40a 코일 A1(추정)',               basis: 'MC만 M0·(D|R)·/BRK 동작 사용자 확인 · 코일 전용 빨강 1가닥/A12-5/B7 추정', status: 'estimated' },
    { addr: 'P00026', sym: 'BRAKE_LAMP', name: '브레이크등 / B8 CH3',       com: 'COM1', target: 'C7 브레이크(노랑) + A12-3(빨강, 두 가닥)→B7(9~13적)→B8 CH3',         basis: '출력·단자대 경유 확인 · 2가닥(황+적)·B7 배정 추정',             status: 'estimated' },
    { addr: 'P00027', sym: 'HORN_OUT',   name: '경적 출력(실물 미설치·예비)', com: 'COM1', target: '실물 미설치 확정(원본 P00027 예비 · 물리 단자 없음)',                basis: '실물 미설치 확정(원본 예비 주소)',                             status: 'uninstalled', disabled: true },
    { addr: 'P00028', sym: 'LAMP_OUT',   name: '전후등 출력',              com: 'COM2', target: 'C7 전후등 램프(노랑 · U단자)',                                      basis: '확인(2024 .xgwx · 설명서 7-17 · 시동과 무관 · 표시등 노랑)',    status: 'verified' },
    { addr: 'P00029', sym: 'LTS_OUT',    name: '좌 방향지시(상시)',         com: 'COM2', target: 'A6 R4T 코일 CH1(빨강 1가닥 · 추정)→C8 좌(노랑)',                     basis: '출력 확인 · 코일 전용 빨강 1가닥 · A6 채널 추정 · 시동과 무관', status: 'estimated' },
    { addr: 'P0002A', sym: 'RTS_OUT',    name: '우 방향지시(상시)',         com: 'COM2', target: 'A1 TB17 → A6 6 → C8 우', basis: '사용자 지정 수정안', status: 'revised' }
  ];

  // 최신 정정 반영 결선표 (부하별 전선색 · 단자/슬리브 규격 · X24(A8) 쇼트바 · B7+B8 동일 레일 · W27 컨트롤러 PWR(7) = P21 START 24 V 추정)
  const WIRING_TABLE = [
    { id: 'W01', group: '48V 입력', from: 'BAT1·BAT2 (A판 위 나란히)', to: 'A9·A10 XT90 → TB1(A3) T1/T3·T2/T4', spec: '10AWG 적·흑 · 링(O) 단자 · 검정 수축튜브', status: 'verified', basis: '사용자 확인', note: 'XT90은 배터리→A판만 사용' },
    { id: 'W02', group: '48V',      from: 'TB1 아래 T1·T2(+)',       to: 'A11 V1 역전류 방지 다이오드(극 배열 추정) → A2 2P MCB(1·3) → TB2 T1·T2', spec: '10AWG 적 · 링(O) 단자 · 검정 수축튜브', status: 'verified', basis: '사진 확인', note: '배터리 2개 (+)를 차단기 각 극이 차단' },
    { id: 'W03', group: '48V',      from: 'TB1 아래 T3·T4(−)',       to: 'TB2 T3·T4', spec: '10AWG 흑 · 링(O) 단자 · 검정 수축튜브', status: 'verified', basis: '사진 확인', note: '0V(−) 직통' },
    { id: 'W04', group: '48V 병렬', from: 'TB2 위 T1–T2 / T3–T4',    to: '점퍼 루프', spec: '10AWG 적·흑 · 링(O) 단자 · 검정 수축튜브', status: 'verified', basis: '사진 확인', note: '차단기 뒤에서 두 배터리 병렬 합류' },
    { id: 'W05', group: '48V→24V',  from: 'TB2 아래 T2(+)·T4(−)',    to: 'A5 DC-DC(G1 · 48→24V 10A) 입력', spec: '16AWG 적·흑 · 링(O) 단자 · 검정 수축튜브', status: 'verified', basis: '원본 대조 정정', note: '기존 T1·T3에서 T2·T4로 정정' },
    { id: 'W06', group: '24V 제어', from: 'A5 DC-DC(G1) 출력 0V(흑)·+24V(황)', to: 'X24(A8) 12번 극(0V 흑)·13번 극(+24V 황)', spec: '흑(0V)·황(+24V) · 링(O) 단자(흑/적 비닐캡)', status: 'verified', basis: '사진·사용자 확인', note: 'X24(A8) 위 12극(1~12) 검정 쇼트바(0V) · 아래 12극(13~24) 빨강 쇼트바(+24V)' },
    { id: 'W07', group: '48V 급전', from: 'TB2 아래 T1(+)·T3(−)',    to: 'TB3(B5) 위 T1(+)·T3(−)', spec: '10AWG 적·흑 · 양끝 링(O) 압착 터미널 · 검정 수축튜브', status: 'mixed', basis: '직결 사용자 확인 / 번호 배정 추정', note: '판간 XT90(X1) 삭제 · 압착단자 직결' },
    { id: 'W08', group: '48V',      from: 'TB3 아래 T1(+)',          to: 'B4 ANL 퓨즈 → TB4(B6) T1(+)', spec: '10AWG 적 · 링(O) 단자 · 검정 수축튜브', status: 'unconfirmed', basis: '사진 확인 · 퓨즈 정격 미확인', note: 'B판 주전원 보호 퓨즈' },
    { id: 'W09', group: '48V',      from: 'TB3 아래 T3(−)',          to: 'TB4(B6) T3(−)', spec: '10AWG 흑 · 링(O) 단자 · 검정 수축튜브', status: 'verified', basis: '사진 확인', note: 'B판 48V 기준 0V' },
    { id: 'W10', group: '삭제됨',   from: '(구 TB4 T1-T2/T3-T4 점퍼)', to: '원본 대조로 삭제', spec: '해당 없음', status: 'deleted', basis: '원본 대조 삭제', note: '사진에 없는 점퍼 · W11/W13 정정으로 불필요' },
    { id: 'W11', group: '48V',      from: 'TB4 T1 아래 → 하부 덕트', to: 'B2 SSR(GJ100DD) 1번', spec: '10AWG 적 · 링(O) 단자 · 검정 수축튜브', status: 'estimated', basis: '원본 대조 · 덕트 내부 동일선 추정', note: 'TB4 T1 아래서 하부 덕트 경유 SSR 1 상승' },
    { id: 'W12', group: '48V',      from: 'B2 SSR 2번 (+ 10W 1kΩ 병렬)', to: 'B1 컨트롤러 B+', spec: '10AWG 적 · 링(O) 단자 · 노란 수축튜브', status: 'verified', basis: '사진 · 컨트롤러 설명서 p.8', note: 'SSR 양단 B2-R(10W 1kΩ) 프리차지 저항 · 컨트롤러 B+ 측 노란 수축튜브' },
    { id: 'W13', group: '48V',      from: 'TB4 T3 위 공용',          to: 'B1 컨트롤러 B−', spec: '10AWG 흑 · 링(O) 단자 · 노란 수축튜브', status: 'verified', basis: '원본 대조 정정', note: 'TB3에서 온 검정선과 T3 위 공용 체결 · 컨트롤러 B− 측 노란 수축튜브' },
    { id: 'W14', group: '3상 동력', from: 'B1 컨트롤러 상 출력(U·V·W)', to: 'B3 MC-40a(MC1) 상단 L1·L2·L3', spec: '5.0SQ 노·초·파 · 링(O) 단자 · 노란 수축튜브', status: 'verified', basis: '사진 확인', note: '컨트롤러 출력이 MC1 상단 입력으로 연결(노란 수축튜브)' },
    { id: 'W15', group: '3상 동력', from: 'B3 MC-40a(MC1) T1·T2·T3', to: '모터 M U·V·W 단자대', spec: '5.0SQ 노·초·파 · 링(O) 단자 · 노란 수축튜브', status: 'estimated', basis: '영상(모터 단자 색) · 덕트 경로 추정', note: '모터(T)는 B판 오른쪽 배치' },
    { id: 'W16', group: 'PLC 전원', from: 'X24(A8) +24V(13~24)·0V(1~12)', to: 'A1 PLC 전원단자', spec: '황(적/흑 비닐캡) · U(포크) 단자', status: 'verified', basis: 'LS 설명서 7-17', note: 'DC 24V 공급 시 RUN(F00000=1)' },
    { id: 'W17', group: 'PLC COM',  from: 'X24(A8) +24V(아래 12극 빨강 쇼트바)', to: 'COM0(P20–23)·COM1(P24–27)·COM2(P28–2B)', spec: '황 · U(포크) 단자(적 비닐캡)', status: 'verified', basis: 'LS 설명서 7-17', note: '릴레이 출력 4점당 1 COM (+24V 출력)' },
    { id: 'W18', group: 'PLC 입력', from: 'C1–C4 전체 입력 스위치(A판 연결)', to: 'A1 PLC P00000–P00009 (입력 COM=0V)', spec: '황(신호) · U(포크) 단자(적/흑 비닐캡)', status: 'verified', basis: '2024 .xgwx · A판 연결 확정', note: '브레이크·등화·스위치 전부 A판 연결(경적 P00005/P00027 실물 미설치 확정 · 예비)' },
    { id: 'W19', group: '표시등',   from: 'P00020–P24·P26·P28',      to: 'C5–C7 표시등(A판 연결)', spec: '황(표시등) · U(포크) 단자(적 비닐캡)', status: 'estimated', basis: '2024 .xgwx · A판 연결 확정 · 후진등 추정', note: 'P21·P22·P24·P26은 표시등(황)+릴레이/SSR(적) 두 가닥 체결 · 모터·페달 외 입출력 A판 연결' },
    { id: 'W20', group: '방향지시', from: 'P00029(LTS)·P0002A(RTS)', to: 'A6 R4T 코일 CH1·CH2 (0V 복귀 흑)', spec: '16AWG 적(P29 코일 1가닥)·흑(0V) · U(포크) 단자(적/흑 비닐캡)', status: 'revised', basis: 'P29·P2A', note: 'TB16, TB17 → A6 5, 6' },
    { id: 'W21', group: '플래셔',   from: 'FL1(A7) 플래셔 L 단자',   to: 'A6 13 → 13–14 2극 쇼트바 → C8 좌·우 램프(A판)', spec: '황(L·신호) · 패스톤 절연 암 평형단자(끼움식)→U단자', status: 'estimated', basis: '사용자 지정 · 주기 가변', note: '외부 플래셔가 점멸 생성(PLC 타이머 없음)' },
    { id: 'W22', group: '플래셔',   from: 'X24(A8) +24V(아래 적)·0V(위 흑)', to: 'FL1(A7) 24 V B+(적)·E(흑)', spec: '16AWG 적(B+)·흑(E) · 패스톤 절연 암 평형단자(끼움식)', status: 'verified', basis: '사진·사용자 확인(B+=적·L=황·E=흑)', note: 'LED용 24V 0.1–150W · 평형 암단자 끼움식' },
    { id: 'W23', group: 'B 제어',   from: 'PLC P22·P24·P26·P21(각 적 2번째 가닥)·P25(적 1가닥)·0V(흑)', to: 'A12 6극 왼쪽 1–6', spec: '16AWG 적(1–5)·흑(6) · U(포크) 단자(적/흑 비닐캡)', status: 'estimated', basis: 'A12 연결 사용자 확인 · 신호 배정 추정', note: '1:D 2:R 3:BRK 4:START(SSR 3 추정 · K4 미사용) 5:MC(추정) 6:0V(추정)' },
    { id: 'W24', group: 'B 제어',   from: 'A12 6극 → B7 14극 단자대(9~13적·14흑 · B8과 동일 35mm DIN 레일)', to: 'B8 R4T 코일 1–3(K1~K3 · K4 미사용) · B2 SSR(A12-4) · B3 MC(A12-5)', spec: '16AWG 적(9–13)·흑(14) · U(포크) 단자(적/흑 비닐캡)', status: 'estimated', basis: '단자대 경유·B7+B8 동일 레일 사용자 확인 · 극별 배정 추정', note: 'B7 1~8번 노랑(홀·페달), 9~13번 빨강(제어), 14번 검정(0V) · K4(CH4) 미사용' },
    { id: 'W25', group: 'B 제어',   from: 'A12-4(START)·A12-5(MC)·A12-6(0V) → B7(9~13적·14흑)', to: 'B2 SSR 입력 3(+)/4(−) · B3 MC 코일 A1/A2', spec: '16AWG 적·흑(코일/SSR 구동선) · U(포크) 단자(적/흑 비닐캡)', status: 'estimated', basis: '기능(SSR=시동 중 상시 ON, MC=M0·(D|R)·/BRK)·코일 적/흑 사용자 확인 · 단자 배정 추정', note: 'SSR은 P21(A12-4) 이용 가정(K4·핀15 미사용), MC만 P25(A12-5), 코일 0V 복귀 흑(A12-6)' },
    { id: 'W26', group: '컨트롤러 신호', from: 'B8 R4T 접점 CH1–CH3(K1~K3 · 공통 RTN · K4 미사용)', to: '컨트롤러 FWD(12)·REV(14)·BRK(13) (핀15 Micro_SW 미결선)', spec: '황(신호 · U단자)→방수 커넥터→하네스 슬리브', status: 'estimated', basis: '컨트롤러 V4.1 p.15 Fig 4.1 · 채널 추정 · 실제 설정 미확인', note: 'Forward Enable / Foot Disable 가정: 12·14 배타 ON 시 구동, 15 Micro_SW·K4 미사용' },
    { id: 'W27', group: '컨트롤러 전원', from: 'B7 12번 극 (P21 START_OUT 24 V · A12-4)', to: '컨트롤러 PWR(Pin 7 · 하네스 분홍선)', spec: '황 · U(포크) 단자(적 비닐캡) → 커넥터', status: 'estimated', basis: 'START 출력·판간 6가닥 중 하나 = 사용자 추정 · 미추적', note: 'PWR 18~90 V·약 30 mA(컨트롤러 V4.1). 24 V 0V와 컨트롤러 B− 공통 여부 확인 필요. SSR1 출력부에 얇은 선 없음(사용자 확인)' },
    { id: 'W28', group: '스로틀',   from: 'PED 풋 페달(B판 연결)',    to: 'TB6 3극 → B7(6~8번 황) → 컨트롤러 4·3·20', spec: '흑 원형 케이블 · B7 측 황 U(포크) 단자(적/흑 비닐캡)', status: 'estimated', basis: '영상·사진 · B판 연결 확정 · 3선 대응 추정', note: '모터(홀)·페달만 B판 외부 연결' },
    { id: 'W29', group: '홀 센서',  from: '모터 M 홀 케이블(B판 연결)', to: 'TB5 5극 → B7(1~5번 황) → 컨트롤러 5·18·17·16·21', spec: '회색 다심(적·백·청·황·흑) · B7 측 황 U(포크) 단자', status: 'estimated', basis: '영상·사진 · B판 연결 확정 · A/B/C 순서 추정', note: 'BLDC 회전자 위치 검출' }
  ];

  // 원본 2024 .xgwx 대비 수정 내역 (주석·참고용 — 실제 실행은 사용자 실동작 정정안 적용, 원본 .xgwx 파일 보존)
  const ORIGINAL_DIFF_NOTES = [
    {
      rung: 'Rung 3.5 (신규 추가) · Rung 4 (유지)',
      original: '원본 .xgwx에는 /M00000 기어 기억 리셋이 없어 시동 상태(M0)를 꺼도 M1·M2·M3가 남고, 재시동 시 Rung 4([P M0]→SET M2)가 기존 M1/M3를 지우지 않아 중첩이 발생함.',
      revised: '[사용자 확인 기능] C0000→M00000 이후 [/ M00000] 조건으로 M1·M2·M3 모두 RST. START OFF 시 기어가 즉시 리셋되며 재시동 시 N(M2)만 단독 SET됨.'
    },
    {
      rung: 'Rung 5 (D·R 브레이크 인터록 추가)',
      original: '원본 .xgwx는 시동 중(M0=1) 브레이크 조건 없이 D/N/R 버튼 상승에지로 즉시 변속됨.',
      revised: '[사용자 확인 기능] D·R 선택은 브레이크(P00004)를 밟은 상태에서의 상승에지 시에만 허용(N→D/R 및 D↔R 직접 전환 가능). 브레이크 없이 누르면 기존 기어 유지. N은 시동 중 언제든 전환 가능.'
    },
    {
      rung: 'Rung 7 & SSR / MC 분리 제어 · 컨트롤러 V4.1 p.15 Fig 4.1',
      original: '원본 .xgwx는 P00025 = (M1 OR M3) AND NOT M4로 M0 조건이 없고, 기존 추정 결선에서는 MC와 SSR을 P00025에 함께 묶었음.',
      revised: '[사용자 확인 기능 vs 추정 배선] A2 ON에서 시동(M0) ON이면 N·브레이크 중에도 SSR은 계속 ON, M0 OFF면 SSR OFF(P21 START_OUT 및 A12-4→SSR 3 이용 추정). MC만 P25 = M0 AND (M1 OR M3) AND NOT M4로 동작(브레이크 밟으면 떨어지고 떼면 붙음 · A12-5→MC, A12-6→0V 추정). 컨트롤러 V4.1 p.15 Fig 4.1(Forward Enable / Foot Disable 가정)에 따라 K4(B8 CH4)와 핀 15(Micro_SW)는 미결선·미사용(false 고정).'
    },
    {
      rung: '등화 · 후진 · 경적 · P0002A',
      original: '등화류(P06/P07/P08/P09)는 시동과 무관, 비상 C0001은 Rung 12에 위치해 다음 스캔 P29·P30에 반영. 원본에 P00005/P00027 경적 주소가 존재.',
      revised: '등화류 시동 무관 및 Rung 12 스캔 순서 유지, 후진 속도 제한 없음(정·역 동일 5000 rpm 추정). 경적(P00005·P00027)은 실물 미설치 확정(원본 예비 · 물리 단자/조작 비활성화). P0002A은 기본유닛 범위 외로 물리단자 미확인 유지.'
    }
  ];

  // kg·m². Bare rotor of a 2 kW, 4-pole BLDC motor, plus whatever is bolted to the shaft.
  const rotorInertia = .00018;
  const shaftInertia = {fan:.00012,flywheel:.0045,wheel:.0022,dyno45:.0012,dyno60:.0016};
  class EVSimulatorEngine {
    constructor() {
      // 실제 실행은 반드시 사용자 수정안 (MC 잔류 해소 · 시동 OFF 인터록 필수)
      this.logicMode = 'revised';
      this.specs = {
        maxRpm: 5000,
        revLimit: 1.0,
        throttleCurve: 'linear',
        regenMode: 'normal',
        batteryV: 48,
        shaftLoad: 'none',
        brakeType: 'switch',
        diodeInstalled: true,
        brakeAction: 'mc'
      };
      this.reset();
    }

    setSpec(key, value) {
      if (!Object.prototype.hasOwnProperty.call(this.specs, key)) return false;
      this.specs[key] = key === 'diodeInstalled' ? value !== false : value;
      if (key === 'diodeInstalled') this.onDiodeChange?.();
      this.tickPhysics(0);
      return true;
    }

    reset() {
      // 외부 하드웨어 입력 상태
      this.hw = {
        breakerA2: false,     // A2 2P MCB
        startBtn: false,      // C1 P00000 momentary
        dBtn: false,          // C2 P00001 momentary
        nBtn: false,          // C2 P00002 momentary
        rBtn: false,          // C2 P00003 momentary
        brakeSw: false,       // C3 P00004 maintained/limit switch
        brakePct: 0,          // Analog brake pedal 0..100 % (when brakeType === 'analog')
        hornBtn: false,       // P00005 실물 미설치 확정(원본 예비 · 조작 비활성화)
        lampSw: false,        // C4 P00006 selector ON/OFF
        turnPos: 'OFF',       // C4 'L' | 'OFF' | 'R' -> P00007 / P00008
        emergBtn: false,      // C4 P00009 momentary
        pedalPct: 0           // T PED 0..100 %
      };

      // PLC 메모리 및 스캔 상태 (DC PLC 비래치 영역 전원 차단 시 초기화)
      this.plc = this._createClearedPLC();
      this.scanCount = 0;
      this.autoScan = true;
      this.pendingPulses = {}; // { key: remainingScans }

      // 외부 플래셔 (A7 24 V) 독립 발진기 상태
      this.flasher = {
        powered: false,
        loadConnected: false,
        phaseMs: 0,
        periodMs: 720,        // 83 flashes/min
        outL: false
      };

      // 추정 모터·컨트롤러 물리 모델 (BLDC)
      this.motor = {
        electricalDeg: 0, electricalHz: 0,
        rpm: 0,               // + 정회전(D), - 역회전(R)
        pedalLock: false,     // set by brake with pedal down, cleared at pedal zero
        targetRpm: 0,
        angleDeg: 0,
        hallSector: 0,
        hallA: true,
        hallB: false,
        hallC: false,
        throttleV: 0,
        brakeV: 0,
        estCurrentA: 0, busV: 0, controlV: 0, controlW: 0, packCurrentA: 0, regenA: 0,
        brakingMode: 'mc', regenBlockedByDiode: false,
        driveW: 0, mechanicalW: 0, shaftW: 0, lossW: 0, torqueNm: 0, backEmfV: 0, testLoadA: 0, capacitorV: 0,
        statusText: 'Power OFF',
        driveEnabled: false,
        inhibitReason: 'Breaker OFF'
      };

      // 스캔별 래더 활성 상태 및 파생 회로 상태
      this.rungs = {};
      this.derived = {};
      this.quirks = [];
      this.seenQuirks = {
        startOffMcHeld: false,
        restartM2Overlap: false,
        c1ScanDelay: false,
        externalFlasher: false
      };
      this.eventLog = [];

      this._evaluateCircuitAndDerivatives();
      this._log('시스템 초기화 완료 (실동작 정정안 · 시동 중 SSR 유지 / MC 브레이크·기어 연동 · A2 차단기 OFF)');
    }

    _createClearedPLC() {
      return {
        run: false,
        F00000: false,
        P00000: false, P00001: false, P00002: false, P00003: false, P00004: false,
        P00005: false, P00006: false, P00007: false, P00008: false, P00009: false,
        P00020: false, P00021: false, P00022: false, P00023: false, P00024: false,
        P00025: false, P00026: false, P00027: false, P00028: false, P00029: false,
        P0002A: false,
        M00000: false, M00001: false, M00002: false, M00003: false, M00004: false,
        C0000: false, C0000_cv: 0,
        C0001: false, C0001_cv: 0,
        prev: {
          P00000: false, P00001: false, P00002: false, P00003: false,
          M00000: false,
          CTR0_in: false,
          CTR1_in: false
        },
        c1ChangedThisScan: false
      };
    }

    _log(msg, level) {
      const entry = {
        scan: this.scanCount,
        time: new Date().toLocaleTimeString('ko-KR', { hour12: false }),
        msg,
        level: level || 'info'
      };
      this.eventLog.unshift(entry);
      if (this.eventLog.length > 60) this.eventLog.length = 60;
    }

    // 하드웨어 조작 메서드
    setBreaker(on) {
      const next = Boolean(on);
      if (this.hw.breakerA2 === next) return;
      this.hw.breakerA2 = next;
      if (!next) {
        // 전원 차단: PLC 비래치 영역 즉시 소거
        this.plc = this._createClearedPLC();
        this.pendingPulses = {};
        this.flasher.phaseMs = 0;
        this.flasher.outL = false;
        this._log('CB1 2극 차단기 OFF → 48V/24V 차단 및 PLC 무전원 초기화', 'warn');
      } else {
        this._log('CB1 2극 차단기 ON → 48V(TB2·TB3·TB4) 및 24V(PS1·TB8) 투입, PLC RUN', 'ok');
      }
      if (this.autoScan) {
        this.stepScan();
      } else {
        this._evaluateCircuitAndDerivatives();
      }
    }

    // 순간 누름 버튼: 단일 클릭(또는 수동 1스캔 모드)에서도 상승에지가 확실히 1회 포착되도록 제어
    pulseButton(hwKey, label) {
      if (hwKey === 'hornBtn') {
        this.hw.hornBtn = false;
        this._log('경적(P00005/P00027)은 실물 미설치 확정(원본 예비)으로 조작이 비활성화되어 있습니다.', 'warn');
        return;
      }
      if (this.autoScan) {
        // 직전 펄스 해제가 아직 스캔에 반영되기 전 빠른 재클릭이면 먼저 OFF 스캔 1회로 에지 복귀
        if (!this.hw[hwKey]) {
          this.stepScan();
        }
        this.hw[hwKey] = true;
        this._log(`${label} 누름 (입력 ON)`, 'info');
        this.pendingPulses[hwKey] = 1;
        this.stepScan(); // 상승에지 포착 후 pendingPulses=0으로 즉시 hw[hwKey]=false 복귀
      } else {
        // 일시정지(수동 스캔) 모드: 사용자가 '1스캔 실행'을 눌러 단계별 관찰 가능
        this.hw[hwKey] = true;
        this._log(`${label} 누름 (입력 ON · 수동 스캔 대기)`, 'info');
        this.pendingPulses[hwKey] = 1;
        this._evaluateCircuitAndDerivatives();
      }
    }

    setMomentary(hwKey, pressed, label) {
      if (hwKey === 'hornBtn') {
        this.hw.hornBtn = false;
        if (pressed) {
          this._log('경적(P00005/P00027)은 실물 미설치 확정(원본 예비)으로 조작이 비활성화되어 있습니다.', 'warn');
        }
        return;
      }
      const next = Boolean(pressed);
      if (this.hw[hwKey] === next) return;
      this.hw[hwKey] = next;
      delete this.pendingPulses[hwKey];
      if (next && label) this._log(`${label} 누름`, 'info');
      if (this.autoScan) {
        this.stepScan();
      } else {
        this._evaluateCircuitAndDerivatives();
      }
    }

    setSwitch(hwKey, val, label) {
      if (hwKey === 'hornBtn') {
        this.hw.hornBtn = false;
        if (val) {
          this._log('경적(P00005/P00027)은 실물 미설치 확정(원본 예비)으로 조작이 비활성화되어 있습니다.', 'warn');
        }
        return;
      }
      if (this.hw[hwKey] === val) return;
      this.hw[hwKey] = val;
      if (hwKey === 'brakeSw') this.hw.brakePct = val ? 100 : 0;
      if (label) this._log(`${label}: ${typeof val === 'boolean' ? (val ? 'ON' : 'OFF') : val}`, 'info');
      if (this.autoScan) {
        this.stepScan();
      } else {
        this._evaluateCircuitAndDerivatives();
      }
    }

    setBrakePedal(pct) {
      const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
      this.hw.brakePct = clamped;
      const nextSw = clamped > 10;
      if (this.hw.brakeSw !== nextSw) {
        this.hw.brakeSw = nextSw;
        if (this.autoScan) this.stepScan();
        else this._evaluateCircuitAndDerivatives();
      } else {
        this._evaluateCircuitAndDerivatives();
      }
    }

    setPedal(pct) {
      const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
      this.hw.pedalPct = clamped;
      this._evaluateCircuitAndDerivatives();
    }

    // ========================================================================
    // 정확한 PLC 1스캔 실행 (2024 NewProgram Rung 0 -> Rung 12)
    // ========================================================================
    stepScan() {
      const p = this.plc;
      const hw = this.hw;

      // 경적(P00005)은 실물 미설치 확정(원본 예비 · 물리 단자/조작 없음)으로 전원 상태와 무관하게 항상 비활성
      hw.hornBtn = false;

      // 24V 전원 미인가 시 PLC는 스캔하지 않음
      if (!hw.breakerA2 || this.circuit?.ctrl===false) {
        for(const k of Object.keys(this.pendingPulses)) hw[k]=false;
        this.pendingPulses={};
        this.plc = this._createClearedPLC();
        this._evaluateCircuitAndDerivatives();
        return;
      }

      this.scanCount += 1;
      p.run = true;
      p.F00000 = true;
      p.c1ChangedThisScan = false;

      // 1) 입력 이미지 갱신 (Input Refresh)
      p.P00000 = hw.startBtn;
      p.P00001 = hw.dBtn;
      p.P00002 = hw.nBtn;
      p.P00003 = hw.rBtn;
      p.P00004 = { nc: !hw.brakeSw, on: true, off: false }[this.circuit?.brakeContact] ?? hw.brakeSw; // contact pair the wires end on
      p.P00005 = false;
      p.P00006 = hw.lampSw;
      p.P00007 = hw.turnPos === 'L';
      p.P00008 = hw.turnPos === 'R';
      p.P00009 = hw.emergBtn;

      const rawIn=Array.from({length:10},(_,i)=>p['P0000'+i]);
      const g=rawIn.slice(), c=this.circuit;
      if(c?.gearMap)c.gearMap.forEach((j,i)=>{if(j>=0)g[j+1]=rawIn[i+1]});
      const ok=c?.inSrcOk||c?.inMask;
      for(let dst=0;dst<10;dst++){
        const src=c?.plcInRemap?c.plcInRemap[dst]:dst;
        p['P0000'+dst]=src>=0&&(!c||(c.plcInRemap?ok:c.inMask)[src])&&g[src];
      }
      const prevP00 = p.prev.P00000;
      const prevP01 = p.prev.P00001;
      const prevP02 = p.prev.P00002;
      const prevP03 = p.prev.P00003;
      const prevM00 = p.prev.M00000;
      const prevC0in = p.prev.CTR0_in;
      const prevC1in = p.prev.CTR1_in;

      const posP00 = p.P00000 && !prevP00;
      const posP01 = p.P00001 && !prevP01;
      const posP02 = p.P00002 && !prevP02;
      const posP03 = p.P00003 && !prevP03;

      const prevStartOut = p.P00021;
      const prevMC = p.P00025;
      const prevM1 = p.M00001, prevM2 = p.M00002, prevM3 = p.M00003;

      // ---- 섹션 1: 전원/시동 ----
      // Rung 0 (Row 1): [ F00000 ] --- ( P00020 )
      p.P00020 = p.F00000;
      const r0 = p.F00000;

      // Rung 1 (Row 2): [P P00000 ] --- [ CTR C0000 1 ]
      const r1_in = posP00;
      let r1_trig = false;
      if (r1_in && !prevC0in) {
        r1_trig = true;
        if (p.C0000_cv >= 1) {
          p.C0000_cv = 0;
          p.C0000 = false;
        } else {
          p.C0000_cv += 1;
          p.C0000 = (p.C0000_cv === 1);
        }
      }

      // Rung 2 (Row 3): [ C0000 ] --- ( M00000 )
      p.M00000 = p.C0000;
      const r2 = p.C0000;

      // Rung 3 (Row 4): [ M00000 ] --- ( P00021 )
      p.P00021 = p.M00000;
      const r3 = p.M00000;

      // Rung 3.5 [수정 추가]: [/ M00000 ] --- (R M00001), (R M00002), (R M00003)
      // 시동 상태(M00000) OFF 즉시 기어 기억 M1·M2·M3를 모두 리셋 (버튼을 뗀 것과 시동 상태 OFF 구별)
      const r3_5 = !p.M00000;
      if (r3_5) {
        p.M00001 = false;
        p.M00002 = false;
        p.M00003 = false;
      }

      // Rung 4 (Row 5): [P M00000 ] --- (S M00002 )
      // 직전 Rung 3.5(/M0→M1·M2·M3 RST)로 인해 재시동 시 N(M2)만 단독 SET됨
      const posM00 = p.M00000 && !prevM00;
      if (posM00) {
        p.M00002 = true;
      }
      const r4 = posM00;

      // ---- 섹션 2: 제어 ----
      // Rung 5 (Rows 7–18): [ M00000 ] 공통 모선 분기
      // 실동작 정정: D·R 선택은 브레이크(P00004)를 밟은 상태의 상승에지 시에만 허용(N→D/R, D↔R 직접 전환 가능)
      // 브레이크 없이 D·R을 누르면 기존 기어 유지. N은 시동 중(M0=1) 언제든 전환 가능.
      const r5a = p.M00000 && p.P00004 && posP01;
      const r5a_blocked = p.M00000 && !p.P00004 && posP01;
      if (r5a) {
        p.M00001 = true;
        p.M00002 = false;
        p.M00003 = false;
      } else if (r5a_blocked) {
        this._log('D 전환 무시: 브레이크(P00004)를 밟은 상태에서만 D/R 선택 가능 (기존 기어 유지)', 'warn');
      }

      const r5b = p.M00000 && posP02;
      if (r5b) {
        p.M00001 = false;
        p.M00002 = true;
        p.M00003 = false;
      }

      const r5c = p.M00000 && p.P00004 && posP03;
      const r5c_blocked = p.M00000 && !p.P00004 && posP03;
      if (r5c) {
        p.M00001 = false;
        p.M00002 = false;
        p.M00003 = true;
      } else if (r5c_blocked) {
        this._log('R 전환 무시: 브레이크(P00004)를 밟은 상태에서만 D/R 선택 가능 (기존 기어 유지)', 'warn');
      }

      const r5d = p.M00000 && p.M00001;
      p.P00022 = r5d;

      const r5e = p.M00000 && p.M00002;
      p.P00023 = r5e;

      const r5f = p.M00000 && p.M00003;
      p.P00024 = r5f;

      // Rung 6 (Rows 19–20): [ P00004 ] --- ( P00026 ), ( M00004 )
      const r6 = p.P00004;
      p.P00026 = r6;
      p.M00004 = r6;

      // Rung 7 (Rows 21–22) [수정 변경]:
      // - MC 차단 모드(brakeAction === 'mc'): P00025(MC_PWR) = M00000 AND (M00001 OR M00003) AND NOT M00004 (브레이크 시 MC 개방)
      // - 컨트롤러 제동 모드(brakeAction === 'regen'): 브레이크를 밟아도 MC를 끊지 않고 D/R 주행 중 상시 투입 유지 (N·시동 OFF·차단기 OFF 시에만 개방), 제동과 정지 억제는 컨트롤러가 직접 처리
      const r7_or = p.M00001 || p.M00003;
      const r7_regenHold = this.specs?.brakeAction === 'regen';
      const r7 = p.M00000 && r7_or && (!p.M00004 || r7_regenHold);
      p.P00025 = r7;

      if (prevStartOut !== p.P00021) {
        if (p.P00021) {
          this._log('시동 상태(M00000) ON → P00021(START_OUT) ON · B2 SSR 투입 (A12-4→SSR 3 추정)', 'ok');
        } else {
          this._log('[수정 인터록] 시동 상태(M00000) OFF → /M0로 기어 리셋, SSR(P21) 및 MC(P25) 즉시 차단', 'ok');
        }
      }

      // Rung 8 (Row 23): [ P00005 ] --- ( P00027 )
      const r8 = p.P00005;
      p.P00027 = r8;

      // Rung 9 (Row 24): [ P00006 ] --- ( P00028 )
      const r9 = p.P00006;
      p.P00028 = r9;

      // Rung 10 (Rows 25–26): ( [ P00007 ] OR [ C0001 ] ) --- ( P00029 )
      // ★ 스캔 순서: Rung 12에서 C0001이 갱신되기 전에 현재 C0001 값을 읽음!
      const r10_c1_read = p.C0001;
      const r10 = p.P00007 || r10_c1_read;
      p.P00029 = r10;

      // Rung 11 (Rows 27–28): ( [ P00008 ] OR [ C0001 ] ) --- ( P0002A )
      const r11_c1_read = p.C0001;
      const r11 = p.P00008 || r11_c1_read;
      p.P0002A = r11;

      // Rung 12 (Row 29): [ P00009 ] (a접점) --- [ CTR C0001 1 ]
      // CTR은 입력 조건의 상승에지(Off->On)를 검출하여 현재값을 토글
      const r12_in = p.P00009;
      let r12_trig = false;
      if (r12_in && !prevC1in) {
        r12_trig = true;
        p.c1ChangedThisScan = true;
        this.seenQuirks.c1ScanDelay = true;
        if (p.C0001_cv >= 1) {
          p.C0001_cv = 0;
          p.C0001 = false;
        } else {
          p.C0001_cv += 1;
          p.C0001 = (p.C0001_cv === 1);
        }
        this._log(
          `Rung 12 CTR C0001 토글 → ${p.C0001 ? 'ON(CV=1)' : 'OFF(CV=0)'} (스캔 순서상 다음 스캔의 Rung 10·11에 반영)`,
          'info'
        );
      }

      // 에지 검출용 이전 스캔 값 저장
      p.prev.P00000 = p.P00000;
      p.prev.P00001 = p.P00001;
      p.prev.P00002 = p.P00002;
      p.prev.P00003 = p.P00003;
      p.prev.M00000 = p.M00000;
      p.prev.CTR0_in = r1_in;
      p.prev.CTR1_in = r12_in;

      // 래더 시각화용 스냅샷 저장
      this.rungs = {
        r0, r1_in, r1_trig, r2, r3, r3_5, r4,
        r5_gate: p.M00000, r5a, r5a_blocked, r5b, r5c, r5c_blocked, r5d, r5e, r5f,
        r6, r7_or, r7, r8, r9,
        r10, r10_c1_read,
        r11, r11_c1_read,
        r12_in, r12_trig
      };

      // 주요 상태 변화 로그
      if (p.M00001 !== prevM1 || p.M00002 !== prevM2 || p.M00003 !== prevM3) {
        const active = [p.M00001 ? 'D(M1)' : '', p.M00002 ? 'N(M2)' : '', p.M00003 ? 'R(M3)' : ''].filter(Boolean).join('+');
        this._log(`기어 래치 변경 → ${active || '없음'}`, 'info');
      }
      if (p.P00025 !== prevMC) {
        this._log(`P00025(MC_PWR) ${p.P00025 ? 'ON → B3 MC-40a 투입 (A12-5 추정)' : 'OFF → B3 MC-40a 개방'}`, p.P00025 ? 'ok' : 'info');
      }

      // 클릭 펄스 자동 해제 카운트다운
      for (const key of Object.keys(this.pendingPulses)) {
        this.pendingPulses[key] -= 1;
        if (this.pendingPulses[key] <= 0) {
          delete this.pendingPulses[key];
          this.hw[key] = false;
        }
      }

      this._evaluateCircuitAndDerivatives();
    }

    // 물리 시간 진행 (플래셔 발진 + 추정 BLDC 모터 회전 동역학)
    tickPhysics(dtMs) {
      const dt = Math.max(0, Math.min(100, dtMs||0));

      this.motor.brownout=false;
      // 1) A7 외부 플래셔 (24 V) 독립 발진
      const c=this.circuit,a2=this.hw.breakerA2 && (this.specs.batteryV||48)>=35 && (c?.ctrl??true) && (c?.fl??true);
      const load = a2 && ((this.derived.a6Ch1 && (c?.lamps.left??true)) || (this.derived.a6Ch2 && (c?.bar??true) && (c?.lamps.right??true)));

      this.flasher.powered = a2;
      this.flasher.loadConnected = load;

      if (a2 && load) {
        if (!this.seenQuirks.externalFlasher) this.seenQuirks.externalFlasher = true;
        this.flasher.phaseMs = (this.flasher.phaseMs + dt) % this.flasher.periodMs;
        this.flasher.outL = this.flasher.phaseMs < (this.flasher.periodMs * 0.5);
      } else {
        this.flasher.phaseMs = 0;
        this.flasher.outL = false;
      }

      // 2) 추정 모터 동역학 (BLDC)
      this._evaluateCircuitAndDerivatives();
      const d = this.derived;
      const m = this.motor;
      const dtSec = dt / 1000;
      const sp = this.specs || {};
      const maxRpm = sp.maxRpm || 5000;
      const revLim = sp.revLimit || 1.0;
      const vScale = (sp.batteryV || 48) / 48;
      const curve = sp.throttleCurve || 'linear';
      const regen = sp.regenMode || 'normal';
      const sLoad = sp.shaftLoad || 'none';

      // 목표 RPM 계산 (추정 모델)
      m.throttleV = (!this.derived.controllerOn || this.circuit?.gas === false) ? 0 : +(0.8 + this.hw.pedalPct * 0.034).toFixed(2);
      // Brake and pedal together latch the pedal out. Releasing the brake with the pedal still
      // down does not resume drive; the pedal must return to zero first.
      if (this.hw.pedalPct <= 4) m.pedalLock = false;
      else if (this.plc.P00004 || d.kellyBrk || d.directionBlocked || !d.controllerOn || this.circuit?.gas === false || this.circuit?.phases===false || this.circuit?.hall===false || (sp.brakeType==='analog' && this.circuit?.brkAn===false)) m.pedalLock = true;
      const rawThr = this.hw.pedalPct <= 4 || m.pedalLock ? 0 : (this.hw.pedalPct - 4) / 96;
      const effThrottle = rawThr <= 0 ? 0 : curve === 'eco' ? Math.pow(rawThr, 1.65) : curve === 'sport' ? Math.pow(rawThr, 0.65) : rawThr;

      const nominal = sp.batteryV || 48;
      const reverse = d.kellyRev && !d.kellyFwd;
      const sign = (reverse !== !!this.circuit?.phaseReverse) ? -1 : 1;
      m.driveEnabled = d.motorCanDrive;
      m.inhibitReason = d.motorInhibitReason;
      m.targetRpm = d.motorCanDrive ? sign * effThrottle * maxRpm * vScale * (reverse ? revLim : 1) : 0;
      const analog = sp.brakeType === 'analog';
      const pct = analog && this.circuit?.brkAn !== false ? this.hw.brakePct : 0;
      m.brakeV = analog && d.controllerOn && this.circuit?.brkAn !== false ? +(0.8 + pct * .034).toFixed(2) : 0;
      const braking = sp.brakeAction === 'regen' && d.mcMainClosed && d.controllerOn &&
        this.circuit?.phases !== false && this.circuit?.hall !== false && !this.circuit?.motorFault;
      const command = braking ? (analog ? Math.max(0,(pct-10)/90) : +d.kellyBrk) : 0;
      m.regenBlockedByDiode = sp.brakeAction === 'regen' && d.diodeInstalled;
      m.brakingMode = sp.brakeAction !== 'regen' ? 'mc' : d.diodeInstalled ? 'dynamic' : 'regen';
      const strength = regen === 'strong' ? 1.32 : regen === 'coast' ? .66 : 1;
      const wasMoving = Math.abs(m.rpm) > 15;

      // Equivalent DC motor in SI units. Kt = Ke. Phase current is distinct from DC link current.
      // Torque loads approximate the specified additional bus amps at rated speed.
      const J = rotorInertia + (shaftInertia[sLoad] || 0);
      const K = .089, R = .041, rad = Math.PI/30;
      const drive = !!m.targetRpm && !this.circuit?.motorFault;
      const steps = Math.max(1,Math.ceil(dt/4)), h = dtSec/steps;
      let travel = 0;
      m.controlV = d.bus24 ? 24 : 0;
      m.controlW = d.bus24 ? 5.04 + .43*Object.values(d.lamps).filter(Boolean).length +
        9*d.mcCoil + .36*d.ssrIn + .87*d.kellyPwr + .226*(+d.a6Ch1+d.a6Ch2+d.b8Ch1+d.b8Ch2+d.b8Ch3) +
        (this.circuit?.fl===false ? 0 : .36+.6*this.flasher.outL) : 0;
      const aux = d.bus24 ? 1.44+m.controlW/.90 : 0;
      const testA=drive ? m.testLoadA : 0;
      const resistance = this.circuit && this.circuit.one !== this.circuit.two ? .122 : .098;
      for(let j=0;j<steps;j++){
        const speed=Math.abs(m.rpm), omega=speed*rad, u=Math.min(1.2,speed/5000);
        const inertiaDir=Math.sign(m.rpm)||sign;
        const attachment=sLoad==='fan' ? .095*u*u : (sLoad==='wheel'?.14:sLoad==='flywheel'?.11:
          sLoad==='dyno45'?2.12:sLoad==='dyno60'?3.74:0)*Math.min(1,speed/450);
        const friction=.056+.22*u, drag=friction+attachment;
        const error=Math.abs(m.targetRpm)-speed;
        const emf=omega*K;
        let phase=0;
        if(drive && !command && error>=-80){
          // Closed-loop speed control (proportional to speed error, without cheating shaft inertia J), limited by inverter current and voltage sag.
          const request=Math.max(0,Math.min(55,drag/K+.0065*error));
          const available=Math.max(0,nominal-resistance*(aux/Math.max(1,nominal-8)+.06+testA)-emf);
          const limit=available/(R+resistance/.95);
          phase=Math.min(request,limit);
        }
        if(braking && (command || (!drive && d.motorCanDrive && !m.pedalLock && regen!=='coast'))){
          // Blend from lift-off torque, so touching the brake cannot weaken deceleration.
          const lift=regen==='coast'||m.pedalLock?0:3;
          const demand=lift+(30-lift)*command;
          phase=-(demand*strength)*Math.min(1,speed/100);
        }
        const mechanical=emf*phase, copper=phase*phase*R;
        const fade=Math.max(0,Math.min(1,(speed-180)/280));
        const watts=phase<0 ? Math.max(-nominal*20,Math.min(0,mechanical+copper)*.86)*fade : (mechanical+copper)/.95;
        // 1 kΩ precharge with an illustrative 1 mF DC link and a 47 kΩ bleed path.
        const precharge=d.prechargeActive ? Math.max(0,nominal-m.capacitorV)/1000 : 0;
        const standby=d.controllerOn ? .06+testA : d.kellyBPlusFull ? .001 : precharge;
        // Solve V = Voc - R*(I_idle + P/V) on the stable branch.
        const v0=nominal-resistance*standby;
        const excess = -(watts + aux + nominal*standby);
        const blocked = d.diodeInstalled && excess > 0;
        // D1 turns off at zero pack current. Model a regulated DC link with
        // up to 5 V of headroom. Unexported shaft power stays in lossW.
        const v=blocked ? nominal + 5*excess/(excess+250)
          : (v0+Math.sqrt(Math.max(0,v0*v0-4*resistance*(watts+aux))))/2;
        m.busV=d.bus48PostA2?v:0;
        if(d.kellyBPlusFull)m.capacitorV=v;
        else m.capacitorV=Math.max(0,m.capacitorV+h*(1000*precharge-m.capacitorV/47));
        const branch = standby + watts/v;
        m.estCurrentA=d.bus48PostA2 ? (d.diodeInstalled ? Math.max(-aux/v,branch) : branch) : 0;
        m.packCurrentA=m.estCurrentA+aux/v;
        m.driveW=m.estCurrentA*m.busV;
        m.regenA=Math.max(0,-m.packCurrentA);
        m.shaftW=attachment*omega;
        m.mechanicalW=mechanical;
        m.lossW=m.driveW-mechanical-testA*v;
        m.torqueNm=K*phase*inertiaDir;
        m.inertia=J;
        m.backEmfV=emf;
        const next=inertiaDir*Math.max(0,speed+h*(K*phase-drag)/(J*rad));
        travel+=(m.rpm+next)*h*.5;
        m.rpm=next;
      }
      d.busV=m.busV;d.controlV=m.controlV;
      // Undervoltage releases the start latch. Recovery still requires a fresh START.
      if(d.bus24 && m.busV<35){
        m.brownout=true;
        for(const k of Object.keys(this.pendingPulses))this.hw[k]=false;
        this.pendingPulses={};
        this.plc=this._createClearedPLC();
        m.pedalLock=this.hw.pedalPct>4;
        this._evaluateCircuitAndDerivatives();
        m.controlV=0;m.controlW=0;m.estCurrentA=m.packCurrentA=0;
        m.driveW=m.mechanicalW=m.lossW=m.torqueNm=m.regenA=0;
        m.brakeV=0;m.driveEnabled=false;m.targetRpm=0;
      }
      // 컨트롤러 제동 모드에서는 정지 후에도 MC가 개방되지 않으므로 별도 MC 차단 스캔을 유발하지 않는다.

      m.angleDeg = (m.angleDeg + 6 * travel) % 360;
      if (m.angleDeg < 0) m.angleDeg += 360;

      // 6스텝 홀 센서(TB5 -> 컨트롤러 18/17/16)
      // Assumption from TM13-D2056-S-4P: 4 poles, 2 pole pairs. Zero mechanical slip.
      m.electricalDeg = (2 * m.angleDeg) % 360;
      m.electricalHz = Math.abs(m.rpm) * 2 / 60;
      const sector = Math.floor(m.electricalDeg / 60) % 6;
      const hallTable = [
        [true,  false, true ],
        [true,  false, false],
        [true,  true,  false],
        [false, true,  false],
        [false, true,  true ],
        [false, false, true ]
      ];
      m.hallSector = sector;
      m.hallA = hallTable[sector][0];
      m.hallB = hallTable[sector][1];
      m.hallC = hallTable[sector][2];

      this._updateMotorStatusText();
    }

    _updateMotorStatusText() {
      const d = this.derived;
      const m = this.motor;
      m.throttleV = (!this.derived.controllerOn || this.circuit?.gas === false) ? 0 : +(0.8 + this.hw.pedalPct * 0.034).toFixed(2);
      const effThrottle = this.hw.pedalPct <= 4 || m.pedalLock ? 0 : (this.hw.pedalPct - 4) / 96;
      const coasting = Math.abs(m.rpm) > 10;

      // 우선순위별 한 줄 동작·정지 진단 (접촉기 OFF와 회전 관성 감속 구별 · SSR ON 유지 구별 · 회전수/시간은 추정 표기)
      if (!this.hw.breakerA2) {
        m.statusText = coasting
          ? 'Power OFF · Coasting'
          : 'Stop: Breaker OFF';
      } else if (!this.plc.M00000) {
        m.statusText = coasting
          ? 'Start OFF · Coasting'
          : 'Stop: Start OFF';
      } else if (d.directionBlocked) {
        m.statusText = 'Direction change · Wait for standstill';
      } else if (d.kellyBrk) {
        const isAn = this.specs?.brakeType === 'analog';
        const bp = Math.round(this.hw.brakePct || (this.hw.brakeSw ? 100 : 0));
        m.statusText = d.mcMainClosed && d.controllerOn
          ? (coasting ? (isAn ? 'Brake · BRK_AN (' + bp + '%)' : 'Brake · BRK_SW') : (isAn ? 'Stop: Brake ON · BRK_AN' : 'Stop: Brake ON · BRK_SW'))
          : (coasting ? 'Brake · Contactor OPEN · Coasting' : 'Stop: Brake ON · Contactor OPEN');
      } else if (!d.mcMainClosed) {
        m.statusText = this.plc.P00025
          ? (coasting ? 'Contactor coil OPEN · Coasting' : 'Stop: Contactor coil OPEN')
          : (coasting ? 'Neutral · Coasting' : 'Stop: Neutral · Contactor OPEN');
      } else if (d.motorCanDrive && m.pedalLock && !this.plc.P00004) {
        m.statusText = coasting ? 'Pedal held after brake · Coasting' : 'Stop: Release pedal to resume';
      } else if (d.motorCanDrive && effThrottle === 0) {
        m.statusText = coasting
          ? `Contactor ON · Throttle 0% · Coasting (${d.kellyFwd ? 'D' : 'R'})`
          : `Ready: Throttle 0% (SSR·MC ON · ${d.kellyFwd ? 'D' : 'R'})`;
      } else if (d.motorCanDrive) {
        m.statusText = d.kellyFwd
          ? `Driving: D · SSR·MC ON · Throttle ${Math.round(this.hw.pedalPct)}%`
          : `Driving: R · SSR·MC ON · Throttle ${Math.round(this.hw.pedalPct)}%`;
      } else {
        m.statusText = coasting
          ? 'Drive disabled · Coasting'
          : `Stop: ${d.motorInhibitReason}`;
      }
    }

    _evaluateCircuitAndDerivatives() {
      const a2 = this.hw.breakerA2;
      const p = this.plc;

      // 전원 계통
      const c=this.circuit,has=k=>c?.[k]??true;
      const bus48A = has('source');              // BAT1·BAT2 -> A9/A10 XT90 -> TB1
      const bus48PostA2 = bus48A && a2 && has('post');           // TB2 -> W05 / W07 직결 -> TB3 -> B4 -> TB4
      const bus24 = bus48PostA2 && has('ctrl') && (this.specs.batteryV || 48) >= 35 && !this.motor.brownout;                 // A5 DC-DC -> A8 +24V/0V

      // B판 주동력 (SSR과 MC 분리 — 사용자 실동작 정정 반영)
      // - SSR: A2 ON 상태에서 시동(M0) ON이면 N·브레이크 중에도 계속 ON, M0 OFF면 OFF (P21 START_OUT · A12-4→SSR 3 이용 추정)
      // - MC:  P25 = M0 AND (M1 OR M3) AND NOT M4 (A12-5→MC A1, A12-6→0V 추정)
      const ssrIn = bus24 && p.P00021 && has('ssr');  // P00021 START_OUT 이용 가정 (A12-4→SSR 3 추정)
      const ssrOn = bus48PostA2 && ssrIn;
      const prechargeActive = bus48PostA2 && !ssrOn && has('bus'); // B2-R 10W 1kΩ 프리차지 (A2 ON & M0 OFF 대기)
      const kellyBPlusFull = ssrOn && has('bus');
      const kellyPwr = bus24 && p.P00021 && has('pwr');           // W27: P21 START_OUT 24 V가 SSR 3(+)과 컨트롤러 PWR(7)을 함께 켬 (사용자 추정)
      const mcCoil = bus24 && p.P00025 && has('mc'); // A12-5 MC_PWR (PLC P00025와 1:1 일치)
      const mcMainClosed = mcCoil;      // B3 MC-40a L1-L3 -> T1-T3

      // A6 R4T (방향지시 릴레이 · 채널 추정)
      const a6Ch1 = bus24 && (c?.flipTurn?p.P0002A:p.P00029) && has('coilL');
      const a6Ch2 = bus24 && (c?.flipTurn?p.P00029:p.P0002A) && has('coilR');  // TB17 → A6 6

      // C8 좌·우 방향지시등 (외부 플래셔 L 출력 × A6 접점)
      const lampLeftBlink = a6Ch1 && this.flasher.outL && has('fl') && (c?.lamps.left??true);
      const lampRightBlink = a6Ch2 && this.flasher.outL && has('fl') && has('bar') && (c?.lamps.right??true);

      // B8 R4T (제어 릴레이 · 채널 배정 추정 -> 컨트롤러 RTN 스위칭)
      // 컨트롤러 V4.1 인쇄 15쪽 Fig 4.1 (Forward Enable / Foot Disable 가정): K4(CH4) 및 핀 15(Micro_SW) 미결선·미사용(false 고정)
      const b8Ch1 = bus24 && p.P00022 && has('b1');  // K1: D_OUT -> 컨트롤러 FWD(12)
      const b8Ch2 = bus24 && p.P00024 && has('b2');  // K2: R_OUT -> 컨트롤러 REV_SW(14)
      const b8Ch3 = bus24 && p.P00026 && has('b3');  // K3: BRAKE_LAMP -> 컨트롤러 BRK_SW(13)
      const b8Ch4 = false;              // K4: 미사용 고정 (P00021은 SSR 3(+)만 유지)

      const kellyFwd = (c?.reverseCmd?b8Ch2:b8Ch1) && has('fwd');
      const kellyRev = (c?.reverseCmd?b8Ch1:b8Ch2) && has('rev');
      const kellyBrk = this.specs.brakeType === 'analog'
        ? kellyBPlusFull && kellyPwr && has('brkAn') && this.hw.brakePct > 10
        : b8Ch3 && has('brk');
      const physRpm = this.circuit?.phaseReverse ? -this.motor.rpm : this.motor.rpm;
      const directionBlocked = (kellyRev && physRpm > 0) || (kellyFwd && physRpm < 0);
      const kellyMicro = false;         // 핀 15 Micro_SW 미결선·미사용 고정 (Fig 4.1 Foot Disable)

      // 모터 구동 조건 판정 (컨트롤러 Rev 4.1 Fig 4.1 · FWD Enable / Foot Disable 가정 · 실제 설정 미확인)
      // - Pin 12(FWD)·Pin 14(REV_SW) 모두 OFF 또는 모두 ON -> 중립(정지)
      // - 한 쪽만 ON -> 해당 방향 구동 (Foot Disable 가정에서 Pin 15 Micro_SW는 무시)
      // - START를 끄면 MC_PWR가 남아도 M00000=0으로 D_OUT·R_OUT이 꺼져 12·14 모두 OFF(중립)
      let motorCanDrive = false;
      let motorInhibitReason = '';
      if (!a2) {
        motorInhibitReason = 'Breaker OFF';
      } else if (!p.M00000) {
        motorInhibitReason = 'Start OFF';
      } else if (kellyBrk) {
        motorInhibitReason = mcMainClosed ? 'Controller brake' : 'Brake ON · Contactor OPEN';
      } else if (directionBlocked) {
        motorInhibitReason = 'Direction change · Wait for standstill';
      } else if (this.specs.brakeType === 'analog' && !has('brkAn')) {
        motorInhibitReason = 'Brake sensor OPEN';
      } else if (ssrOn && (!kellyBPlusFull || !kellyPwr || !has('gas') || !has('hall') || !has('phases'))) {
        motorInhibitReason = 'Drive circuit OPEN';
      } else if (!ssrOn) {
        motorInhibitReason = !has('ssr') ? 'SSR control OPEN' : 'SSR OFF · Precharge';
      } else if (!mcMainClosed) {
        motorInhibitReason = p.P00025 ? 'Contactor coil OPEN' : 'Neutral · Contactor OPEN';
      } else if (!kellyFwd && !kellyRev) {
        motorInhibitReason = 'Controller FWD/REV OFF · Neutral';
      } else if (kellyFwd && kellyRev) {
        motorInhibitReason = 'Controller FWD/REV interlock';
      } else {
        motorCanDrive = true;
      }

      // 3상 모터 통전 여부
      const motorPhaseEnergized = mcMainClosed && kellyBPlusFull && kellyPwr && has('phases') && has('hall') &&
        ((motorCanDrive && this.hw.pedalPct>4 && !this.motor.pedalLock) ||
         (this.specs.brakeAction==='regen' && kellyBrk && Math.abs(this.motor.rpm)>15));

      this.derived = {
        diodeInstalled: this.specs.diodeInstalled !== false,
        bus48A, bus48PostA2, bus24, controllerOn:kellyBPlusFull && kellyPwr,
        mcCoil, ssrIn, ssrOn, prechargeActive, kellyBPlusFull, kellyPwr, mcMainClosed,
        a6Ch1, a6Ch2,
        lampLeftBlink, lampRightBlink,
        b8Ch1, b8Ch2, b8Ch3, b8Ch4,
        kellyFwd, kellyRev, kellyBrk, kellyMicro,
        motorCanDrive, motorInhibitReason, motorPhaseEnergized, directionBlocked,
        // C5-C8 표시등
        lamps: {
          power: bus24 && p.P00020 && (c?.lamps.power??true),
          start: bus24 && p.P00021 && (c?.lamps.start??true),
          d: bus24 && p.P00022 && (c?.lamps.d??true),
          n: bus24 && p.P00023 && (c?.lamps.n??true),
          r: bus24 && p.P00024 && (c?.lamps.r??true),
          revLight: bus24 && p.P00024 && (c?.lamps.revLight??true), // C7 후진등 (R_OUT 연동 추정)
          brake: bus24 && p.P00026 && (c?.lamps.brake??true),
          lamp: bus24 && p.P00028 && (c?.lamps.lamp??true),
          horn: bus24 && p.P00027 && (c?.lamps.horn??true),    // 실물 미설치
          left:  c?.flipLamps ? lampRightBlink : lampLeftBlink,
          right: c?.flipLamps ? lampLeftBlink : lampRightBlink
        }
      };

      // 현재 활성화된 원본 특이점·주의 항목 산출
      const q = [];
      if (a2 && p.c1ChangedThisScan && (p.P00029 !== (p.P00007 || p.C0001) || p.P0002A !== (p.P00008 || p.C0001))) {
        q.push({
          id: 'c1ScanDelay',
          severity: 'info',
          title: '스캔 순서 확인: C0001 변경됨 (다음 스캔에 P00029·P0002A 반영)',
          detail: '원본 NewProgram에서 CTR C0001(Rung 12)이 P00029·P0002A 출력 렁(Rung 10·11)보다 뒤에 있어 1스캔 지연 후 출력이 갱신됩니다.'
        });
      }
      if (a2 && (a6Ch1 || a6Ch2)) {
        q.push({
          id: 'externalFlasher',
          severity: 'info',
          title: '외부 플래셔 점멸 동작 중 (PLC 내부 점멸 타이머 없음)',
          detail: 'PLC P00029/P0002A과 A6 R4T 코일은 상시 ON이며, 실제 점멸은 외부 A7 24 V 플래셔 L 단자가 생성합니다.'
        });
      }
      this.quirks = q;
      this._updateMotorStatusText();
    }
  }

  global.EV_META = {
    inputs: IO_INPUT_META,
    outputs: IO_OUTPUT_META,
    wiring: WIRING_TABLE,
    diffNotes: ORIGINAL_DIFF_NOTES
  };
  global.EVSimulatorEngine = EVSimulatorEngine;
})(typeof window !== 'undefined' ? window : globalThis);
