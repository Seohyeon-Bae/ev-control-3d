// UI language (English / 한국어). Defines window.EV_I18N only; English is the source text.
// Electrical symbols, units, gear letters, terminal IDs and PLC addresses stay as they are.
(function(){
'use strict';
const KEY='evLang';

// ---------- exact strings ----------
const KO={
 // header, common
 'EV Control Simulator':'EV Control Simulator','Terminals':'단자대','Catalog':'카탈로그','Fault inject':'고장 시험','Fault test':'고장 시험','Fault Test':'고장 시험',
 'Settings':'설정','Guide':'가이드','Reset':'초기화','Sound':'사운드','Muted':'음소거됨','Mute':'음소거','Unmute':'음소거 해제',
 'Done':'완료','Close':'닫기','Initializing…':'시뮬레이터 준비 중…',
 // toolbar and camera
 'View and parts':'화면·부품','Camera':'카메라','Parts':'부품','Display':'표시','Mouse':'마우스','Mouse controls':'마우스 조작',
 'Move parts':'부품 이동','Move':'부품 이동','Duct':'덕트','Duct closed':'덕트 닫힘','Duct open':'덕트 열림','Duct lid':'덕트 덮개',
 'Labels':'라벨','Labels ON':'라벨 ON','Labels OFF':'라벨 OFF','Fast':'성능','High':'고화질',
 'Graphics · High':'그래픽 · 고화질','Graphics · Fast':'그래픽 · 성능',
 'Graphics · High (HDR · AO · bloom) · click for Fast':'그래픽: 고화질 (HDR · AO · 빛 번짐) · 눌러서 성능 모드로 전환',
 'Graphics · Fast (lightweight) · click for High':'그래픽: 성능 모드 · 눌러서 고화질로 전환',
 'Pan':'화면 이동','Rotate':'시점 회전','Zoom':'확대·축소','Zoom in':'확대','Zoom out':'축소','Overview':'전체 보기','Views':'시점',
 'Left drag to pan':'좌클릭 드래그: 화면 이동','Left drag to rotate':'좌클릭 드래그: 시점 회전','Right or middle drag to rotate':'우클릭·휠 드래그: 시점 회전','Scroll to zoom':'마우스 휠: 확대·축소',
 'Drag mode: Pan · click for Rotate':'드래그: 화면 이동 · 누르면 시점 회전으로 전환','Drag mode: Rotate · click for Pan':'드래그: 시점 회전 · 누르면 화면 이동으로 전환',
 'Overview · double-click empty space':'전체 보기 (빈 곳 더블클릭)',
 'Board & Display':'패널 도구','Board and display':'패널 도구','Collapse options':'옵션 접기','Open controls':'조작반 열기',
 // views menu and viewport HUD
 'Camera views':'카메라 시점','Jump to view':'시점 바로가기','Swipe':'스와이프','VIEW':'시점','ZOOM':'배율','ANGLE':'각도','Custom':'직접 조정',
 'Active camera preset':'현재 시점','Orthographic viewport zoom':'화면 배율','Camera yaw / tilt angle':'카메라 방향 / 각도',
 'Viewport telemetry':'화면 정보',
 'Full panel & controls':'전체 패널 및 조작부','Panel A':'A패널','Panel B':'B패널',
 'Panel A · Control':'A패널 · 제어반','Panel B · Drive':'B패널 · 구동반',
 'Breaker, PLC, relays, TB1/2/8':'차단기 · PLC · 릴레이 · TB1/2/8','Fuse, SSR, contactor, TB3/4/7':'퓨즈 · SSR · MC 접촉기 · TB3/4/7',
 'Control Boxes':'조작함','Switches, selectors & lamps':'스위치 · 셀렉터 · 표시등','Boxes':'조작함',
 'Motor & Pedals':'모터 · 페달','BLDC motor, throttle, brake':'BLDC 모터 · 스로틀 · 브레이크',
 'Batteries & XT90':'배터리 · XT90','Battery packs & connectors':'배터리 팩 · XT90 커넥터','48 V packs & connectors':'배터리 팩 · XT90 커넥터','Battery':'배터리','Batteries':'배터리',
 'Fuse F1':'ANL 퓨즈','ANL holder & fuse':'ANL 퓨즈 홀더','ANL 50 A holder & link':'ANL 퓨즈 홀더','Inter-Panel Link':'패널 연결부 (TB12)','TB12 & harness bridge':'TB12 중계 단자대 · 패널 간 배선',
 'Link':'연결부','Bridge':'연결부','Controller & Plugs':'모터 컨트롤러','Motor controller & sockets':'모터 컨트롤러 · 커넥터','Controller':'컨트롤러',
 'Drive':'구동','Fuse':'퓨즈',
 // catalog chrome (technical drawings, refs and specs remain English)
 'Catalog overview':'개요','Hardware Catalog':'부품 · 회로도 카탈로그','48 V / 24 V · Arrangement, parts list, and schematics.':'48 V / 24 V 제어반 배치도 · 부품 48종 · 전기 회로도',
 'Sheets':'도면','Zoomable sheets':'확대 도면','Dual Bus':'2계통 전원','General Arrangement':'전체 배치도','Click a pin or row to inspect.':'번호 핀이나 목록을 누르면 부품 정보를 볼 수 있습니다.',
 'System overview':'시스템 개요','Search part, ref, or spec':'부품명, 기호, 사양으로 검색','All':'전체',
 'Power Circuits':'주전원 회로도','48 V supply and drive bus.':'48 V 주전원 및 모터 구동 회로','Control Circuits':'제어 회로도',
 '24 V PLC I/O, relays, and signals.':'24 V PLC 입출력 · 릴레이 · 신호 회로','PLC Program':'PLC 프로그램','I/O map, ladder logic, and IL.':'I/O 할당표 · 래더 로직 · IL 목록',
 'Reference':'기호','Installed Qty':'수량','Specification':'사양','Control':'제어','Traction':'구동','Controls & I/O':'조작·표시등','Terminals & HW':'단자·기구','Wires & Lugs':'전선·압착단자',
 'System is active. Writing will restart the PLC and clear Start and gear. Continue?':'시스템이 동작 중입니다. PLC에 쓰면 PLC가 재시작되며 START와 기어가 초기화됩니다. 계속할까요?',
 'Write cancelled.':'PLC 쓰기를 취소했습니다.',
 // top telemetry
 'Electrical telemetry':'전기 계측','48 V main power bus · click to locate':'48 V 주전원 · 누르면 위치로 이동',
 '24 V control bus · click to locate':'24 V 제어 전원 · 누르면 위치로 이동','48 V bus current · click to locate Fuse':'48 V 주전원 전류 · 누르면 퓨즈 위치로 이동','48 V bus current · click to locate Fuse F1':'48 V 주전원 전류 · 누르면 퓨즈 위치로 이동',
 'Total power consumption · click to locate Fuse':'총 소비 전력 · 누르면 퓨즈 위치로 이동','Total power consumption · click to locate Fuse F1':'총 소비 전력 · 누르면 퓨즈 위치로 이동','System status · click to inspect':'시스템 상태 · 누르면 상세 확인',
 'Active extra motor load · click to change in Settings':'모터 축 부하 장착됨 · 눌러서 설정 변경',
 'Battery short':'배터리 단락','Breaker tripped':'차단기 트립','Fuse blown':'퓨즈 용단','Circuit fault':'회로 이상',
 'No 48 V supply':'48 V 전원 없음','No 48 V':'48 V 없음','No 24 V bus':'24 V 전원 없음','No 24 V':'24 V 없음','Short circuit':'단락',
 'Open wire':'단선','Fuse is out':'퓨즈 미장착','Phase and Hall mismatch':'상선·홀 신호 불일치','Motor phases swapped':'모터 상 바뀜','Motor phase is open':'모터 결상',
 'Motor phases out of order':'모터 상순 오류','Short between motor phases':'모터 상간 단락','Miswired':'오배선',
 '48 V short':'48 V 단락','24 V short':'24 V 단락','Batteries in series':'배터리 직렬 오배선 (96 V)',
 'Pedal wires swapped':'페달 배선 바뀜','Hall wires out of order':'Hall 센서 상순 오류','Hall sensor has no power':'Hall 센서 무전원',
 'Hall sensor +5V and RTN reversed':'Hall 전원 역극성 (+5V↔RTN)',
 'Hall power and signal miswired':'Hall 전원·신호 오배선',
 'Hall sensor 5V and RTN miswired':'Hall 5V·RTN 오배선','Throttle signal stuck high, motor locked':'스로틀 신호 High 고정',
 'Drive relay wires swapped: BRK':'주행 릴레이 BRK 선 바뀜','Brake switch on N.C':'브레이크 N.C 오배선',
 'Brake switch bridged':'브레이크 단자 합선','Brake switch split':'브레이크 배선 분리',
 // control deck
 'Controls':'조작반','Hide Controls':'조작반 접기','Show Controls':'조작반 펼치기','Toggle Controls panel':'조작반 접기/펼치기',
 'Power':'전원','POWER':'POWER','Gear':'기어','Pedals':'페달','Indicators':'표시등','Breaker':'차단기','Breaker ON':'차단기 ON',
 'Breaker OFF':'차단기 OFF','Brake':'브레이크','Brake ON':'브레이크 ON','Throttle':'스로틀','Fine':'정밀','Headlight':'전조등','Headlights':'전조등','Lights':'전조등','Lamps':'등화','Turn':'방향지시등',
 'Off':'OFF','Hazard':'비상등','Rev':'후진등','D Drive':'D (주행)','N Neutral':'N (중립)','R Reverse':'R (후진)',
 'Neutral':'중립','Reverse':'후진','Contactor':'MC 접촉기','Motor ctrl':'컨트롤러','Motor':'모터','Start':'START','Flasher':'플래셔',
 'Drive D':'D (주행)','Neutral N':'N (중립)','Reverse R':'R (후진)','+24 V supply':'+24 V 전원','24 V GND':'24 V 접지','Input COM':'입력 COM',
 'Brake / headlights / reverse':'브레이크 · 전조등 · 후진등','Headlight switches':'전조등 스위치',
 'Throttle · drag down, release to return':'아래로 당겨 가속 · 놓으면 자동 복귀','Drag down · release to return':'아래로 당겨 가속 · 놓으면 복귀',
 'Fine Throttle · Resets on close':'정밀 스로틀 · 창을 닫으면 0%로 복귀','Fine Throttle · Holds on close':'정밀 스로틀 · 창을 닫아도 값 유지',
 'Throttle Fine Control':'정밀 스로틀','Throttle percent':'스로틀 (%)','Release':'0% 복귀','Target':'목표 회전수',
 'Stop':'정지','REV':'REV','FWD':'FWD','RUN':'RUN','STOP':'STOP',
 'THR':'THR','BRAKE':'BRAKE','CTRL':'CTRL',
 'HUD · tap to open':'RPM HUD · 탭해 펼치기','HUD · tap to fold':'RPM HUD · 탭해 접기',
 // key assignment
 'Keys':'단축키','Hold throttle':'스로틀 밟기','Throttle up':'스로틀 올리기','Throttle down':'스로틀 내리기','Zero throttle':'스로틀 0%',
 'Turn left':'좌측 방향지시등','Turn off':'방향지시등 끄기','Turn right':'우측 방향지시등','Press key…':'원하는 키를 눌러 주세요…','None':'없음','Hold Brake key':'브레이크 키 누르는 동안만 유지',
 'Reset defaults':'기본값 복원','Click an action, then press a key':'바꿀 항목을 누른 뒤 원하는 키를 입력해 주세요','clears':'지우기','cancels':'취소',
 // sidebar
 'Instrument panel':'계기판','Circuit':'회로 상태','Power distribution':'전원 계통','48 V Drive':'구동 계통','24 V Control':'제어 계통',
 'Hardware & protection':'보호 장치 · 배선','Activity log':'동작 기록','Breaker 63 A':'차단기 63 A','Fuse 50 A':'퓨즈 50 A','Wiring':'배선 상태',
 'INTACT':'정상','BLOWN':'용단','OUT':'미장착','CLOSED':'투입','OPEN':'개방','NORMAL':'정상','TRIP':'트립',
 'Inputs':'입력','Outputs':'출력','Relays':'릴레이',
 'Ready — turn Breaker ON':'대기 중 · 차단기를 올려 전원을 켜 주세요','Ready':'준비 완료',
 'System START':'시스템 START','System STOP':'시스템 STOP','Fuse removed':'퓨즈 분리됨','Fuse installed':'퓨즈 장착됨',
 'New 50 A fuse installed':'새 50 A 퓨즈 장착됨','Contactor closed':'MC 투입','Contactor open':'MC 개방',
 'Brake engaged':'브레이크 작동','Brake released':'브레이크 해제','Headlights ON':'전조등 ON','Headlights OFF':'전조등 OFF','Lights ON':'전조등 ON','Lights OFF':'전조등 OFF',
 'Hazard ON':'비상등 ON','Hazard OFF':'비상등 OFF','All terminals connected':'모든 단자 정상 체결됨',
 '48 V energized':'48 V 전원 투입',
 // PLC I/O names
 'Power lamp':'전원 램프','Power lamp ON':'전원 램프 ON','Power lamp OFF':'전원 램프 OFF','Start lamp · SSR':'START 램프 · SSR','D lamp · Drive relay FWD':'D 램프 · FWD 릴레이','N lamp':'N 램프',
 'R lamp · Reverse relay':'R 램프 · REV 릴레이','Contactor coil':'MC 코일','Brake lamp · Brake relay':'브레이크등 · 브레이크 릴레이',
 'Relay FWD':'FWD 릴레이','Relay REV':'REV 릴레이','Relay Brake':'브레이크 릴레이','Relay Spare':'예비 릴레이',
 'Relay Left':'좌측 릴레이','Relay Right':'우측 릴레이','Left':'좌','Right':'우',
 // close-up monitor
 'Close-up monitor':'확대창','Close-up target':'확대 대상','Choose close-up target':'확대 대상 선택','Standby':'대기 중','Auto':'자동',
 'Follow active':'동작 부품 자동 추적','Locate':'위치','Locate in 3D':'3D 위치 보기','Return to Auto':'자동 추적으로 복귀','Back to Auto':'자동으로 복귀',
 'Fold':'접기','Expand':'펼치기','Fold close-up':'확대창 접기','Expand close-up':'확대창 펼치기','Open close-up monitor':'확대창 열기',
 'Pin open':'펼친 상태 고정','Pin close-up':'확대창 고정',
 'Motor FWD':'모터 정회전 (FWD)','Motor REV':'모터 역회전 (REV)','Motor · Stopped':'모터 · 정지','Fuse · Intact':'퓨즈 · 정상','Fuse F1 · Intact':'퓨즈 · 정상',
 'Breaker trip':'차단기 트립','Pedals · Brake ON':'페달 · 브레이크 작동','Pedals · Idle':'페달 · 대기','Turn OFF':'방향지시등 꺼짐',
 'System':'시스템',
 // short mobile status
 'Press START':'START 누르기','Select D / R':'D/R 선택','Hold Brake · D/R':'브레이크+D/R','Driving':'주행 중','Release pedal':'스로틀 떼기',
 // settings and new controls
 'Settings reset to defaults':'모든 설정을 기본값으로 되돌렸습니다','Reset to Defaults':'모든 설정 초기화','Hold Fine Throttle':'정밀 스로틀 값 유지',
 'Key Bindings':'단축키 설정','Customize →':'변경 →','Customize keys →':'단축키 바꾸기 →','Customize Key Bindings →':'단축키 바꾸기 →',
 'Performance':'성능','Orbit':'시점 회전','Light':'라이트','Dark':'다크','Expanded':'크게','Compact':'간단히','Hidden':'숨김','Minimal':'최소','Instant':'즉시',
 // ui.js status line
 'Turn the breaker on, then press START':'차단기를 올린 뒤 START를 눌러 주세요','Power ON · Press START (Headlights ready)':'전원 켜짐 · START를 눌러 주세요 (전조등 사용 가능)','Power ON · Press START (Lights ready)':'전원 켜짐 · START를 눌러 주세요 (전조등 사용 가능)',
 'Power ON · Press START':'전원 켜짐 · START를 눌러 주세요','Release the brake to drive':'브레이크에서 발을 떼면 주행할 수 있습니다','Motor controller · OFF':'모터 컨트롤러 · 꺼짐',
 'Brake ON · select D / R':'브레이크 작동 중 · D 또는 R 기어 선택','select D / R':'D 또는 R 기어 선택','Release throttle to clear lockout':'안전 잠금 · 스로틀을 0%로 놓아야 해제됩니다',
 'Ready to drive · apply throttle':'주행 준비 완료 · 스로틀을 밟아 출발해 주세요','Ready · apply throttle':'준비 완료 · 스로틀을 밟아 출발해 주세요','apply throttle':'스로틀을 밟아 출발해 주세요',
 'Contactor coil · OPEN':'MC 코일 개방','Contactor · OPEN':'MC 개방 상태','Drive circuit · OPEN':'구동 회로 개방',
 'lift finger to release':'손을 떼면 해제','click Brake to release':'한 번 더 누르면 해제',
 // toasts: source sentences and their short forms
 'The contactor closes in D or R after START, once the brake is released.':'START 후 D·R 기어에서 브레이크를 떼면 MC(전자접촉기)가 투입됩니다',
 'Contactor closes in D / R after START (brake released)':'START 후 D/R에서 브레이크를 떼면 MC 투입',
 'The SSR turns on when you press START.':'START 버튼을 누르면 SSR이 동작합니다','SSR turns on after START':'START 후 SSR 동작',
 'Turn the breaker on first.':'먼저 차단기를 올려 주세요','Turn Breaker ON first':'먼저 차단기를 올려 주세요',
 // PLC ladder editor
 'PLC program editor':'PLC 프로그램 편집기','Ladder tools':'래더 도구','Undo':'실행 취소','Redo':'다시 실행',
 'Undo (Ctrl+Z)':'실행 취소 (Ctrl+Z)','Redo (Ctrl+Y)':'다시 실행 (Ctrl+Y)',
 'Restore':'원본 복원','Restore the original program':'원본 프로그램으로 복원','Write to PLC':'PLC에 쓰기','Write to the PLC (Ctrl+Enter)':'PLC에 쓰기 (Ctrl+Enter)',
 'Normally open contact':'a접점 (NO)','Normally closed contact':'b접점 (NC)','Rising edge contact':'상승 엣지 접점 (P)','Falling edge contact':'하강 엣지 접점 (N)',
 'Normally open contact in parallel':'병렬 a접점 (OR NO)','Normally closed contact in parallel':'병렬 b접점 (OR NC)',
 'Rising edge contact in parallel':'병렬 상승 엣지 (OR P)','Falling edge contact in parallel':'병렬 하강 엣지 (OR N)',
 'Rising':'상승','Falling':'하강','OR Rise':'OR 상승','OR Fall':'OR 하강','Coil':'코일','Set':'셋','Function':'함수','New rung':'렁 추가','Delete':'삭제',
 'Output coil':'출력 코일','Set coil':'셋 코일','Set coil: latches on':'셋 코일 (자기유지)','Reset coil':'리셋 코일','Timer or counter instruction':'타이머·카운터 명령',
 'New rung below the selected one':'선택한 렁 아래에 새 렁 추가','Delete the selection':'선택 항목 삭제',
 'Unsaved changes':'저장 안 된 변경','Default program':'기본 프로그램','Custom · Active':'사용자 프로그램 · 실행 중',
 'Nothing selected':'선택 없음','Contact':'접점','Output':'출력','New contact':'새 접점','New output':'새 출력',
 'Preset (s)':'설정값 (초)','Preset':'설정값','More':'더 보기','Cancel':'취소','Error':'오류','Warning':'경고','Danger':'위험','Note':'참고',
 'Before':'앞에 삽입','After':'뒤에 삽입','Parallel':'병렬 분기','Move up':'위로 이동','Move down':'아래로 이동','Comment':'주석',
 'Address':'주소','Insert left':'왼쪽 삽입','Insert right':'오른쪽 삽입','OR branch':'OR 분기','Remove':'삭제',
 'Started':'기동 상태','D selected':'D 선택됨','N selected':'N 선택됨','R selected':'R 선택됨','Start toggle':'START 토글','Hazard toggle':'비상등 토글',
 'Internal relays':'내부 릴레이','Timers':'타이머','Counters':'카운터','System flags':'시스템 플래그',
 'Function instruction':'함수 명령어','Select a signal from the list.':'목록에서 신호를 선택해 주세요.','Add a rung first.':'먼저 렁을 추가해 주세요.',
 'Restored unwritten draft.':'저장되지 않은 임시 편집본을 불러왔습니다.','Nothing to undo.':'실행 취소할 내역이 없습니다.','Nothing to redo.':'다시 실행할 내역이 없습니다.',
 'Rung added. Pick an output, then add contacts.':'렁을 추가했습니다. 출력을 고른 뒤 접점을 배치해 주세요.',
 'Select a contact first to add an OR branch.':'OR 분기를 추가하려면 먼저 접점을 선택해 주세요.',
 'Turn Breaker OFF first':'먼저 차단기를 내려 주세요','Turn the breaker off first':'먼저 차단기를 내려 주세요',
 'Press START first':'먼저 START를 눌러 주세요','The system is off. Press START first.':'시스템이 꺼져 있습니다. 먼저 START를 눌러 주세요',
 'Drag a part to move it off the panel.':'원하는 부품을 드래그해 위치를 옮겨 보세요',
 'Drag any part to move · Double-tap to reset':'부품을 드래그해 이동 · 두 번 탭하면 제자리로',
 'Drag any part to move · Double-click to reset':'부품을 드래그해 이동 · 더블클릭하면 제자리로',
 'You can operate the controls again.':'이제 다시 조작할 수 있습니다','Move parts off · Controls active':'부품 이동 종료 · 조작 가능',
 'Drag to turn the view.':'드래그해 시점을 돌려 보세요','Drag to slide the view.':'드래그해 화면을 옮겨 보세요',
 'Rotate mode · drag to rotate':'회전 모드 · 드래그해 시점 회전','Pan mode · drag to move':'이동 모드 · 드래그해 화면 이동',
 'The part is back in place.':'부품이 제자리로 돌아왔습니다','Part returned to home position':'부품 원위치 복귀',
 'The XT90 plug is disconnected.':'XT90 커넥터가 분리됐습니다','XT90 plug disconnected':'XT90 커넥터 분리',
 'Remove a cover and tap a terminal. Tap Pick × to finish.':'커버를 열고 단자를 탭해 주세요 · 선택 ×를 누르면 끝납니다',
 'Open a cover and tap a terminal · Pick × to exit':'커버를 열고 단자를 탭해 주세요 · 선택 ×로 종료',
 'Open a cover and select a terminal · Done × to exit':'커버를 열고 단자를 선택해 주세요 · 완료 ×로 종료',
 'Insert the fuse first.':'먼저 퓨즈를 끼워 주세요','Install 50 A fuse first':'먼저 50 A 퓨즈를 끼워 주세요',
 'This wire does not fit that terminal.':'이 단자에는 끼울 수 없는 전선입니다','Incompatible terminal type':'맞지 않는 단자 규격',
 'This wire can only move within its own terminal block.':'같은 단자대 안에서만 옮길 수 있습니다','Wire must stay on this block':'같은 단자대 안에서만 이동 가능',
 'This wire can only move within its own row.':'같은 줄 안에서만 옮길 수 있습니다','Wire must stay on the same row':'같은 줄 안에서만 이동 가능',
 'The cable is too short to reach that terminal.':'전선이 짧아 해당 단자까지 닿지 않습니다','Wire too short to reach':'전선 길이 부족',
 'The graphics are paused.':'3D 화면이 잠시 멈췄습니다','3D view paused — restoring…':'3D 화면 멈춤 — 복구 중…',
 'The graphics are back.':'3D 화면이 복구됐습니다','3D view restored':'3D 화면 복구됨',
 'Wait for the fuse to settle':'퓨즈 장착이 끝날 때까지 잠시 기다려 주세요','Remove the fuse cover first':'먼저 퓨즈 커버를 열어 주세요',
 'The wire is at full length.':'전선 최대 길이에 도달했습니다','The cable is taut.':'케이블 길이가 한계에 닿았습니다','There is no room there.':'그 자리에는 놓을 공간이 없습니다','Zoom in to pick a terminal.':'화면을 확대해 단자를 선택해 주세요','All wiring ducts opened.':'배선 덕트 덮개를 모두 열었습니다','Wire at max length':'전선 최대 길이에 도달했습니다','Cable is taut':'케이블 길이가 한계에 닿았습니다','No room there':'그 자리에는 놓을 공간이 없습니다','Zoom in to pick terminal':'화면을 확대해 단자를 선택해 주세요',
 'Drag to move':'드래그해 이동','Install fuse':'퓨즈 장착','Remove fuse':'퓨즈 분리','Replace fuse':'퓨즈 교체',
 'All wiring ducts opened':'배선 덕트 덮개를 모두 열었습니다','All covers opened':'투명 커버를 모두 열었습니다','All covers closed':'투명 커버를 모두 닫았습니다',
 'High graphics unavailable on this device':'현재 기기에서는 고화질 모드를 쓸 수 없습니다',
 // socket dock
 'Drag to terminal · click to connect':'단자로 드래그하거나 눌러서 체결','click a terminal':'연결할 단자를 선택해 주세요','Click to disconnect · drag to rewire':'누르면 분리 · 드래그하면 재배선',
 'Connect':'체결','Disconnect':'분리','List':'목록','Cover on':'커버 닫기','Close cover':'커버 닫기','Specs':'사양',
 'Reset wiring':'배선 복원','Reset part':'부품 원위치','Focus part':'부품 확대','Focus row':'단자 줄 확대','Refocus row':'단자 줄 다시 보기','Whole part':'부품 전체','Wiring view':'배선 보기','Open cover':'커버 열기',
 'Upper row':'위쪽 줄','Lower row':'아래쪽 줄','Left row':'왼쪽 줄','Right row':'오른쪽 줄',
 'held':'선택됨','click to connect':'눌러서 체결','move here':'여기로 옮기기','swap':'맞바꾸기','disconnected':'분리됨',
 'click to hold':'눌러서 잡기','click to disconnect':'눌러서 분리','Click to close':'눌러서 닫기','Click to open':'눌러서 열기',
 'Click side / drag':'좌우 클릭 / 드래그','Drag ↓/↑':'위아래 드래그','Hold':'누르고 있기',
 // devices, as named on hover and in the wiring bar
 'Motor controller':'모터 컨트롤러','DC/DC':'DC/DC 컨버터','Diode':'다이오드','Turn relay':'방향지시등 릴레이','Drive relay':'주행 릴레이','Accelerator':'가속 페달',
 'TB8 · DC Bus':'TB8 · 24 V 분배','TB12 · Link':'TB12 · 패널 연결','TB5 · Pedal':'TB5 · 페달','PLC IN':'PLC 입력','PLC OUT':'PLC 출력',
 'Start box':'START 조작함','Gear box':'기어 조작함','Switch box':'스위치 조작함','Status':'상태 표시함','Gear lamps':'기어 표시함','Lighting':'등화 표시함','Signals':'방향지시등 표시함',
 'Status box':'상태 표시함','Gear lamp box':'기어 표시함','Lighting box':'등화 표시함','Signal box':'방향지시등 표시함',
 'Hall plug':'Hall 커넥터','Drive plug':'구동 커넥터','Pedal plug':'페달 커넥터','Pedal & brake plug':'페달·브레이크 커넥터','Bullet connectors':'불릿 커넥터',
 // terminals, fault and flasher dialogs
 'Covers':'커버','Motor · Hall':'모터 · Hall','Restore wiring':'배선 복원','Select in 3D':'3D에서 선택','Open all':'모두 열기','Close all':'모두 닫기',
 'Battery & breaker':'배터리 · 차단기','DC power':'DC 전원','Drive panel':'구동반 (B)','Connectors':'커넥터',
 'Turn signals':'방향지시등','Limit switch':'리미트 스위치','Brake pedal':'브레이크 페달','TB5B · Brake':'TB5B · 브레이크','24 V PLC I/O, relays, and signals · Active Analog Brake: 3-pin TB5B (1:+5V · 2:BRK_AN → Controller Pin 2 · 3:RTN).':'24 V PLC 입출력 · 릴레이 · 신호 회로 · 아날로그 브레이크 사용 중: 3핀 TB5B (1:+5V · 2:BRK_AN → 컨트롤러 2번 핀 · 3:RTN).','Control boxes':'조작함 (스위치·표시등)',
 'COVERED':'커버 덮임','COVER':'커버','LOCKED':'잠김','OK':'정상','MOVED':'이동됨','SWAP':'맞바꿈','SWAPPED':'맞바꿈',
 'CONNECTED':'체결','MATED':'결합','LOOSE':'풀림','moved':'이동됨','open':'개방',
 'Click terminal to disconnect / reconnect':'단자를 누르면 분리 · 재체결','Locate in 3D to rewire':'3D 위치로 이동해 배선 변경',
 'Clear':'해제','Clear short':'단락 해제','Short · TB2':'TB2 단락','Short · Fuse load':'퓨즈 부하측 단락','Short · Battery':'배터리 단락',
 'Load':'부하','Fuse cover':'퓨즈 커버','Fuse cover OFF':'퓨즈 커버 열기','Replace Fuse':'퓨즈 교체','Replace Fuse · 50 A (Breaker OFF)':'50 A 퓨즈 교체 (차단기 OFF)',
 'Recover · Clear short → Breaker ON':'복구: 단락 해제 → 차단기 ON','Recover · Breaker ON':'복구: 차단기 ON',
 'Period':'점멸 주기','SHORT':'단락','No battery':'배터리 없음','24 V OFF':'24 V 꺼짐','Drive enabled':'주행 가능','fuse open':'퓨즈 개방',
 // alert tags (keep OPEN -> 개방 for Contactor/terminal chips; alert banner uses 'OPEN_TAG' -> '단선')
 'DANGER':'위험','WARNING':'경고','FUSE':'퓨즈','OPEN_TAG':'단선','MISWIRE':'오배선','FAULT':'고장','ARC':'아크','OV':'과전압',
 // alerts: raw sentences
  'A short circuit is set in Fault test':'고장 시험에서 단락이 설정돼 있습니다',
 'There is no 48 V because no battery is connected':'배터리가 연결되지 않아 48 V 주전원이 들어오지 않습니다','Plug in a battery':'배터리를 연결해 주세요',
 'There is no 24 V supply':'24 V 제어 전원이 들어오지 않습니다','Check the DC/DC wiring':'DC/DC 컨버터 배선을 확인해 주세요',
 'Clear the short':'단락을 해제해 주세요','Clear the short in Fault test':'고장 시험에서 단락을 해제해 주세요',
 'Unplug a battery, then correct the wiring':'즉시 배터리를 분리한 뒤 배선을 바로잡아 주세요',
 'The brake switch is wired to N.C (1–2), so the brake stays on until you press it':'브레이크 선이 N.C(1–2)에 물려 있어 밟지 않아도 브레이크가 걸립니다',
 'Move both wires to N.O (3–4)':'두 선을 N.O(3–4)로 옮겨 주세요',
 'Both brake wires are on the same screw, so the brake stays on and the motor will not drive':'브레이크 두 선이 한 나사에 물려 있어 브레이크가 풀리지 않고 모터가 돌지 않습니다',
 'Move one wire to 3–4':'한 선을 3–4로 옮겨 주세요',
 'The brake wires are on different contacts (1–2 and 3–4), so the brake never turns on':'브레이크 선이 1–2와 3–4에 나뉘어 있어 밟아도 브레이크가 걸리지 않습니다',
 'Put both wires on N.O (3–4)':'두 선을 모두 N.O(3–4)에 체결해 주세요',
 'The battery is reversed and there is no blocking diode, so the packs short into each other':'배터리가 거꾸로 연결됐는데 역전류 방지 다이오드가 없어 배터리끼리 단락됩니다',
 'The 48 V bus is reversed without a blocking diode, so the controller and DC/DC are powered backwards':'역전류 방지 다이오드 없이 48 V가 거꾸로 걸려 컨트롤러와 DC/DC 컨버터에 역전압이 들어갑니다',
 'The + and − wires of both batteries are reversed':'배터리 두 개의 +, − 선이 반대로 연결됐습니다',
 'Brake switch wired to N.C (1–2) — brake stays ON until pressed':'브레이크 N.C (1–2) 결선 — 평소에도 ON 유지',
 'Brake wires share one screw — brake stuck ON, drive blocked':'브레이크 두 선 합선 — 항상 ON 유지',
 'Brake wires split across 1–2 and 3–4 — brake stays OFF':'브레이크 선이 1–2·3–4로 갈라짐 — 동작 불가',
 'Pair both wires on N.O (3–4)':'두 선을 N.O (3–4)에 함께 체결해 주세요',
 'Batteries 1 and 2 are in series: 96 V on the 48 V supply':'배터리 1과 2가 직렬로 연결돼 48 V 계통에 96 V가 걸립니다',
 'Turn the breaker off and move the wire back':'차단기를 내린 뒤 전선을 원래 단자로 옮겨 주세요',
 'Move the wire back before you turn the breaker on':'차단기를 올리기 전에 먼저 전선을 원래 단자로 옮겨 주세요',
 'Hall +5V and RTN are reversed — 5V rail fault and sensor damage risk':'Hall +5V와 RTN이 반대로 연결되어 5V 전원 이상 및 센서 소손 위험이 있습니다',
 'Swap +5V and RTN back immediately':'+5V와 RTN 선을 원복하세요',
 'The Hall sensor 5V and RTN wires are on the wrong terminals':'Hall 센서의 5V와 RTN 선이 잘못된 단자에 연결됐습니다',
 'The throttle signal is stuck high, so the motor is locked':'스로틀 신호가 High에 고정돼 모터 구동이 차단되었습니다',
 'The pedal wires are swapped':'페달 배선이 서로 바뀌었습니다','The BRK wire on the drive relay is swapped with another wire':'주행 릴레이 BRK 선이 다른 선과 바뀌었습니다',
 'Two motor phases are shorted together':'모터 두 상이 단락됐습니다','One motor phase is disconnected':'모터 한 상이 단선됐습니다',
 'Phase and Hall mismatch — risk of overheating':'상선과 홀 신호가 어긋나 과열 위험이 있습니다',
 'Fix the wiring or match the Hall pair':'배선을 원복하거나 대응 홀 선을 함께 바꿔 주세요',
 'Start-up protection cut output. Release throttle to 0% and check wiring.':'기동 실패 보호로 출력을 차단했습니다. 스로틀을 0%로 내린 뒤 배선을 확인하세요.',
 'Start-up protection cut output':'기동 실패 보호로 출력을 차단했습니다',
 'Release throttle to 0% and check wiring':'스로틀을 0%로 내린 뒤 배선을 확인하세요',
 'Motor vibration · Wiring fault':'모터 진동 · 결선 불일치',
 'Start-up fault · Output cut':'기동 실패 · 출력 차단',
 'Two motor phases are swapped, so the motor will not turn':'모터 두 상이 바뀌어 모터가 돌지 않습니다','The motor phases are in the wrong order':'모터 상순이 잘못됐습니다',
 'The fuse is not installed':'퓨즈가 끼워져 있지 않습니다','Tighten that wire':'해당 전선을 다시 체결해 주세요','Tighten it again':'다시 체결해 주세요',
 'Tighten them again':'다시 체결해 주세요','Plug it back in':'커넥터를 다시 꽂아 주세요','Put the fuse back in':'퓨즈를 다시 끼워 주세요',
 'Swap them back':'두 선의 위치를 서로 바꿔 꽂아 주세요','Move the wire back':'전선을 원래 단자로 옮겨 주세요','Move them back':'전선들을 원래 단자로 옮겨 주세요',
 'Correct the wiring':'배선을 바로잡아 주세요','Correct the pedal wires':'페달 배선을 바로잡아 주세요','Reconnect it':'다시 체결해 주세요',
 'The terminal arced and the wire was thrown off':'단자에서 아크가 튀어 전선이 떨어졌습니다',
 'The terminal arced and the wire was thrown off.':'단자에서 아크가 튀어 전선이 떨어졌습니다',
 'Unplug a battery or choose another terminal':'즉시 배터리를 분리하거나 다른 단자를 선택해 주세요',
 'The 24 V supply was shorted':'24 V 제어 전원이 단락됐습니다','The 48 V supply was shorted':'48 V 주전원이 단락됐습니다',
 'Two motor phases were shorted':'모터 두 상이 단락됐습니다','The supply was connected in reverse':'전원이 거꾸로 연결됐습니다',
  'Press Reset to clear the fault':'초기화를 눌러 고장을 해제해 주세요',
 'All covers removed':'커버 전체 분리',
 'A short circuit is set':'단락이 설정돼 있습니다','Clear it before you turn the breaker on':'단락을 해제한 뒤 차단기를 올려 주세요',
 'The breaker cannot clear this short':'이 단락은 차단기로 끊을 수 없습니다',
 'Turn the breaker off and replace the fuse':'반드시 차단기를 내린 뒤 퓨즈를 교체해 주세요',
 'Reconnect the wire, then reset the breaker':'전선을 다시 체결하기 전에는 차단기를 올리지 마세요',
 'The + and − of Battery 1 were shorted together':'배터리 1의 +와 −가 단락됐습니다','The + and − of Battery 2 were shorted together':'배터리 2의 +와 −가 단락됐습니다',
 'Batteries 1 and 2 were shorted together':'배터리 1과 2가 서로 단락됐습니다'
};
// Cover state reads differently from a contact state.
const CONTEXT={
 cover:{OPEN:'열림',CLOSED:'닫힘'},
 tab:{Drive:'주행'},                 // mobile deck tab: gear, pedals and START
 plc:{OK:'확인',Reset:'리셋'},       // dialog button and coil type in the ladder editor
 pouch:{'Pull out':'꺼내기','Push in':'넣기','Roll':'굴리기','Open':'벌리기','Close':'오므리기','Lock':'잠그기','Unlock':'잠금 풀기','Unfold':'펼치기','Fold':'접기','Turn':'돌리기','Open tool roll':'파우치 열기','Hands-on view':'직접 만져보기'},
 // Parts catalog. References, specifications and drawing titles stay as printed on the sheets.
 catalog:{
  'Power distribution':'전원 분배','Control and protection':'제어 · 보호','Traction and feedback':'구동 · 센서','Operator controls and indicators':'조작 · 표시등',
  'Terminal blocks and hardware':'단자대 · 기구물','Wires, terminals and insulation':'전선 · 단자 · 절연재',
  'Control panel (A)':'제어반 (A)','Drive panel (B)':'구동반 (B)','F1 holder':'F1 홀더',
  'Battery pack':'배터리 팩','XT90 connector pair':'XT90 커넥터 (암수 한 쌍)','Blocking diode module':'역전류 방지 다이오드 모듈','Circuit breaker':'배선용 차단기',
  'Fixed terminal block':'고정식 단자대','Terminal jumper':'단자 점퍼선','DC-DC converter':'DC/DC 컨버터','PLC':'PLC','Relay terminal':'릴레이 단자대','Flasher relay':'플래셔 릴레이',
  'Solid-state relay':'SSR (무접점 릴레이)','Precharge resistor':'프리차지 저항','Contactor':'전자접촉기 (MC)','ANL fuse holder':'ANL 퓨즈 홀더','ANL fuse':'ANL 퓨즈',
  'Motor controller':'모터 컨트롤러','Harness clamp':'배선 고정 클램프','Brushless DC motor':'BLDC 모터','Motor phase cable':'모터 상선 케이블','Accelerator pedal':'가속 페달',
  'Brake limit switch':'브레이크 리미트 스위치','Two-station enclosure':'2구 조작함','Three-station enclosure':'3구 조작함','Pushbutton switch':'푸시버튼 스위치',
  'Blanking plug':'막음 마개','2-position selector':'2단 셀렉터 스위치','3-position selector':'3단 셀렉터 스위치','Pilot light':'표시등',
  'Modular terminal block 15 A':'조립식 단자대 15 A','Terminal separator':'단자대 격벽','Terminal cover':'단자대 커버','Marker strip':'단자 번호표','Shorting bar 12P 15 A':'쇼트바 12P 15 A',
  'Relay terminal jumper':'릴레이 단자대 점퍼','DIN rail':'DIN 레일','DIN rail stopper':'DIN 레일 스토퍼','Slotted wiring duct':'배선 덕트','Mounting board':'취부판',
  'Silicone power wire 10 AWG':'실리콘 전력선 10 AWG','Control power wire 16 AWG':'제어 전원선 16 AWG','Signal wire':'신호선','Fork terminal (bare)':'U형 압착단자 (나압착)',
  'Ring terminal (bare)':'링 압착단자 (나압착)','Quick-disconnect tab (bare)':'평형 접속단자 (비절연)','Bullet terminal pair':'불릿 단자 (암수 한 쌍)',
  'Insulating caps & heat-shrink':'절연 캡 · 수축 튜브','Ferrule terminal':'페룰 단자','Mounting screw (pan-head)':'고정 나사 (팬 머리)',
  'Previous part':'이전 부품','Next part':'다음 부품','Close preview':'부품 상세 닫기','Previous':'이전','Next':'다음','Close':'닫기',
  'Previous sheet':'이전 도면','Next sheet':'다음 도면','Reset zoom':'원래 크기','Close zoom':'확대 보기 닫기','Return to catalog':'카탈로그로 돌아가기','Dismiss':'닫기',
  'Scroll to zoom · drag to pan · double-click to toggle zoom':'휠로 확대·축소 · 드래그로 이동 · 더블클릭으로 확대 전환',
  'Inspect':'상세 보기','Clear search':'검색어 지우기','Categories':'부품 분류','Catalog sections':'카탈로그 목차','Download printable A3 PDF catalog':'인쇄용 A3 도면 PDF 다운로드',
  // personal tool roll: catalog card and its own dialog
  "Maker's Tool Roll":'제작자의 공구 롤','Waxed duck canvas · 6 pockets · 6 hand tools':'왁스 덕 캔버스 · 6포켓 · 수공구 6종',"The maker's favorite personal tool roll. Open to handle the tools in 3D.":'제작자가 아끼는 개인 공구 롤입니다. 3D 작업대나 아래 버튼에서 직접 펼쳐볼 수 있습니다.','Hands-on view':'직접 만져보기',
  'Personal tools':'개인 공구','Tool roll':'공구 롤','Open':'펼치기','Flap':'덮기','Roll':'말기','Unroll':'펼치기','Roll up':'말기','Put tools back':'모두 정리','Put all back':'모두 정리','Reset view':'전체 보기','Overview':'전체 보기','Flat':'펼치기','Folded':'덮기','Rolled':'말기','Loading…':'불러오는 중…','Pan':'화면 이동','Rotate':'시점 회전','Reset':'전체 보기','Zoom in':'확대','Zoom out':'축소',
  'Wire stripper':'와이어 스트리퍼','Side cutter':'니퍼','Long-nose pliers':'롱노즈 플라이어','Phillips driver PH1':'십자 드라이버 PH1','Slotted driver 0.4 × 2.5':'일자 드라이버 0.4 × 2.5','Folding ruler 30 cm':'접이식 자 30 cm','Drag a tool to take it out · Drag elsewhere to turn':'공구를 끌면 꺼내기 · 빈 곳을 끌면 회전',
  ea:'개',pair:'쌍',pc:'개',run:'줄',set:'세트',pole:'극'
 }
};

// ---------- names used inside sentences ----------
const NAMES={'48 v bus':'48 V 주전원',
 'fuse':'퓨즈','motor':'모터','controller':'컨트롤러','breaker':'차단기','contactor':'전자접촉기(MC)','diode':'다이오드','turn relay':'방향지시등 릴레이',
 'drive relay':'주행 릴레이','limit switch':'리미트 스위치','hall plug':'Hall 커넥터','xt90 plug':'XT90 커넥터','battery':'배터리',
 'brake':'브레이크','start':'START','pedal':'페달','throttle':'스로틀','accelerator':'가속 페달','flasher':'플래셔','turn':'방향지시등','headlights':'전조등','headlight':'전조등','lights':'전조등','hazard':'비상등',
 'drive':'주행','neutral':'중립','reverse':'후진','ssr input':'SSR 입력','dc/dc input':'DC/DC 입력','hall':'Hall','drive plug':'구동 커넥터','pedal plug':'페달 커넥터','pedal & brake plug':'페달·브레이크 커넥터'
};
function wireEndKo(s){
 s=String(s).trim();
 const tail=s.match(/^(.*?) \(([^()]+)\)$/);
 if(tail){
  const inner=tail[2].replace(/^Status lamps$/,'상태 표시등').replace(/^Gear lamps$/,'기어 표시등').replace(/^Turn lamps$/,'방향 표시등')
   .replace(/^Brake \/ headlights \/ reverse$/,'브레이크·전조등·후진등').replace(/^Gear switches$/,'기어 스위치')
   .replace(/^Headlight switches$/,'전조등 스위치').replace(/^Brake switch$/,'브레이크 스위치')
   .replace(/^Turn relay$/,'방향지시등 릴레이').replace(/^Drive panel TB12$/,'구동반 TB12').replace(/^Flasher /,'플래셔 ')
   .replace(/^START \/ DC input$/,'START·DC 입력').replace(/^Throttle$/,'스로틀').replace(/^Brake$/,'브레이크');
  return wireEndKo(tail[1])+' ('+inner+')';
 }
 s=s.replace(/\banode\b/,'애노드').replace(/\bcathode\b/,'캐소드').replace(/\bSignal\b/,'신호');
 return part(s);
}
function part(s){
 s=String(s).trim().replace(/^the /i,'');
 const k=s.toLowerCase();
 if(NAMES[k])return NAMES[k];
 let m;
 if(m=/^(.+) plug$/i.exec(s))return part(m[1])+' 커넥터';
 if(m=/^(.+) cover$/i.exec(s))return part(m[1])+' 커버';
 if(m=/^battery (\d)(.*)$/i.exec(s))return '배터리 '+m[1]+m[2];
 if(m=/^bat(\d)(.*)$/i.exec(s))return '배터리 '+m[1]+m[2];
 if(has(KO,s))return KO[s];
 // "Drive relay · 5 FWD": the device is named, the printed terminal mark stays
 if(m=/^([^·]+?) · (.+)$/.exec(s)){const d=part(m[1]);if(d!==m[1])return d+' · '+m[2]}
 return s;
}
// Text that follows "because" in trip and blown-fuse messages, as a Korean clause.
function cause(s){
 let m;
 if(s==='the load drew too much current')return '부하 전류가 너무 커서';
 if(m=/^the load drew (.+)$/.exec(s))return '부하 전류가 '+m[1]+'까지 올라';
 if(m=/^(.+?) is miswired to (.+)$/.exec(s))return part(m[1])+' 선이 '+part(m[2])+'에 잘못 연결돼';
 if(m=/^the (48 V|24 V) supply is shorted$/.exec(s))return m[1]+' 전원이 단락돼';
 if(m=/^(?:of )?a short at (.+)$/.exec(s))return part(m[1])+'에서 단락이 생겨';
 if(/^(?:(?:of )?a )?load short$/.test(s))return '부하가 단락돼';
 if(s==='two motor phases are shorted'||s==='motor phase short')return '모터 두 상이 단락돼';
 if(s==='the battery is reversed with no blocking diode')return '역전류 방지 다이오드 없이 배터리가 거꾸로 연결돼';
 if(s==='the 48 V bus is reversed with no blocking diode')return '역전류 방지 다이오드 없이 48 V가 거꾸로 걸려';
 if(s==='the PLC 24 V and GND wires are reversed')return 'PLC 24 V와 GND 선이 바뀌어';
 if(m=/^(?:the )?(.+) are reversed$/.exec(s))return part(m[1].replace(/ \+ and −(?: wires)?$/,''))+'의 +, − 선이 바뀌어';
 return t_(s)+' 때문에';
}

// ---------- dynamic templates (first match wins) ----------
const P=[
 [/^(.+?) ↔ (.+)$/,m=>wireEndKo(m[1])+' ↔ '+wireEndKo(m[2])],
 [/^(.+?) jumper$/,m=>wireEndKo(m[1])+' 점퍼'],
 [/^(.+?) wire$/,m=>wireEndKo(m[1])+' 배선'],
 [/^Battery (\d) lead$/,m=>'배터리 '+m[1]+' 리드'],
 [/^Motor 3-phase cable$/,()=>'모터 3상 케이블'],
 [/^Hall sensor cable$/,()=>'Hall 센서 케이블'],
 [/^Accelerator pedal cable$/,()=>'가속 페달 케이블'],
 [/^Multi-core cable$/,()=>'다심 케이블'],
 [/^Wire$/,()=>'배선'],
 [/^(A vertical|A top|A middle|B top|B vertical|B middle|B bottom|I\/O) · Slot (\d+) · (\d+) wires?$/,m=>({'A vertical':'A패널 세로','A top':'A패널 위','A middle':'A패널 가운데','B top':'B패널 위','B vertical':'B패널 세로','B middle':'B패널 가운데','B bottom':'B패널 아래','I/O':'I/O'})[m[1]]+' · '+m[2]+'번 슬롯 · 전선 '+m[3]+'가닥'],
 [/^Terminals · (\d+)$/,m=>'단자대 · '+m[1]],
 [/^Parts · (\d+)$/,m=>'부품 · '+m[1]],
 [/^Terminals · (IN|OUT)$/,m=>'단자대 · '+m[1]],
 [/^Open cover · (IN|OUT)$/,m=>'커버 열기 · '+m[1]],
 [/^Side (\d+)$/,m=>m[1]+'번 단자면'],
 [/^Battery (\d)$/,m=>'배터리 '+m[1]],
 [/^Duct · (\d+\/\d+)$/,m=>'덕트 · '+m[1]],
 [/^Duct (\d+\/\d+)$/,m=>'덕트 '+m[1]],
 [/^Fault test · (.+)$/,m=>'고장 시험 · '+t_(m[1])],
 [/^Drive · ([DNR](?:\/[DNR])?)$/,m=>'주행 · '+m[1]],
 [/^Neutral · N$/,()=>'중립 · N'],
 [/^Ready · ([DNR])$/,m=>'준비 · '+m[1]],
 [/^Driving · (\d+)\s?(%|rpm)$/,m=>'주행 중 · '+m[1]+(m[2]==='%'?'%':' rpm')],
 [/^Coasting · (.+ rpm)$/,m=>'관성 주행 · '+m[1]],
 [/^Wiring · (.+)$/,m=>'배선 · '+m[1].split(', ').map(t_).join(', ')],
 [/^(\d+) open$/,m=>'개방 '+m[1]],
 [/^(\d+) moved$/,m=>'이동 '+m[1]],
 [/^(\d+) covers? (?:open|off)$/,m=>'커버 열림 '+m[1]],
 [/^Gear → ([DNR])$/,m=>'기어 → '+m[1]],
 [/^(Breaker|Fuse|Cover)\s+(ON|OFF|OK|OPEN|CLOSED|TRIP)$/,m=>({Breaker:'차단기',Fuse:'퓨즈',Cover:'커버'})[m[1]]+' '+({ON:'ON',OFF:'OFF',OK:'OK',OPEN:m[1]==='Cover'?'열림':'개방',CLOSED:'닫힘',TRIP:'트립'})[m[2]]],
 [/^Breaker ON · ([\d.]+) V live$/,m=>'차단기 ON · '+m[1]+' V 인가'],
 [/^New (\d+) A fuse installed\.?$/,m=>'새 '+m[1]+' A 퓨즈 장착됨'],
 [/^Install (\d+) A fuse first$/,m=>'먼저 '+m[1]+' A 퓨즈를 장착해 주세요'],
 [/^Install (\d+) A fuse link$/,m=>m[1]+' A 퓨즈 장착'],
 [/^Replace Fuse · (\d+) A \(Breaker OFF\)$/,m=>m[1]+' A 퓨즈 교체 (차단기 OFF)'],
 [/^Fuse(?: F1)? · (\d+(?:\.\d+)? A)$/,m=>'퓨즈 · '+m[1]],
 [/^Breaker trip · (\d+(?:\.\d+)? A)$/,m=>'차단기 트립 · '+m[1]],
 [/^Fuse blown · (\d+(?:\.\d+)? A)$/,m=>'퓨즈 용단 · '+m[1]],
 [/^Throttle · (\d+) ?%$/,m=>'스로틀 · '+m[1]+'%'],
 [/^Throttle (\d+(?:\.\d+)? V)$/,m=>'스로틀 '+m[1]],
 [/^Terminal disconnected \((\d+) open\)$/,m=>'단자 분리됨 (개방 '+m[1]+'개)'],
 [/^(\d+) terminals? open$/,m=>'개방 단자 '+m[1]+'개'],
 [/^Peak (.+ A)$/,m=>'최대 '+m[1]],
 [/^Load (\+\d+ A)$/,m=>'부하 '+m[1]],
 [/^Hall ([ABC?\-–]{3})(?=\s|$)([^·\n]*)$/,m=>'Hall '+m[1]+m[2]],
 [/^Power lamp (ON|OFF)$/,m=>'전원 램프 '+m[1]],
 [/^Power (ON|OFF)$/,m=>'전원 '+m[1]],
 [/^System (START|STOP)$/,m=>'시스템 '+m[1]],
 [/^(?:Headlights|Lights) (ON|OFF)$/,m=>'전조등 '+m[1]],
 [/^Brake lamp (ON|OFF)$/,m=>'브레이크등 '+m[1]],
 [/^Brake (ON|OFF)$/,m=>'브레이크 '+m[1]],
 [/^Turn (left|right)$/,m=>m[1]==='left'?'좌측 방향지시등':'우측 방향지시등'],
 [/^Hazard (ON|OFF)$/,m=>'비상등 '+m[1]],
 [/^([^·]+) OFF$/,m=>NAMES[m[1].toLowerCase()]||KO[m[1]]?t_(m[1])+' OFF':null],
 [/^([^·]+) ON$/,m=>NAMES[m[1].toLowerCase()]||KO[m[1]]?t_(m[1])+' ON':null],
 [/^(.+) · Locate in 3D$/,m=>t_(m[1])+' · 3D 위치'],
 [/^(.+) · Expand close-up$/,m=>t_(m[1])+' · 확대창 펼치기'],
 [/^Breaker (\d+) A$/,m=>'차단기 '+m[1]+' A'],
 [/^Fuse (\d+) A$/,m=>'퓨즈 '+m[1]+' A'],
 [/^(\d+(?:\.\d+)?) V bus (.+ A) · (.+ W) \(24 V ctrl (.+ W) \+ [\d.]+ V drive (.+ W)\) · click to locate Fuse(?: F1)?$/,m=>m[1]+' V '+m[2]+' · '+m[3]+' (24 V 제어 '+m[4]+' + '+m[1]+' V 구동 '+m[5]+') · 누르면 퓨즈 위치로 이동'],
 [/^(P[0-9A-F]{4,5}) (.+)$/,m=>m[1]+' '+t_(m[2])],
 [/^Row (\d+)\/(\d+)$/,m=>m[1]+'/'+m[2]+'번째 줄'],
 // brake wording
 [/^Hold the brake and tap (.+?)\.?$/,m=>'브레이크를 누른 채 '+m[1].replace(' / ',' 또는 ')+' 버튼을 탭해 주세요'],
 [/^Click the brake, then (.+?)\.?$/,m=>'브레이크를 누른 뒤 '+m[1].replace(' / ',' 또는 ')+' 버튼을 눌러 주세요'],
 [/^Hold (.+) and press (.+?)\.?$/,m=>m[1]+' 키를 누른 채 '+m[2].replace(' / ',' 또는 ')+' 키를 눌러 주세요'],
 [/^release (.+)$/,m=>m[1]+' 놓으면 해제'],
 [/^press (.+)$/,m=>m[1]+' 누르면 해제'],
 // toasts
 [/^The (.+) wire is (loose|tight|connected)\.?$/,m=>part(m[1])+' 선'+({loose:'이 풀렸습니다',tight:'을 체결했습니다',connected:'을 연결했습니다'})[m[2]]],
 [/^The (.+) wire is now on (.+?)(?:, and the two wires are swapped|, and the (.+) wire is disconnected)?\.?$/,m=>{const w=part(m[1]),dst=m[2],tail=/two wires are swapped/.test(m[0])?'. 두 선의 자리가 서로 바뀌었습니다':m[3]?'. '+part(m[3])+' 선은 빠졌습니다':'';return (w===dst||w.endsWith(' '+dst))&&!tail?w+' 선을 정상 단자('+dst+')로 되돌렸습니다':w+' 선을 '+dst+'에 옮겨 꽂았습니다'+tail}],
 [/^The (.+) cover is (off|back on|on|open|opened|closed)\.?$/i,m=>part(m[1])+' 커버 '+(/^(off|open|opened)$/i.test(m[2])?'열림':'닫힘')],
 [/^Remove the (.+) cover first\.?$/,m=>'먼저 '+part(m[1])+' 커버를 열어 주세요'],
 [/^Open (.+) cover first$/,m=>'먼저 '+part(m[1])+' 커버를 열어 주세요'],
 [/^Remove (.+) cover first$/,m=>'먼저 '+part(m[1])+' 커버를 열어 주세요'],
 [/^(.+) wiring restored\.?$/,m=>part(m[1])+' 배선 복원됨'],
 [/^(.+) cover opened\.?$/,m=>part(m[1])+' 커버 열림'],
 [/^(.+) cover closed\.?$/,m=>part(m[1])+' 커버 닫힘'],
 [/^(.+) cover · click to (reinstall|remove)$/,m=>part(m[1])+' 커버 · 눌러서 '+(m[2]==='remove'?'열기':'닫기')],
 [/^([^·]+) - Cover$/,m=>part(m[1])+' 커버'],
 [/^([^·]+) disconnects$/,m=>part(m[1])+' 분리됨'],
 [/^([^·]+) opened$/,m=>part(m[1])+' 열림'],
 // alert sentences from ui.js
 [/^The (\d+) A breaker tripped because (.+?)\.?$/,m=>cause(m[2])+' '+m[1]+' A 차단기가 트립됐습니다'],
 [/^The (\d+) A fuse blew because (.+?)\.?$/,m=>cause(m[2])+' '+m[1]+' A 퓨즈가 끊어졌습니다'],
 [/^The (\d+) A breaker tripped\.?$/,m=>m[1]+' A 차단기가 트립됐습니다'],
 [/^The (\d+) A fuse blew\.?$/,m=>m[1]+' A 퓨즈가 끊어졌습니다'],
 [/^Brake · BRK_SW( Regen)?$/,m=>m[1]?'브레이크 · BRK_SW 회생 제동':'브레이크 · BRK_SW'],
 [/^Brake · BRK_AN( Regen)? \((\d+)%\)$/,m=>m[1]?'브레이크 · BRK_AN 비례 회생 ('+m[2]+'%)':'브레이크 · BRK_AN ('+m[2]+'%)'],
 [/^Stop: Brake ON · BRK_SW$/,()=>'정지: 브레이크 ON · BRK_SW'],
 [/^Stop: Brake ON · BRK_AN$/,()=>'정지: 브레이크 ON · BRK_AN'],
 [/^Power OFF$/,()=>'전원 차단'],
 [/^Contactor ON · Throttle 0% · Coasting \((D|R)\)$/,m=>'MC 투입 · 스로틀 0% · 관성 감속 ('+m[1]+')'],
 [/^Ready: Throttle 0% \(SSR·MC ON · (D|R)\)$/,m=>'대기: 스로틀 0% (SSR·MC 투입 · '+m[1]+')'],
 [/^Driving: (D|R) · SSR·MC ON · Throttle (\d+)%$/,m=>'주행 중: '+m[1]+' · SSR·MC 투입 · 스로틀 '+m[2]+'%'],
 [/^Drive disabled · Coasting$/,()=>'구동 해제 · 관성 감속 중'],
 [/^Do not reset the breaker until (you clear the short|you reduce the load|you fix the wiring|the loose wire is back on its terminal)\.?$/,m=>({'you clear the short':'단락을 해제하기','you reduce the load':'부하를 줄이기','you fix the wiring':'배선을 바로잡기','the loose wire is back on its terminal':'풀린 선을 제자리에 체결하기'})[m[1]]+' 전에는 차단기를 올리지 마세요'],
 [/^((?:Turn the breaker off|Clear the short|Fix the wiring|Open the fuse cover|Replace the fuse|Install a new fuse)(?:(?:, and |, | and )(?:turn the breaker off|clear the short|fix the wiring|open the fuse cover|replace the fuse|install a new fuse))*)\.?$/,m=>{
  const step={'turn the breaker off':['반드시 차단기를 내리고'],'clear the short':['단락을 해제한 뒤'],'fix the wiring':['배선을 바로잡고'],'open the fuse cover':['퓨즈 커버를 열어'],'replace the fuse':['퓨즈를 교체해 주세요'],'install a new fuse':['새 퓨즈를 장착해 주세요']};
  return m[1].split(/, and |, | and /).map(x=>step[x.toLowerCase()][0]).join(' ')}],
 [/^Turn the breaker off and (.+?)\.?$/,m=>'즉시 차단기를 내린 뒤 '+t_(m[1][0].toUpperCase()+m[1].slice(1))],
 [/^The \+ and − of Battery (\d+) are shorted together, and the breaker cannot clear it\.?$/,m=>'배터리 '+m[1]+'의 +와 −가 단락됐습니다. 이 단락은 차단기로 끊을 수 없습니다'],
 [/^Batteries 1 and 2 are shorted together at TB1, and the breaker cannot clear it\.?$/,()=>'배터리 1과 2가 TB1에서 서로 단락됐습니다. 이 단락은 차단기로 끊을 수 없습니다'],
 [/^(.+?) is miswired to (.+), which shorts the (48 V|24 V) supply\.?$/,m=>part(m[1])+' 선이 '+part(m[2])+'에 잘못 연결돼 '+m[3]+' 전원이 단락됐습니다'],
 [/^The (48 V|24 V) supply (?:is|was) shorted\.?$/,m=>m[1]+' 전원이 단락됐습니다'],
 [/^(.+?) is miswired to ([^—]+?)\.?$/,m=>part(m[1])+' 선이 '+part(m[2])+'에 잘못 연결됐습니다'],
 [/^The PLC 24 V and GND wires are reversed\.?$/,()=>'PLC의 24 V와 GND 선이 서로 바뀌었습니다'],
 [/^([^·]+?) \+ and − wires are reversed\.?$/,m=>part(m[1])+'의 +, − 선이 서로 바뀌었습니다'],
 [/^The Hall sensor has no power because the wire at (.+) is loose\.?$/,m=>part(m[1])+' 선이 풀려 Hall 센서에 전원이 들어오지 않습니다'],
 [/^The wire at (.+) and (\d+) more wires? are loose\.?$/,m=>part(m[1])+' 선 외에 '+m[2]+'개가 더 풀려 있습니다'],
 [/^The wire at (.+) is loose\.?$/,m=>part(m[1])+' 선이 풀려 있습니다'],
 [/^The (.+?) is disconnected\.?$/,m=>{const n=part(m[1]),ch=n[n.length-1],c=n.charCodeAt(n.length-1);const batchim=(c>=0xAC00&&c<=0xD7A3)?((c-0xAC00)%28!==0):/[013678LMNRlmnr]/.test(ch);return n+(batchim?'이':'가')+' 분리돼 있습니다'}],
 [/^The Hall wires are in the order (.+) instead of ABC\.?$/,m=>'Hall 선 순서가 '+m[1]+'입니다. ABC 순서여야 합니다'],
 // dynamic ratings, regen telemetry, and analog brake tooltips
 [/^ANL (\d+) A holder & link$/,m=>'ANL '+m[1]+' A 홀더·링크'],
 [/^([\d.]+) V Drive$/,()=>'구동 계통'],
 [/^Regen · (D|R)$/,m=>'회생 제동 · '+m[1]],
 [/^Dyn Brake · (D|R)$/,m=>'발전 제동 · '+m[1]],
 [/^Brake · drag down, release to return$/,()=>'브레이크 · 아래로 드래그해 감속 (놓으면 복귀)'],
 [/^(.+?) · Drag ↓\/↑$/,m=>part(m[1])+' · 드래그 ↓/↑'],
 // generic toast forms, kept last
 [/^(Panel [AB]|Operator)(?: (top|mid|bottom|vertical))?(?: (\d+))? duct lid (opened|closed)$/,m=>{
  const p=m[1]==='Operator'?'조작부':(m[1]==='Panel A'?'A패널':'B패널');
  const loc=m[2]?({top:' 상단',mid:' 중앙',bottom:' 하단',vertical:' 세로'})[m[2]]:'';
  const num=m[3]?' '+m[3]:'';
  return p+loc+num+' 덕트 덮개 '+(m[4]==='opened'?'열림':'닫힘');
 }],
 [/^(Panel [AB]|Operator)(?: (top|mid|bottom|vertical))?(?: (\d+))? duct lid · Click to (open|close)$/,m=>{
  const p=m[1]==='Operator'?'조작부':(m[1]==='Panel A'?'A패널':'B패널');
  const loc=m[2]?({top:' 상단',mid:' 중앙',bottom:' 하단',vertical:' 세로'})[m[2]]:'';
  const num=m[3]?' '+m[3]:'';
  return p+loc+num+' 덕트 덮개 · 눌러서 '+(m[4]==='open'?'열기':'닫기');
 }],
 [/^(\d+) parts$/,m=>'부품 '+m[1]+'종'],
 [/^No matching components for “(.+)”\.$/,m=>'“'+m[1]+'”에 해당하는 부품이 없습니다.'],
 [/^([^·]+) disconnected$/,m=>part(m[1])+' 분리'],
 [/^([^·]+) connected$/,m=>part(m[1])+' 연결'],
 [/^(.+) cover$/,m=>m[1].split(/\s*·\s*/).map(x=>part(x)).join(' · ')+' 커버']
];

// ---------- translation ----------
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function direct(s){
 if(has(KO,s))return KO[s];
 const bare=s.replace(/\.$/,'');
 if(bare!==s&&has(KO,bare))return KO[bare];
 // templates describe one sentence; longer messages are split and translated piece by piece
 if(/\.\s+(?=[A-Z])/.test(s))return null;
 for(const [re,fn] of P){const m=re.exec(s);if(m){const r=fn(m);if(r!=null)return r}}
 return null;
}
// Returns the input itself when nothing is known about it.
function t_(s){
 let r=direct(s);
 if(r!=null)return r;
 if(s.indexOf('\n')>=0)return s.split('\n').map(t_).join('\n');
 // several sentences: only translate when every one of them is known
 const sent=s.split(/(?<=\.)\s+/);
 if(sent.length>1){
  const out=sent.map(x=>{const y=t_(x);return y===x?null:y.replace(/\.$/,'')});
  if(out.every(x=>x!==null))return out.join('. ')+(/\.$/.test(s)?'.':'');
 }
 // joined fragments: "A · B", "A — B", "A / B"
 for(const sep of [/(\s+—\s+)/,/(\s*·\s*)/,/(\s+\/\s+)/]){
  const bits=s.split(sep);
  if(bits.length>1){
   const out=bits.map((x,i)=>i%2?x:t_(x)).join('');
   if(out!==s)return out;
  }
 }
 return s;
}
const UNIT=/(\d(?:\.\d+)?) (V(?![A-Za-z])|A(?![A-Za-z])|rpm|ms|Hz|%)/g;
function translate(str,context){
 const raw=String(str);
 const lead=/^\s*/.exec(raw)[0],tail=raw.length>lead.length?/\s*$/.exec(raw)[0]:'';
 const core=raw.slice(lead.length,raw.length-tail.length);
 if(!core)return raw;
 const norm=core.replace(/\u00a0/g,' ');
 const ctx=context&&CONTEXT[context];
 let out=ctx&&has(ctx,norm)?ctx[norm]:t_(norm);
 if(out===norm)return raw;
 if(core!==norm)out=out.replace(UNIT,'$1\u00a0$2');
 return lead+out+tail;
}

// ---------- state ----------
function read(){try{return localStorage.getItem(KEY)==='ko'?'ko':'en'}catch(e){return 'en'}}
let lang=read();
const listeners=new Set();
function getLang(){return lang}
function t(str,context){return lang==='ko'&&str!=null?translate(str,context):str}
// The Korean wording whatever language is showing; the catalog search uses it.
function koOf(str,context){return translate(str,context)}
function onChange(fn){listeners.add(fn);return ()=>{listeners.delete(fn)}}
function mark(){
 if(typeof document==='undefined'||!document.documentElement)return;
 const d=document.documentElement;
 if(d.dataset)d.dataset.lang=lang;
 d.lang=lang;
}
function setLang(next){
 if(next!=='en'&&next!=='ko')return lang;
 lang=next;
 try{localStorage.setItem(KEY,lang)}catch(e){}
 mark();applyDom();
 for(const fn of [...listeners]){try{fn(lang)}catch(e){if(typeof console!=='undefined')console.error(e)}}
 return lang;
}

// ---------- static DOM ----------
const ROOTS=['header','#stage .tools','#viewMenu','#vpHud','#hud','#alerts','#panel','aside','#pip','#mPip','#mTabs','#mTool','#mViewPop',
 '#mOptBtn','#socketDock','#load','#modal','#plcEditor'];
const ATTRS=['title','aria-label','placeholder'];
const SKIP='script,style,canvas,textarea,[data-i18n-skip]';
// What was last written on a node, so that English comes back exactly and newer app text is never overwritten.
const texts=new WeakMap(),attrs=new WeakMap();
function swap(current,rec,context){
 const source=rec&&current===rec.ko?rec.en:current;
 const shown=lang==='ko'?translate(source,context):source;
 return {shown,rec:shown===source?null:{en:source,ko:shown}};
}
function context(el){
 if(!el||!el.closest)return;
 return el.closest('[data-i18n-ctx="pouch"]')?'pouch':el.closest('#coverBar,.coverBtn,#termgrid .striprow,.coverChip')?'cover':el.closest('#mTabs')?'tab':el.closest('#plcEditor')?'plc':undefined
}
function doText(node){
 const el=node.parentNode;
 if(!el||(el.closest&&el.closest(SKIP)))return;
 const before=node.nodeValue;
 if(!before||!before.trim())return;
 const {shown,rec}=swap(before,texts.get(node),context(el));
 if(shown!==before)node.nodeValue=shown;
 if(rec){texts.set(node,rec);if(el.dataset)el.dataset.i18nEn=rec.en}
 else{texts.delete(node);if(el.dataset)delete el.dataset.i18nEn}
}
function doAttrs(el){
 if(!el.getAttribute||(el.closest&&el.closest('[data-i18n-skip]')))return;
 let store=attrs.get(el);
 for(const a of ATTRS){
  const before=el.getAttribute(a);
  if(!before)continue;
  const {shown,rec}=swap(before,store&&store[a],context(el));
  if(shown!==before)el.setAttribute(a,shown);
  if(rec){if(!store)attrs.set(el,store={});store[a]=rec}
  else if(store)delete store[a];
 }
}
function walk(node){
 if(node.nodeType===3){doText(node);return}
 if(node.nodeType!==1)return;
 doAttrs(node);
 for(const child of [...node.childNodes])walk(child);
}
// Pass an element to translate only freshly built content; with no argument the whole static UI is done.
function applyDom(root){
 if(typeof document==='undefined')return;
 if(root&&root.nodeType){walk(root);return}
 const seen=new Set();
 for(const sel of ROOTS)for(const el of document.querySelectorAll(sel))if(!seen.has(el)){seen.add(el);walk(el)}
}

// ---------- copy for the Guide and Settings modals (keys follow guide_settings.js) ----------
// Body strings carry inline <b>/<em>/<br> markup; titles are plain text.
const GUIDE={
 en:{
  title: 'Guide',
  tabs: { drive: 'Driving', wire: 'Wiring', mon: 'Monitor', ctrl: 'Controls', prin: 'Principles' },
  steps: [
   ['1', 'Breaker ON', 'Powers 48 V & 24 V'],
   ['2', 'START', 'Shifts to Neutral (N)'],
   ['3', 'Brake + D / R', 'Hold Brake, tap D or R'],
   ['4', 'Throttle', 'Release Brake and drive']
  ],
  driveClipTitle: 'Driving & Motor Response',
  driveClipSub: 'The contactor pulls in, the motor shaft spins, and the RPM HUD tracks speed and throttle.',
  fineTitle: 'Fine Throttle & Lockout',
  fineMeta: '0.80–4.20 V',
  fineBody: 'Use <b>Fine</b> to set an exact throttle %. Shifting while the throttle is pressed triggers a lockout — return to 0% to clear it.',
  lightsTitle: 'Headlights, Turn Signals & Hazard',
  lightsMeta: '24 V Bus',
  lightsBody: '<b>Headlights</b>, <b>Turn</b> (L/Off/R) and <b>Hazard</b> run on 24 V once the Breaker is ON. Click or drag the 3D flasher dial to set the blink rate.',
  specsCardTitle: 'Try Different Parts',
  specsCardBody: '<b>Settings → Specs</b> swaps the shaft load, brake hardware, battery voltage, breaker and fuse ratings. Pair Dyno +45 A with a 30 A fuse to see it blow.',
  foot: 'Neutral (N) is available any time after START · With Analog Pedal, pressing further brakes harder · Curves are simplified for learning.',
  wireClipTitle: 'Covers & Drag-to-Rewire',
  wireClipSub: 'Open a cover, tap a screw to disconnect, then drag the wire to another slot or swap two wires.',
  fuseClipTitle: 'ANL Fuse: Blow & Replace',
  fuseClipSub: 'Load and phase shorts blow the fuse. To replace it: <em>Breaker OFF → open the fuse cover → click the cartridge</em>.',
  protTitle: 'Breaker & Battery Faults',
  protBody: 'Upstream shorts trip the <b>Breaker</b>. For battery shorts, unplug the <b>XT90</b> or move the lead. Reversed batteries and 96 V series wiring are diagnosed separately.',
  toolsTitle: 'Move Parts, Ducts & 3D Selection',
  toolsBody: 'Use <b>Move parts</b> to rearrange components (double-click or double-tap to reset). Use <b>Terminals → Select in 3D</b> to pick terminals directly.',
  hallTitle: 'Motor Phases (U·V·W) & Hall Pairing',
  hallBody: 'Swapping two motor phases (e.g. <b>U ↔ V</b>) without matching the Hall wires breaks commutation, causing rapid vibration and overheating risk. Swap the matching Hall pair (e.g. <b>HA ↔ HB</b>) to reverse rotation cleanly.',
  closeupTitle: 'Auto Close-Up View (4 Priority Levels)',
  closeupSub: 'Higher-priority events are never interrupted, and the window folds away when idle. Click the preview to Locate, or pin any of 6 components.',
  prio: ['4 Fault', '3 Motor', '2 Contactor', '1 Lamps'],
  plcTitle: 'PLC Ladder Editor',
  plcSub: 'Watch live power flow, edit rungs, contacts and coils, and write changes to the PLC. Restore brings back the default program.',
  catTitle: 'Parts Catalog',
  catSub: '48 parts, interactive panel maps, and 13 zoomable schematics with Locate in 3D.',
  locTitle: 'Click to Locate',
  locBody: 'Click an <b>alert banner</b>, a <b>Circuit</b> hardware chip or a <b>PLC I/O</b> row to fly to that part in 3D.',
  mouseTitle: 'Mouse Camera',
  mouseBody: '<b>Left-drag</b> Pan / Orbit · <b>Right / Middle drag</b> Orbit<br><b>Scroll</b> Zoom · <b>Double-click</b> empty space for Overview',
  keysTitle: 'Keyboard Shortcuts',
  keysCustom: 'Customize Key Bindings →',
  touchTitle: 'Touch Camera',
  touchBody: '<b>1 finger</b> Pan (or Orbit) · <b>2 fingers</b> Orbit & Pinch to Zoom<br><b>Double-tap</b> empty space for Overview',
  mobLandTitle: 'Portrait & Landscape',
  mobLandSub: 'Portrait groups controls into 4 tabs. Rotate your phone for two-thumb controls and a full 3D view.',
  mobPillsTitle: 'On-Screen Buttons',
  mobPillsBody: 'Top left opens <b>Close-up</b> · Tap the <b>HUD</b> at top right to expand · <b>⚙</b> at bottom right toggles Move, Duct and Labels · <b>Settings</b> at the top sets specs, sound, graphics and language.',
 },
 ko:{
  title:'가이드',
  tabs:{drive:'주행',wire:'배선',mon:'모니터',ctrl:'조작',prin:'원리'},
  steps:[
   ['1','차단기 올리기','48 V 주전원과 24 V 제어 전원이 켜집니다'],
   ['2','START 누르기','시스템이 켜지며 기어가 N(중립)으로 바뀝니다'],
   ['3','브레이크 + D / R','브레이크를 누른 채 D(주행)나 R(후진)을 고릅니다'],
   ['4','스로틀 밟기','브레이크에서 발을 떼고 스로틀을 올려 출발합니다']
  ],
  driveClipTitle:'주행과 모터 반응',
  driveClipSub:'MC(전자접촉기)가 투입된 뒤 스로틀을 올리면 모터 축이 돌고, RPM HUD에 회전수와 스로틀이 표시됩니다.',
  fineTitle:'정밀 스로틀과 안전 잠금',
  fineMeta:'0.80–4.20 V',
  fineBody:'<b>정밀</b> 버튼을 누르면 스로틀을 원하는 % 값에 정확히 맞출 수 있습니다. 스로틀을 밟은 채 기어를 바꾸면 안전 잠금이 걸리고 0%로 내리면 풀립니다.',
  lightsTitle:'전조등 · 방향지시등 · 비상등',
  lightsMeta:'24 V 제어 전원',
  lightsBody:'차단기를 올리면 <b>전조등</b>, <b>방향지시등</b>(L/OFF/R), <b>비상등</b>을 24 V 전원으로 바로 쓸 수 있습니다. 3D 화면의 플래셔 다이얼을 돌리면 점멸 속도가 바뀝니다.',
  specsCardTitle:'부품 사양 바꿔 보기',
  specsCardBody:'<b>설정 → 사양</b>에서 모터 축 부하, 브레이크 방식, 배터리 전압, 차단기와 퓨즈 용량을 바꿀 수 있습니다. 다이노 +45 A 부하에 30 A 퓨즈를 쓰면 과전류로 퓨즈가 끊어집니다.',
  foot:'START 뒤에는 언제든 N(중립)으로 바꿀 수 있습니다 · 아날로그 브레이크 페달은 깊게 밟을수록 회생 제동이 강해집니다 · 전류·RPM 곡선은 학습용 모델입니다.',
  wireClipTitle:'커버 열고 직접 재배선하기',
  wireClipSub:'투명 커버를 열고 단자 나사를 클릭해 전선을 푼 뒤, 다른 단자로 드래그해 옮기거나 두 선을 맞바꿔 보세요.',
  fuseClipTitle:'ANL 퓨즈 용단과 교체',
  fuseClipSub:'부하나 모터 상간이 단락되면 퓨즈가 끊어집니다. 교체 순서: <em>차단기 OFF → 퓨즈 커버 열기 → 퓨즈 카트리지 클릭</em>',
  protTitle:'차단기 트립과 배터리 단락',
  protBody:'전원 측 단락이 생기면 <b>차단기</b>가 내려갑니다. 배터리 단락은 차단기로 끊을 수 없으니 <b>XT90</b> 커넥터를 뽑거나 배선을 고쳐야 합니다. 배터리 역접속과 96 V 직렬 오배선은 따로 진단합니다.',
  toolsTitle:'부품 이동 · 배선 덕트 · 단자 바로 선택',
  toolsBody:'<b>부품 이동</b>을 켜면 부품을 드래그해 배치를 바꿀 수 있고 더블클릭하거나 두 번 탭하면 원래 자리로 돌아옵니다. <b>단자대 → 3D에서 선택</b>을 누르면 화면에서 단자를 바로 고를 수 있습니다.',
  hallTitle:'모터 상선(U·V·W)과 Hall 센서 대응',
  hallBody:'상선 두 가닥(예: <b>U ↔ V</b>)만 바꾸고 Hall 선을 그대로 두면 정류가 어긋나 모터가 제자리에서 떨며 과열 위험이 생깁니다. 대응하는 Hall 두 선(예: <b>HA ↔ HB</b>)도 함께 바꾸면 경고 없이 반대로 회전합니다.',
  closeupTitle:'자동 확대창 (우선순위 4단계)',
  closeupSub:'고장, 모터, MC, 표시등 순으로 우선순위가 높은 장면을 먼저 보여 주고 동작이 끝나면 접힙니다. 확대창을 누르면 3D 위치로 이동합니다. 부품 6종 중 하나를 고정해 둘 수도 있습니다.',
  prio:['4 고장','3 모터','2 MC 접촉기','1 표시등'],
  plcTitle:'PLC 래더 편집기',
  plcSub:'통전 경로를 실시간으로 보면서 렁, 접점, 코일을 고쳐 바로 PLC에 쓸 수 있습니다. 원본 복원을 누르면 기본 프로그램으로 돌아갑니다.',
  catTitle:'부품 · 회로도 카탈로그',
  catSub:'부품 48종과 패널 배치도, 확대해서 보는 도면 13장이 있습니다. 부품마다 3D 위치로 바로 이동할 수 있습니다.',
  locTitle:'눌러서 3D 위치로 이동',
  locBody:'위쪽 <b>경고 배너</b>, <b>회로 상태</b>의 기기 칩, <b>PLC I/O</b> 행을 누르면 카메라가 해당 부품으로 이동합니다.',
  mouseTitle:'마우스 시점 조작',
  mouseBody:'<b>좌클릭 드래그</b> 화면 이동 / 시점 회전 · <b>우클릭·휠 드래그</b> 시점 회전<br><b>마우스 휠</b> 확대·축소 · 빈 곳 <b>더블클릭</b> 전체 보기',
  keysTitle:'키보드 단축키',
  keysCustom:'단축키 바꾸기 →',
  touchTitle:'터치 시점 조작',
  touchBody:'<b>한 손가락</b> 화면 이동(또는 회전) · <b>두 손가락</b> 시점 회전 및 확대·축소<br>빈 곳 <b>두 번 탭</b> 전체 보기',
  mobLandTitle:'세로 · 가로 화면 전환',
  mobLandSub:'세로 화면에서는 조작부가 4개 탭으로 나뉩니다. 기기를 가로로 돌리면 양손 조작부와 넓은 3D 화면을 함께 쓸 수 있습니다.',
  mobPillsTitle:'화면 위 버튼',
  mobPillsBody:'왼쪽 위 버튼은 <b>확대창</b>을 열고, 오른쪽 위 <b>RPM HUD</b>는 탭해 펼칠 수 있습니다. 오른쪽 아래 <b>⚙</b>에서 부품 이동·덕트·라벨을, 상단 <b>설정</b>에서 사양·사운드·화질·언어를 바꿉니다.',
 }
};
const SETTINGS={
 en:{
  title:'Settings',
  tabs:{gen:'General',hw:'Specs',audio:'Audio',disp:'Display',ctrl:'Controls'},
  secGen:'General',langTitle:'Language',themeTitle:'UI Theme',themeDark:'Dark',themeLight:'Light',
  qualTitle:'Graphics Quality',qualLow:'Fast',qualMed:'Balanced',qualHigh:'High',qualUltra:'Ultra',qualFast:'Fast',
  qualDescLow:'Minimal shadows & post-processing — best for battery and older GPUs',
  qualDescMed:'HDR reflections & crisp shadows — balanced frame rate and detail',
  qualDescHigh:'HDR · 8-tap Ambient Occlusion · 2× MSAA — recommended default',
  qualDescUltra:'High-res shadows · 12-tap AO · 4× MSAA — maximum detail',
  benchTitle:'Workbench Surface',benchGray:'Gray',benchDark:'Slate',benchEsd:'ESD Mat',benchWood:'Oak',benchSteel:'Steel',
  benchDesc:'Switch workbench surface texture, reflections and surrounding props',
  propsTitle:'Bench Props & Tools',propsNone:'Off',propsFew:'Minimal',propsNorm:'Normal',propsMany:'Many',
  propsDesc:'Adjust the amount of tools, meters and spare parts on the bench',
  propsDescGray:'Studio Gray keeps a clean backdrop with no bench props',
  resetPrefs:'Reset to Defaults',resetDone:'Settings reset to defaults',
  secShaft:'Motor Shaft Load',subShaft:'Shaft Load',subCtrl:'Control & Brake',subProt:'Power & Safety',resetSpecs:'Reset all specs',
  loadNone:'Bare Shaft',loadWheel:'EV Wheel',loadFly:'Flywheel',loadFan:'Cooling Fan',loadDyno45:'Dyno +25 A',loadDyno60:'Dyno +45 A',
  loadDescNone:'Nothing on the shaft (0 A)',
  loadDescWheel:'Stepped-dish EV wheel and tire · 13× inertia (+1.6 A steady)',
  loadDescFly:'Machined steel flywheel · 26× inertia, long coast (+1.3 A steady)',
  loadDescFan:'7-blade Ø114 mm cooling fan · speed² air drag (+1.1 A at 5000 rpm)',
  loadDescDyno45:'Eddy-current dynamometer · +25 A steady load (~28 A total; holds 30 A fuse, trips 20 A breaker)',
  loadDescDyno60:'Eddy-current dynamometer · +45 A heavy load (~47 A total; holds 50 A fuse, blows 30 A fuse / trips 40 A breaker)',
  loadWarnGen:'Dynamometer loads draw heavy current and can blow the fuse or trip the breaker if protection ratings are set low.',
  loadWarnDyno45:'This load draws ~28 A steady (briefly ~31 A while accelerating). A 20 A breaker trips after about 10 s.',
  loadWarnDyno60:'This load draws ~47 A steady (peak ~48 A). A 30 A fuse blows after about 3 s and a 40 A breaker trips after about 40 s.',
  secCtrl:'Motor Controller',
  maxRpmTitle:'Max Speed',maxRpmDesc:'Target speed at 100% throttle. Battery voltage sets the real ceiling: with 6000 selected the motor reaches about 5,100 rpm at 48 V and 5,500 rpm at 52 V.',
  revLimTitle:'Reverse Speed',revLimDesc:'Maximum reverse speed as a percentage of Max Speed',
  thrCurveTitle:'Throttle Response',curveEco:'Eco',curveLin:'Linear',curveSport:'Sport',
  curveDescEco:'Gentle low-end modulation for smooth slow-speed control (50% → 30%)',
  curveDescLin:'Linear response after the 4% deadband (50% → 48%)',
  curveDescSport:'Aggressive initial torque ramp for crisp acceleration (50% → 62%)',
  regenTitle:'Regen Strength',regenCoast:'Coast',regenNorm:'Normal',regenStrong:'Strong',
  regenDescCoast:'No regen on lift-off, so the shaft coasts — about 0.7 s to stop (5000 rpm, bare shaft)',
  regenDescNorm:'Light regen when the throttle is released — about 0.2 s to stop (5000 rpm, bare shaft)',
  regenDescStrong:'1.3× the Normal regen torque — about 0.2 s to stop (5000 rpm, bare shaft)',
  regenDescLocked:'Switch Brake Action to Controller Regen to adjust regenerative braking',
  brkTypeTitle:'Brake Sensor',brkTypeSw:'Limit Switch',brkTypeAn:'Analog Pedal',
  brkTypeLockedAn:'Controller Regen only',
  brkTypeDescSw:'Mechanical ON/OFF limit switch — triggers full brake input immediately',
  brkTypeDescAn:'0.8–4.2 V Hall pedal + 3-pin TB5B block — proportional braking depth',
  brkActTitle:'Brake Action',brkActMc:'Open Contactor',brkActRegen:'Controller Regen',
  brkActDescMc:'Drops out Contactor MC immediately so the motor coasts unpowered. Selecting this also refits the reverse-blocking diode.',
  brkActDescRegen:'Keeps MC closed and engages controller regenerative braking. Selecting this also removes the reverse-blocking diode so current can flow back to the battery.',
  secProt:'Power & Protection',
  diodeTitle:'Blocking Diode',diodeOn:'Installed',diodeOff:'Removed (Bypass)',
  diodeDescOn:'Blocks reverse current & protects against pack polarity reversal (regen charging blocked — dynamic braking only)',
  diodeDescOff:'Direct TB1 → CB1 bypass — enables true battery regenerative charging (disables pack reverse-polarity blocking)',
  batVTitle:'Battery Voltage',batVDesc:'44 V (low) · 48 V (nominal) · 52 V (full) scales no-load motor RPM',
  brkRTitle:'Breaker',brkRDesc:'Main 48 V + 24 V thermal-magnetic trip rating for upstream faults',
  fuseRTitle:'Fuse',fuseRDesc:'ANL fuse rating protecting the 48 V drive bus (keeps 24 V live)',
  secMaster:'Master',soundTitle:'Sound',masterTitle:'Master Volume',hapticsTitle:'Haptic Feedback',
  statusOn:'Active',statusOff:'Muted',offBanner:'Sound is muted. Turn it on to hear previews.',turnOn:'Turn ON',
  secMixer:'Component Mixer',
  chMotor:'Motor',chBreaker:'Breaker',chContactor:'Contactor',chRelays:'Relays',chFlasher:'Flasher',
  chSwitches:'Switches',chPedals:'Pedals',chWiring:'Wiring',chFaults:'Faults & Arcs',
  descMotor:'BLDC whine, fan airflow & load hum',descBreaker:'MCB lever snap, on & trip',descContactor:'Contactor coil pull-in & drop-out',
  descRelays:'24 V control relay clicks',descFlasher:'Turn & hazard relay tick-tock',descSwitches:'Pushbuttons & rotary selectors',
  descPedals:'Throttle, brake & limit switch',descWiring:'Terminals, XT90 plugs & duct lids',descFaults:'Short-circuit arc, fuse blow & alerts',
  mixerReset:'Reset Mixer',testAudio:'Test',muteCh:'Mute',unmuteCh:'Unmute',
  secLighting:'Lighting & Shader',subLight:'Lighting',subPip:'Close-Up',subHud:'HUD & Labels',lightTitle:'Lighting Preset',lightStudio:'Studio',lightWorkshop:'Workshop',lightLab:'Lab',lightNight:'Night',
  lightDescStudio:'Neutral white overhead studio key with clean soft shadows',
  lightDescWorkshop:'Warm raking tungsten key light that highlights surface texture',
  lightDescLab:'Cool clinical high-key lab lighting for inspecting wiring details',
  lightDescNight:'Low-key moody rim light where glowing LEDs and arcs stand out',
  toneTitle:'Visual Style',toneStd:'Standard',toneCrisp:'Crisp',toneCine:'Cinematic',toneSoft:'Soft',
  toneDescStd:'Neutral balanced contrast and natural hardware colors',
  toneDescCrisp:'Enhanced micro-contrast and edge clarity on metal and text',
  toneDescCine:'Deep shadows, warm highlights and subtle vignette for drama',
  toneDescSoft:'Lifted shadows and gentle roll-off for reduced glare',
  fineTune:'Fine Tune',resetLook:'Reset',
  expTitle:'Exposure',angleTitle:'Light Direction',
  aoTitle:'Ambient Occlusion',aoOff:'Off',aoNorm:'Normal',aoDeep:'Deep',
  aoDesc:'Soft contact shadows inside tight corners, crevices and under parts',
  bloomTitle:'LED & Arc Glow',bloomOff:'Off',bloomNorm:'Normal',bloomStrong:'Strong',
  bloomDesc:'Optical light halo around lit indicator LEDs and electrical arcs',
  hdrOnlyNote:'Balanced+',
  secCloseUp:'Close-Up View',pipModeTitle:'Close-Up Window',pipAuto:'Auto',pipOpen:'Always On',pipOff:'Off',
  pipDesc:'Automatically zooms onto active hardware (faults, motor, MC, lamps)',
  pipDwellTitle:'Display Duration',pipDwellDesc:'How long the close-up stays open after an event ends',
  dwellShort:'Short',dwellNorm:'Normal',dwellLong:'Long',
  secHud:'HUD & Labels',labelsTitle:'Part Labels',labelsDesc:'Control how many 3D part tags and terminal IDs appear on the board',
  lblMin:'Minimal',lblAuto:'Auto',lblAll:'All',
  hudTitle:'RPM HUD',hudDesc:'Top-right live gauge showing RPM, gear, throttle and status chips',
  hudExp:'Expanded',hudMini:'Compact',hudOff:'Hidden',
  deckTitle:'Control Panel',deckDesc:'Default open/collapsed state of the bottom switch & pedal bar',
  deckOpen:'Open',deckClosed:'Closed',burnTitle:'Arc Scorch Marks',burnDesc:'Leave carbon burn marks on terminals after short-circuit arcs',
  on:'On',off:'Off',
  secCam:'Camera',glideTitle:'Camera Smoothing',glideDesc:'Response speed for view flights, wheel zoom and drag inertia',
  glideSmooth:'Smooth',glideFast:'Fast',glideInst:'Instant',
  dragTitle:'Primary Drag',dragDesc:'Default action for left-mouse or single-finger drag on the stage',
  dragPan:'Pan',dragOrbit:'Orbit',invZoomTitle:'Invert Scroll Zoom',invZoomDesc:'Reverse mouse wheel zoom direction',
  secInput:'Input',wDepthTitle:'W-Key Throttle',wDepthDesc:'Initial throttle % reached when pressing W (adjust with ↑ / ↓)',
  trimTitle:'Throttle Sensitivity',trimDesc:'Rate of change when adjusting throttle with ↑ / ↓ or Shift / Ctrl',
  trimLow:'Low',trimMed:'Medium',trimHigh:'High',
  fineHoldTitle:'Hold Fine Throttle',fineHoldDesc:'Keep the Fine throttle value active even after closing the popup',
  brakeModeTitle:'Brake Input',brakeModeDesc:'Hold keeps brake on while pressed; Toggle latches ON/OFF per press',
  brakeHold:'Hold',brakeToggle:'Toggle',
  keysTitle:'Key Bindings',keysBtn:'Customize →'
 },
 ko:{
  title:'설정',
  tabs:{gen:'일반',hw:'사양',audio:'사운드',disp:'화면',ctrl:'조작'},
  secGen:'일반',langTitle:'언어',themeTitle:'화면 테마',themeDark:'다크',themeLight:'라이트',
  qualTitle:'그래픽 품질',qualLow:'성능',qualMed:'균형',qualHigh:'고화질',qualUltra:'최고',qualFast:'성능',
  qualDescLow:'그림자와 후처리를 줄입니다 · 저사양 기기와 배터리 절약용',
  qualDescMed:'HDR 반사와 선명한 그림자 · 화질과 프레임의 균형',
  qualDescHigh:'HDR · 8탭 접촉 음영(AO) · 2× MSAA · 기본 권장',
  qualDescUltra:'고해상도 그림자 · 12탭 AO · 4× MSAA · 최고 화질',
  benchTitle:'작업대 재질',benchGray:'그레이',benchDark:'슬레이트',benchEsd:'ESD 매트',benchWood:'오크',benchSteel:'스틸',
  benchDesc:'작업대의 표면 재질과 반사, 주변 소품을 함께 바꿉니다',
  propsTitle:'작업대 소품',propsNone:'없음',propsFew:'적음',propsNorm:'보통',propsMany:'많음',
  propsDesc:'작업대에 놓이는 공구, 계측기, 예비 부품의 양을 정합니다',
  propsDescGray:'그레이 작업대에는 소품이 표시되지 않습니다',
  resetPrefs:'모든 설정 초기화',resetDone:'모든 설정을 기본값으로 되돌렸습니다',
  secShaft:'모터 축 부하',subShaft:'모터 부하',subCtrl:'컨트롤러 · 제동',subProt:'전원 · 보호',resetSpecs:'사양 전체 초기화',
  loadNone:'무부하',loadWheel:'EV 휠',loadFly:'플라이휠',loadFan:'냉각 팬',loadDyno45:'다이노 +25 A',loadDyno60:'다이노 +45 A',
  loadDescNone:'축에 아무것도 달지 않은 상태 (0 A)',
  loadDescWheel:'EV 휠과 타이어 · 관성 13배 (정속 +1.6 A)',
  loadDescFly:'강철 플라이휠 · 관성 26배, 가속이 느리고 오래 돕니다 (정속 +1.3 A)',
  loadDescFan:'7엽 Ø114 mm 냉각 팬 · 공기 저항이 회전수의 제곱에 비례 (5000 rpm에서 +1.1 A)',
  loadDescDyno45:'와전류 다이나모미터 · +25 A 부하 (총 약 28 A · 30 A 퓨즈 유지, 20 A 차단기 트립)',
  loadDescDyno60:'와전류 다이나모미터 · +45 A 부하 (총 약 47 A · 50 A 퓨즈 유지, 30 A 퓨즈 용단, 40 A 차단기 트립)',
  loadWarnGen:'다이노 부하는 큰 전류가 흐르므로 퓨즈·차단기 정격이 낮으면 주행 중 퓨즈가 용단되거나 차단기가 트립될 수 있습니다.',
  loadWarnDyno45:'정속 약 28 A(가속 중 잠깐 약 31 A)가 흐릅니다. 20 A 차단기는 약 10초 뒤 트립됩니다.',
  loadWarnDyno60:'정속 약 47 A(최대 약 48 A)가 흐릅니다. 30 A 퓨즈는 약 3초 뒤 용단되고 40 A 차단기는 약 40초 뒤 트립됩니다.',
  secCtrl:'모터 컨트롤러',
  maxRpmTitle:'최고 회전수',maxRpmDesc:'스로틀 100%의 목표 회전수. 실제 상한은 배터리 전압이 정합니다. 6000 rpm을 선택해도 48 V에서는 약 5,100 rpm, 52 V에서는 약 5,500 rpm까지 오릅니다.',
  revLimTitle:'후진 속도 제한',revLimDesc:'최고 회전수에 대한 R 기어의 속도 비율',
  thrCurveTitle:'스로틀 응답',curveEco:'에코',curveLin:'선형',curveSport:'스포츠',
  curveDescEco:'초반 응답이 완만해 저속에서 조작하기 쉽습니다 (50% → 30%)',
  curveDescLin:'처음 4%를 지나면 밟는 깊이에 비례해 목표 회전수가 올라갑니다 (50% → 48%)',
  curveDescSport:'조금만 밟아도 빠르게 반응합니다 (50% → 62%)',
  regenTitle:'회생 제동 세기',regenCoast:'관성',regenNorm:'보통',regenStrong:'강하게',
  regenDescCoast:'스로틀을 놓아도 회생 없이 관성으로 돕니다 · 정지까지 약 0.7초 (5000 rpm, 무부하)',
  regenDescNorm:'스로틀을 놓으면 약한 회생 제동이 걸립니다 · 정지까지 약 0.2초 (5000 rpm, 무부하)',
  regenDescStrong:'회생 토크가 보통의 1.3배입니다 · 정지까지 약 0.2초 (5000 rpm, 무부하)',
  regenDescLocked:'제동 방식을 컨트롤러 회생으로 바꾸면 조절할 수 있습니다',
  brkTypeTitle:'브레이크 종류',brkTypeSw:'리미트 스위치',brkTypeAn:'아날로그 페달',
  brkTypeLockedAn:'아날로그는 컨트롤러 회생 전용',
  brkTypeDescSw:'기계식 ON/OFF 접점 · 밟으면 바로 브레이크 신호가 들어갑니다',
  brkTypeDescAn:'0.8–4.2 V Hall 센서 페달 + 3핀 TB5B 단자대 · 밟은 깊이에 비례해 제동합니다',
  brkActTitle:'제동 방식',brkActMc:'MC 차단',brkActRegen:'컨트롤러 회생',
  brkActDescMc:'브레이크를 밟으면 MC가 바로 개방되고 모터는 관성으로 돌다 멈춥니다. 선택하면 역전류 방지 다이오드도 다시 장착됩니다.',
  brkActDescRegen:'MC를 투입한 채 컨트롤러의 회생 제동으로 감속합니다. 선택하면 전류가 배터리로 돌아갈 수 있도록 역전류 방지 다이오드가 제거됩니다.',
  secProt:'전원 · 보호 장치',
  diodeTitle:'역전류 방지 다이오드',diodeOn:'장착',diodeOff:'제거 (직결)',
  diodeDescOn:'배터리로 되돌아가는 전류와 배터리 역접속을 막습니다 · 회생 충전 없이 발전 제동만 걸립니다',
  diodeDescOff:'TB1과 CB1을 직결합니다 · 회생 충전이 되지만 배터리 역접속은 막지 못합니다',
  batVTitle:'배터리 전압',batVDesc:'44 V(방전) · 48 V(정격) · 52 V(만충) · 무부하 회전수가 전압에 비례합니다',
  brkRTitle:'차단기',brkRDesc:'과부하나 전원 측 단락 때 48 V와 24 V를 모두 끊는 정격 전류',
  fuseRTitle:'퓨즈',fuseRDesc:'48 V 구동 회로를 보호하는 ANL 퓨즈 용량 (끊어져도 24 V는 유지)',
  secMaster:'전체',soundTitle:'사운드',masterTitle:'전체 음량',hapticsTitle:'진동 피드백',
  statusOn:'켜짐',statusOff:'음소거됨',offBanner:'소리가 꺼져 있습니다. 미리 들으려면 켜 주세요.',turnOn:'사운드 켜기',
  secMixer:'부품별 음량',
  chMotor:'모터',chBreaker:'차단기',chContactor:'MC 접촉기',chRelays:'릴레이',chFlasher:'플래셔',
  chSwitches:'스위치',chPedals:'페달',chWiring:'배선',chFaults:'단락·경고',
  descMotor:'BLDC 구동음 · 팬 바람 · 부하 소음',descBreaker:'레버 투입 · 차단 · 트립',descContactor:'MC 코일 투입 · 개방',
  descRelays:'24 V 제어 릴레이 접점',descFlasher:'방향지시등 · 비상등 점멸',descSwitches:'푸시버튼 · 셀렉터',
  descPedals:'스로틀 · 브레이크 · 리미트 스위치',descWiring:'단자 · XT90 커넥터 · 덕트 덮개',descFaults:'단락 아크 · 퓨즈 용단 · 경고음',
  mixerReset:'음량 초기화',testAudio:'들어보기',muteCh:'음소거',unmuteCh:'음소거 해제',
  secLighting:'조명 · 그래픽',subLight:'조명 · 그래픽',subPip:'확대창',subHud:'HUD · 라벨',lightTitle:'조명 환경',lightStudio:'스튜디오',lightWorkshop:'작업실',lightLab:'실험실',lightNight:'야간',
  lightDescStudio:'중립 백색 조명 · 부품 색이 가장 자연스럽게 보입니다',
  lightDescWorkshop:'비스듬한 전구색 조명 · 표면 질감이 잘 드러납니다',
  lightDescLab:'밝고 차가운 조명 · 배선 색과 단자 번호를 확인하기 좋습니다',
  lightDescNight:'어두운 조명 · LED와 아크 불빛이 잘 보입니다',
  toneTitle:'화면 스타일',toneStd:'표준',toneCrisp:'선명',toneCine:'시네마틱',toneSoft:'부드럽게',
  toneDescStd:'색과 명암을 과장하지 않은 기본 설정',
  toneDescCrisp:'금속 윤곽과 작은 글씨의 대비를 높입니다',
  toneDescCine:'그림자를 깊게, 밝은 곳을 따뜻하게 하고 가장자리를 살짝 어둡게 합니다',
  toneDescSoft:'그림자를 밝게 하고 눈부심을 줄입니다',
  fineTune:'세부 조정',resetLook:'초기화',
  expTitle:'화면 밝기',angleTitle:'조명 방향',
  aoTitle:'접촉 음영 (AO)',aoOff:'끄기',aoNorm:'보통',aoDeep:'진하게',
  aoDesc:'부품 틈새와 모서리, 바닥에 닿는 곳에 생기는 그림자',
  bloomTitle:'LED · 아크 빛 번짐',bloomOff:'끄기',bloomNorm:'보통',bloomStrong:'강하게',
  bloomDesc:'켜진 LED와 아크 주변에 번지는 빛',
  hdrOnlyNote:'균형 이상',
  secCloseUp:'확대창',pipModeTitle:'표시 방식',pipAuto:'자동',pipOpen:'항상 켜기',pipOff:'끄기',
  pipDesc:'고장, 모터, MC, 표시등 중 동작 중인 부품을 자동으로 확대합니다',
  pipDwellTitle:'유지 시간',pipDwellDesc:'동작이 끝난 뒤 확대창이 접히기까지의 시간',
  dwellShort:'짧게',dwellNorm:'보통',dwellLong:'길게',
  secHud:'HUD · 라벨',labelsTitle:'부품 라벨',labelsDesc:'3D 화면에 표시할 부품 이름표와 단자 번호의 양',
  lblMin:'최소',lblAuto:'자동',lblAll:'전체',
  hudTitle:'RPM HUD',hudDesc:'오른쪽 위에 회전수, 기어, 스로틀을 표시합니다',
  hudExp:'크게',hudMini:'간단히',hudOff:'숨김',
  deckTitle:'하단 조작반',deckDesc:'화면 아래 스위치·페달 조작반의 기본 상태',
  deckOpen:'펼침',deckClosed:'접힘',burnTitle:'아크 그을음',burnDesc:'단락이나 오배선으로 아크가 튄 단자에 그을음을 남깁니다',
  on:'켜기',off:'끄기',
  secCam:'카메라',glideTitle:'카메라 움직임',glideDesc:'시점 이동, 휠 확대·축소, 드래그 관성의 반응 속도',
  glideSmooth:'부드럽게',glideFast:'빠르게',glideInst:'즉시',
  dragTitle:'기본 드래그',dragDesc:'좌클릭이나 한 손가락으로 3D 화면을 드래그할 때의 동작',
  dragPan:'화면 이동',dragOrbit:'시점 회전',invZoomTitle:'마우스 휠 방향 반전',invZoomDesc:'마우스 휠의 확대·축소 방향을 반대로 바꿉니다',
  secInput:'키보드 · 페달 입력',wDepthTitle:'W 키 기본 스로틀',wDepthDesc:'W 키를 눌렀을 때 들어가는 스로틀 값 (↑/↓로 조절)',
  trimTitle:'스로틀 조절 속도',trimDesc:'↑/↓나 Shift/Ctrl로 스로틀을 조절할 때의 속도',
  trimLow:'느리게',trimMed:'보통',trimHigh:'빠르게',
  fineHoldTitle:'정밀 스로틀 값 유지',fineHoldDesc:'정밀 스로틀 창을 닫아도 값이 0%로 돌아가지 않습니다',
  brakeModeTitle:'브레이크 입력',brakeModeDesc:'홀드는 누르는 동안만, 토글은 누를 때마다 ON/OFF가 바뀝니다',
  brakeHold:'홀드',brakeToggle:'토글',
  keysTitle:'단축키 설정',keysBtn:'변경 →'
 }
};
const copyOf=(table,which)=>JSON.parse(JSON.stringify(table[which==='ko'||which==='en'?which:lang]));
const guideCopy=which=>copyOf(GUIDE,which);
const settingsCopy=which=>copyOf(SETTINGS,which);

window.EV_I18N={getLang,setLang,onChange,t,koOf,applyDom,guideCopy,settingsCopy};

mark();
if(typeof document!=='undefined'&&lang==='ko'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>applyDom());
 else applyDom();
}
})();
