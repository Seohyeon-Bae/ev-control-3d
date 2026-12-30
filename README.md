# EV Control Simulator

> **3D EV 제어반 실습 시뮬레이터** — LS XGB PLC · Kelly BLDC 컨트롤러 · 48 V / 24 V 이중 전원 제어반을 브라우저에서 직접 배선·진단·주행·프로그래밍해 볼 수 있는 실시간 3D 웹 시뮬레이터

- **라이브 체험:** https://ev-control-3d.vercel.app/
- **한국어 티저 영상 & 오프라인 단일 HTML 다운로드:** [Releases v1.0.0](https://github.com/Seohyeon-Bae/ev-control-3d/releases/tag/v1.0.0)
- **통합 패치노트 (v0.1 – v1.0):** [CHANGELOG.md](./CHANGELOG.md) · [UI 버전(patch_notes.html)](./patch_notes.html)
- **회로도·PLC 시퀀스도 PDF:** [EV_Circuit.pdf](./EV_Circuit.pdf)

<p align="center">
  <img src="photos/02_Perspective.webp" alt="EV Control Simulator 3D 제어반 전경" width="49%">
  <img src="photos/01_Front.webp" alt="EV Control Simulator 정면 배치" width="49%">
</p>

---

## 주요 기능

| 영역 | 상세 내용 |
|---|---|
| **3D 제어반 & 물리 모델** | PLC판(A) · 모터 구동판(B) · 조작/표시함(C) · 시험대(T) 총 **1,443개 파츠**, 배선 끝단 **407개**, 러그 **288개**. 한영넉스 CR-301/303/3010 조작부, ISO 7045 나사·ISO 4032 너트, 해석적 방사형 회전 블러, 5종 작업대(Gray / Slate / ESD / Oak / Steel) |
| **주행 & 축 부하 6종** | 48 V/24 V 이중 전원 투입, START 인터록, D/N/R 기어, 스로틀·미세 스로틀 홀드, 등화·방향지시등·비상등, 브레이크 3모드(MC / 리밋스위치 / 아날로그), 블로킹 다이오드(`-D1`) 회생제동, 축 부하 6종(무부하 · 냉각 팬 · 플라이휠 · EV 휠 · 다이노 +25 A / +45 A) |
| **배선 변경 & 고장 진단** | 덕트·조작함 커버 개별/일괄 개폐, 단자대 3D 클로즈업 창, 출력 단선·입력 N.C. 오결선·상선/홀센서 불일치 진동 및 정상 역회전, 배터리 역극성·단락 아크·63 A 차단기 트립·50 A 퓨즈 용단 및 30 A 퓨즈 교체, 실물 컨트롤러 LED 점멸 고장 코드 |
| **PLC 래더 편집 & 검증** | 2024 `NewProgram` 스캔 순서 기반 LS XGB 엔진(`plc/plc_engine.js`), 실시간 래더 뷰어·에디터·린터(`ladder_core/view/edit/lint.js`), 접점·병렬 분기·TON 타이머 수정 후 3D 제어반 즉시 검증 |
| **전기·전자 원리 & 카탈로그** | **20개 인터랙티브 원리 실험실**(`principles*.js`) + 실시간 제어반 연동 브리지, **48종 부품 카탈로그**, **13종 전기회로·시퀀스 도면 시트**(`sheets/`) |
| **공구 파우치 & 사운드** | 3D 직조 캔버스 공구 파우치 및 전용 조작 창(`#pouchView`), **41큐 사운드 뱅크**(BLDC 모터 루프 v3 · 광대역 고장/진동음 v4 · 9채널 오디오 믹서) |
| **UI · 접근성** | 한국어 / 영어 실시간 전환(`i18n.js`), 다크 / 래버러토리 라이트 테마(`theme_light.css`), PC & 모바일 전용 반응형 UI(`mobile_ui.js`) |

---

## 로컬 빌드 및 실행

Python 3만 있으면 추가 패키지 없이 웹 배포판(`dist/`) 또는 단일 오프라인 HTML(`preview.html`)을 빌드할 수 있습니다.

```bash
# 1) 웹 배포판 빌드 (외부 MP4 스트리밍 분리, Vercel 배포와 동일)
python build.py --web dist

# 로컬 정적 서버로 확인
python -m http.server 8000 --directory dist
# -> http://localhost:8000

# 2) 단일 오프라인 HTML 빌드 (인터넷 없이 브라우저에서 바로 실행)
python build.py --out preview.html
```

---

## 릴리스 다운로드 (`v1.0.0`)

대용량 영상 및 빌드 산출물은 [GitHub Releases v1.0.0](https://github.com/Seohyeon-Bae/ev-control-3d/releases/tag/v1.0.0)에서 받을 수 있습니다.

- `film_final_v11_ko.mp4` (`439.2 MB`) — 한국어 최종 티저 영상 (2× 고화질 마스터, `2880×1936`, `-23.0 LUFS`)
- `film_final_v11_ko_mobile.mp4` (`87.3 MB`) — 한국어 최종 티저 영상 모바일 최적화판 (`1440×968`, `+faststart`)
- `EV_Simulator.html` (`90.5 MB`) — 오프라인 단일 실행 HTML
- `EV_Circuit.pdf` (`3.3 MB`) — 전기차 제어반 회로도 및 PLC 시퀀스도 도면집

---

## 라이선스

본 프로젝트는 Three.js(MIT License, [`LICENSE`](./LICENSE))를 포함합니다.
