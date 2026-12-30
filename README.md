# EV Control Simulator

실제 제작한 전기차 동아리 제어반(LS XGB PLC · Kelly BLDC 컨트롤러 · 48 V / 24 V 전원)을 웹 브라우저에서 3D로 조작해 볼 수 있는 시뮬레이터입니다.

- **바로 체험하기:** https://ev-control-3d.vercel.app/
- **시연 영상 · 오프라인 실행본:** [Releases v1.0.0](https://github.com/Seohyeon-Bae/ev-control-3d/releases/tag/v1.0.0)
- **회로도 · PLC 시퀀스도:** [EV_Circuit.pdf](./EV_Circuit.pdf)
- **변경 이력:** [CHANGELOG.md](./CHANGELOG.md) · [patch_notes.html](./patch_notes.html)

<p align="center">
  <img src="photos/02_Perspective.webp" alt="EV Control Simulator 3D 제어반 전경" width="49%">
  <img src="photos/01_Front.webp" alt="EV Control Simulator 정면 배치" width="49%">
</p>

## 할 수 있는 것

- **주행 및 부하 시험**
  차단기와 전원을 올리고 D/N/R 기어, 스로틀, 브레이크, 등화류를 직접 조작할 수 있습니다. 모터 축에 팬·플라이휠·EV 휠·다이나모미터 등 6가지 부하를 바꿔 끼워보거나 회생제동 조건을 비교할 수 있습니다.
- **배선 변경과 고장 재현**
  덕트와 조작함 커버를 열어 단자 배선을 직접 바꾸거나 분리할 수 있습니다. 단선, N.C. 오결선, 모터 상선·홀센서 불일치, 역극성과 단락에 따른 차단기 트립 및 퓨즈 단선·교체까지 실제 회로대로 반응합니다.
- **PLC 래더 편집**
  제어반에 들어간 LS XGB 래더 프로그램을 브라우저에서 바로 수정하고(접점, 병렬 분기, 타이머 등) 3D 제어반 동작으로 결과를 확인할 수 있습니다.
- **부품 카탈로그 · 원리 학습**
  제어반에 쓰인 부품 사양과 회로도·시퀀스도를 함께 볼 수 있으며, 관련 전기·전자 원리를 직접 조작해 보는 20개 실습 페이지를 제공합니다.
- **화면 및 환경 설정**
  한국어/영어 전환, 다크/라이트 테마, 작업대 배경과 사운드 조절, PC·모바일 화면을 지원합니다.

## 로컬 빌드

Python 3만 있으면 별도 패키지 설치 없이 빌드할 수 있습니다.

```bash
# 웹 배포용 빌드 (외부 MP4 분리)
python build.py --web dist
python -m http.server 8000 --directory dist

# 단일 오프라인 HTML 빌드
python build.py --out preview.html
```

## 릴리스 다운로드 (`v1.0.0`)

대용량 파일은 [Releases v1.0.0](https://github.com/Seohyeon-Bae/ev-control-3d/releases/tag/v1.0.0)에 올려두었습니다.

- `film_final_v11_ko.mp4` (`439.2 MB`) — 한국어 시연 티저 영상 (2× 고화질)
- `EV_Simulator.html` (`90.5 MB`) — 오프라인 단일 실행 HTML
- `EV_Circuit.pdf` (`3.3 MB`) — 제어반 회로도 및 PLC 시퀀스도 PDF

## 라이선스

Three.js(MIT License, [`LICENSE`](./LICENSE))를 포함합니다.
