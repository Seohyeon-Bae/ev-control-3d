// Redesigned Catalog-Native Visual Guide (4-tab header pod, rich 3D WebP clips, zero CLIP badge)
// & Right Slide-Over 4-Tab Settings Drawer (General · 9-ch Audio Mixer · Display · Controls).
(() => {
 const LS = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: k => { try { localStorage.removeItem(k); } catch {} }
 };

 const DEFAULTS = {
  uiTheme: 'dark',         // 'dark' | 'light'
  workbench: 'gray',       // 'gray' | 'dark' | 'esd' | 'wood' | 'steel'
  benchProps: 'normal',    // 'none' | 'few' | 'normal' | 'many'
  qualityTier: 'high',     // 'low' | 'med' | 'high' | 'ultra'
  lighting: 'studio',      // 'studio' | 'workshop' | 'lab' | 'night'
  shaderTone: 'standard',  // 'standard' | 'crisp' | 'cinematic' | 'soft'
  exposure: 100,           // 75..125 (%)
  keyAngle: 219,           // 0..360 (deg)
  aoLevel: 'normal',       // 'off' | 'normal' | 'deep'
  bloomLevel: 'normal',    // 'off' | 'normal' | 'strong'
  haptics: true,           // mobile vibration
  pipMode: 'auto',         // 'auto' | 'open' | 'off'
  pipDwell: 'normal',      // 'short' | 'normal' | 'long'
  labelDensity: 'auto',    // 'minimal' | 'auto' | 'all'
  hudMode: 'expanded',     // 'expanded' | 'compact' | 'hidden'
  deckPref: 'open',        // 'open' | 'collapsed'
  scorch: true,            // arc burn marks
  camGlide: 'smooth',      // 'smooth' | 'fast' | 'instant'
  defaultDrag: 'pan',      // 'pan' | 'orbit'
  invertZoom: false,       // scroll zoom direction
  footDepth: 30,           // 30 | 50 | 100
  trimSpeed: 'med',        // 'low' | 'med' | 'high'
  fineHold: false,         // PC fine throttle hold on close
  shaftLoad: 'none',       // 'none' | 'fan' | 'flywheel' | 'wheel' | 'dyno45' | 'dyno60'
  maxRpm: 5000,            // 3000 | 5000 | 6000
  revLimit: 100,           // 30 | 50 | 100 (%)
  throttleCurve: 'linear', // 'eco' | 'linear' | 'sport'
  regenMode: 'normal',     // 'coast' | 'normal' | 'strong'
  brakeType: 'switch',     // 'switch' | 'analog'
  brakeAction: 'mc',       // 'mc' | 'regen'
  diodeInstalled: true,    // true (Installed / stock) | false (Removed / direct bypass for regen)
  batteryV: 48,            // 44 | 48 | 52
  breakerRating: 63,       // 20 | 40 | 63
  fuseRating: 50           // 30 | 50 | 80
 };

 const oneOf = (v, list, d) => list.includes(v) ? v : d;
 const clampNum = (v, lo, hi, d) => { const n = +v; return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
 const savedHudMini = LS.get('ev-hud-mini', null);
 const savedHud = LS.get('evHudMode', savedHudMini === '1' ? 'compact' : 'expanded');
 const legacyBg = LS.get('evBackdrop', null);
 const savedBench = LS.get('evWorkbench', legacyBg === 'dark' ? 'dark' : DEFAULTS.workbench);
 const legacyQual = LS.get('evQuality', null);
 const savedTier = LS.get('evQualityTier', legacyQual === '0' ? 'low' : DEFAULTS.qualityTier);

 const prefs = {
  uiTheme: oneOf(LS.get('evUiTheme', DEFAULTS.uiTheme), ['dark', 'light'], DEFAULTS.uiTheme),
  workbench: oneOf(savedBench, ['gray', 'dark', 'esd', 'wood', 'steel'], DEFAULTS.workbench),
  benchProps: (v => v === '0' ? 'none' : v === '1' ? 'normal' : oneOf(v, ['none', 'few', 'normal', 'many'], DEFAULTS.benchProps))(LS.get('evBenchProps', DEFAULTS.benchProps)),
  qualityTier: oneOf(savedTier, ['low', 'med', 'high', 'ultra'], DEFAULTS.qualityTier),
  lighting: oneOf(LS.get('evLighting', DEFAULTS.lighting), ['studio', 'workshop', 'lab', 'night'], DEFAULTS.lighting),
  shaderTone: oneOf(LS.get('evShaderTone', DEFAULTS.shaderTone), ['standard', 'crisp', 'cinematic', 'soft'], DEFAULTS.shaderTone),
  exposure: clampNum(LS.get('evExposure', '100'), 75, 125, DEFAULTS.exposure),
  keyAngle: clampNum(LS.get('evKeyAngle', '219'), 0, 360, DEFAULTS.keyAngle),
  aoLevel: oneOf(LS.get('evAoLevel', DEFAULTS.aoLevel), ['off', 'normal', 'deep'], DEFAULTS.aoLevel),
  bloomLevel: oneOf(LS.get('evBloomLevel', DEFAULTS.bloomLevel), ['off', 'normal', 'strong'], DEFAULTS.bloomLevel),
  haptics: LS.get('evHaptics', '1') !== '0',
  pipMode: oneOf(LS.get('evPipMode', DEFAULTS.pipMode), ['auto', 'open', 'off'], DEFAULTS.pipMode),
  pipDwell: oneOf(LS.get('evPipDwell', DEFAULTS.pipDwell), ['short', 'normal', 'long'], DEFAULTS.pipDwell),
  labelDensity: oneOf(LS.get('evLabelDensity', DEFAULTS.labelDensity), ['minimal', 'auto', 'all'], DEFAULTS.labelDensity),
  hudMode: oneOf(savedHud, ['expanded', 'compact', 'hidden'], DEFAULTS.hudMode),
  deckPref: oneOf(LS.get('evDeckPref', DEFAULTS.deckPref), ['open', 'collapsed'], DEFAULTS.deckPref),
  scorch: LS.get('evScorch', '1') !== '0',
  camGlide: oneOf(LS.get('evCamGlide', DEFAULTS.camGlide), ['smooth', 'fast', 'instant'], DEFAULTS.camGlide),
  defaultDrag: oneOf(LS.get('evDefaultDrag', DEFAULTS.defaultDrag), ['pan', 'orbit'], DEFAULTS.defaultDrag),
  invertZoom: LS.get('evInvertZoom', '0') === '1',
  footDepth: oneOf(+LS.get('evFootDepth', '30'), [30, 50, 100], 30),
  trimSpeed: oneOf(LS.get('evTrimSpeed', DEFAULTS.trimSpeed), ['low', 'med', 'high'], DEFAULTS.trimSpeed),
  fineHold: LS.get('evFineHold', '0') === '1',
  // Hardware/Specs settings are session-only: always start at stock defaults on page reload.
  shaftLoad: DEFAULTS.shaftLoad,
  maxRpm: DEFAULTS.maxRpm,
  revLimit: DEFAULTS.revLimit,
  throttleCurve: DEFAULTS.throttleCurve,
  regenMode: DEFAULTS.regenMode,
  brakeType: DEFAULTS.brakeType,
  brakeAction: DEFAULTS.brakeAction,
  diodeInstalled: DEFAULTS.diodeInstalled,
  batteryV: DEFAULTS.batteryV,
  breakerRating: DEFAULTS.breakerRating,
  fuseRating: DEFAULTS.fuseRating,

  applySpecs() {
   if (this.brakeAction !== 'regen' && this.brakeType === 'analog') {
    this.brakeType = 'switch';
   }
   if (typeof wiring === 'object' && wiring) {
    wiring.breakerRating = this.breakerRating;
    wiring.fuseRating = this.fuseRating;
    wiring.load = this.shaftLoad === 'dyno45' ? 25 : this.shaftLoad === 'dyno60' ? 45 : 0;
   }
   let needsBrakeScan = false;
   if (typeof ev === 'object' && ev && ev.specs) {
    const brkChanged = ev.specs.brakeType !== this.brakeType || ev.specs.brakeAction !== this.brakeAction;
    ev.specs.maxRpm = this.maxRpm;
    ev.specs.revLimit = this.revLimit / 100;
    ev.specs.throttleCurve = this.throttleCurve;
    ev.specs.regenMode = this.regenMode;
    ev.specs.brakeType = this.brakeType;
    ev.specs.brakeAction = this.brakeAction;
    ev.specs.batteryV = this.batteryV;
    ev.specs.shaftLoad = this.shaftLoad;
    // setSpec synchronously refreshes the circuit and scans the PLC.
    const diodeChanged = ev.specs.diodeInstalled !== this.diodeInstalled;
    needsBrakeScan = brkChanged && !diodeChanged;
    if (diodeChanged && typeof ev.setSpec === 'function') {
     ev.setSpec('diodeInstalled', this.diodeInstalled);
    } else {
     ev.specs.diodeInstalled = this.diodeInstalled;
     ev.tickPhysics?.(0);
    }
    if (brkChanged) {
     if (typeof stopBrake === 'function') stopBrake();
     if (typeof window._evClearBrakeLatch === 'function') window._evClearBrakeLatch();
     if (ev.hw?.brakePct) ev.setBrakePedal(0);
     if (ev.hw?.brakeSw) ev.setSwitch('brakeSw', false);
    }
   }
   if (typeof G === 'object' && G && G.shaft && typeof window._evSetShaftLoad === 'function') {
    window._evSetShaftLoad(this.shaftLoad);
    if (typeof closeUp === 'object' && closeUp?.reaim) closeUp.reaim();
   }
   if (typeof G === 'object' && G && G.limit && typeof window._evSetBrakeType === 'function') {
    window._evSetBrakeType(this.brakeType);
    if (needsBrakeScan && typeof syncNet === 'function') syncNet();
   }
   if (typeof G === 'object' && G && typeof window._evSetDiodeInstalled === 'function') {
    window._evSetDiodeInstalled(this.diodeInstalled);
   }
   if (typeof G === 'object' && G?.breaker && typeof update === 'function') update();
  },

  applyTheme() {
   const isLight = this.uiTheme === 'light';
   document.documentElement.classList.toggle('themeLight', isLight);
   document.documentElement.style.colorScheme = isLight ? 'light' : 'dark';
  },

  applyGraphics() {
   if (typeof window._evApplyGraphics === 'function') {
    window._evApplyGraphics({
     qualityTier: this.qualityTier,
     lighting: this.lighting,
     shaderTone: this.shaderTone,
     exposure: this.exposure / 100,
     keyAngle: this.keyAngle,
     aoLevel: this.aoLevel,
     bloomLevel: this.bloomLevel
    });
   }
  },

  apply() {
   this.applyTheme();
   document.documentElement.classList.toggle('pipOff', this.pipMode === 'off');
   if (typeof FOOT_DEPTH !== 'undefined') FOOT_DEPTH = this.footDepth;
   if (typeof DEPTH_RATE !== 'undefined') DEPTH_RATE = this.trimSpeed === 'low' ? 45 : this.trimSpeed === 'high' ? 130 : 80;
   const ready3d = typeof G === 'object' && G && !!G.breaker;
   if (ready3d) this.applyGraphics();
   this.applySpecs();
   if (ready3d && typeof window._evSyncWorkbench === 'function') window._evSyncWorkbench();
   if (typeof window._evSyncHudMode === 'function') window._evSyncHudMode(this.hudMode);
   if (ready3d && typeof window._evSyncDeckPref === 'function') window._evSyncDeckPref(this.deckPref);
   if (ready3d && typeof window._evSyncScorch === 'function') window._evSyncScorch();
   if (typeof window._evSyncDrag === 'function') window._evSyncDrag();
   if (typeof window._evSyncPcFine === 'function') window._evSyncPcFine();
   if (ready3d && typeof place === 'function') place();
   if (typeof closeUp === 'object' && closeUp && typeof closeUp.applyPrefs === 'function') closeUp.applyPrefs();
   if (typeof window._evMobPipPrefs === 'function') window._evMobPipPrefs();
  },

  resetLook() {
   this.lighting = DEFAULTS.lighting;
   this.shaderTone = DEFAULTS.shaderTone;
   this.exposure = DEFAULTS.exposure;
   this.keyAngle = DEFAULTS.keyAngle;
   this.aoLevel = DEFAULTS.aoLevel;
   this.bloomLevel = DEFAULTS.bloomLevel;
   for (const k of ['evLighting','evShaderTone','evExposure','evKeyAngle','evAoLevel','evBloomLevel']) LS.del(k);
   this.applyGraphics();
  },

  resetSpecs() {
   this.shaftLoad = DEFAULTS.shaftLoad;
   this.maxRpm = DEFAULTS.maxRpm;
   this.revLimit = DEFAULTS.revLimit;
   this.throttleCurve = DEFAULTS.throttleCurve;
   this.regenMode = DEFAULTS.regenMode;
   this.brakeType = DEFAULTS.brakeType;
   this.brakeAction = DEFAULTS.brakeAction;
   this.diodeInstalled = DEFAULTS.diodeInstalled;
   this.batteryV = DEFAULTS.batteryV;
   this.breakerRating = DEFAULTS.breakerRating;
   this.fuseRating = DEFAULTS.fuseRating;
   for (const k of ['evShaftLoad','evMaxRpm','evRevLimit','evThrCurve','evRegenMode','evBrakeType','evBrakeAction','evDiodeInstalled','evBatteryV','evBrkRating','evFuseRating']) LS.del(k);
   this.applySpecs();
  },

  resetAll() {
   Object.assign(this, DEFAULTS);
   for (const k of ['evUiTheme','evWorkbench','evBenchProps','evBackdrop','evQualityTier','evLighting','evShaderTone','evExposure','evKeyAngle','evAoLevel','evBloomLevel','evHaptics','evPipMode','evPipDwell','evLabelDensity','evHudMode','ev-hud-mini','evDeckPref','evScorch','evCamGlide','evDefaultDrag','evInvertZoom','evFootDepth','evTrimSpeed','evFineHold','evShaftLoad','evMaxRpm','evRevLimit','evThrCurve','evRegenMode','evBrakeType','evBrakeAction','evDiodeInstalled','evBatteryV','evBrkRating','evFuseRating','evQuality','evSound']) LS.del(k);
   if (typeof EV_AUDIO === 'object' && EV_AUDIO) EV_AUDIO.reset();
   if (typeof sound !== 'undefined' && !sound) $('sound')?.click();
   if (typeof window._evSetBrakeHold === 'function') window._evSetBrakeHold(true);
   if (typeof EV_I18N === 'object' && EV_I18N && EV_I18N.getLang() !== 'en') EV_I18N.setLang('en');
   this.apply();
  }
 };
 window.EV_PREFS = prefs;
 // Clear any previously persisted Specs keys so reload always resets hardware specs cleanly.
 for (const k of ['evShaftLoad','evMaxRpm','evRevLimit','evThrCurve','evRegenMode','evBrakeType','evBrakeAction','evDiodeInstalled','evBatteryV','evBrkRating','evFuseRating']) LS.del(k);
 prefs.apply();

 // Re-apply after async init() creates scene/closeup/mobile_ui
 const ldEl = $('load');
 if (ldEl) {
  const obs = new MutationObserver(() => {
   if (ldEl.hidden) { obs.disconnect(); prefs.apply(); }
  });
  obs.observe(ldEl, { attributes: true, attributeFilter: ['hidden'] });
 }

 const langOf = () => (typeof EV_I18N === 'object' && EV_I18N ? EV_I18N.getLang() : 'en');
 const tr = s => (typeof EV_I18N === 'object' && EV_I18N ? EV_I18N.t(s) : s);
 const isTouchLayout = () => matchMedia('(max-width:740px),(max-height:520px) and (max-width:960px)').matches;
 const mediaOf = k => {
  if (typeof GUIDE_MEDIA !== 'object' || !GUIDE_MEDIA) return '';
  const ko = typeof EV_I18N === 'object' && EV_I18N && EV_I18N.getLang() === 'ko';
  // This clip is one English frame; it would replace the Korean still
  if (ko && k === 'plc_shot_anim') return GUIDE_MEDIA[k + '_ko'] || '';
  return (ko && GUIDE_MEDIA[k + '_ko']) || GUIDE_MEDIA[k] || '';
 };

 const ZOOM_ICO = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14M7 5v4M5 7h4"/></svg>';
 const SPK_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9.2 9.2 0 0 1 0 13"/></svg>';
 const SPK_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="m16 9 6 6m-6 0 6-6"/></svg>';
 const MOUSE_SVG = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="13" y="6" width="22" height="36" rx="11"/><path d="M13 21h22M24 6v15"/><rect x="22" y="11" width="4" height="7" rx="2" fill="currentColor" stroke="none"/></svg>';
 const TOUCH_SVG = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="13" y="5" width="22" height="38" rx="4"/><path d="M21 9h6M20 39h8" opacity=".45"/><path d="M26 22l4.5-4.5M26.5 17.5h4v4M22 26l-4.5 4.5M21.5 30.5h-4v-4"/></svg>';

 // Guide and Settings copy lives in i18n.js, in both languages
 const getGuideCopy = () => EV_I18N.guideCopy(langOf());
 const getSetCopy = () => EV_I18N.settingsCopy(langOf());
 const resetTip = v => langOf() === 'ko' ? '누르면 기본값(' + v + ')으로 복원 · 슬라이더는 더블클릭' : 'Click to reset to ' + v + ' · double-click the slider';

 const modal = $('modal');
 let zoomEl = null, zoomReturnFocus = null;
 // Guide clips are H.264: data URLs in the offline file, media/<key>.mp4 files in the web build.
 const isVid = s => /^data:video\/|^(?!data:)[^?#]*\.mp4(?:[?#]|$)/i.test(String(s));
 window.EV_IS_VIDEO = isVid;
 const blobUrls = new Map();
 const videoEl = src => {
  // A served file streams by itself. A data URL needs a blob, because iOS Safari asks for byte ranges.
  const inline = src.startsWith('data:');
  let url = inline ? blobUrls.get(src) : src;
  if (!url) {
   const bin = atob(src.slice(src.indexOf(',') + 1)), buf = new Uint8Array(bin.length);
   for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
   url = URL.createObjectURL(new Blob([buf], { type: 'video/mp4' }));
   blobUrls.set(src, url);
  }
  const v = document.createElement('video');
  v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true;
  for (const a of ['muted', 'loop', 'autoplay', 'playsinline', 'webkit-playsinline', 'x5-playsinline', 'disablepictureinpicture']) v.setAttribute(a, '');
  v.preload = 'auto';
  v.src = url;
  return v;
 };
 // Enforce true 1:1 native-aspect cover cropping on <video> inside an overflow:hidden box.
 // Uses exact pixel left/top/width/height (ZERO transform dependency) so both Samsung Internet
 // hardware video compositors and CSS transform rules never squash or offset frames.
 const disposeVideo = v => {
  if (!v) return;
  try { v._fitRo?.disconnect(); v._fitRo = null; } catch {}
  try { v.pause?.(); } catch {}
  v.remove();
 };
 const fitCover = (v, box) => {
  if (!v || !box) return;
  const apply = () => {
   if (!v.isConnected || !box.isConnected) { v._fitRo?.disconnect(); v._fitRo = null; return; }
   const vw = v.videoWidth || 0, vh = v.videoHeight || 0;
   const bw = box.clientWidth || 0, bh = box.clientHeight || 0;
   if (!vw || !vh || !bw || !bh) return;
   const vr = vw / vh, br = bw / bh;
   const w = vr > br ? (bh + 2) * vr : (bw + 2);
   const h = vr > br ? (bh + 2) : (bw + 2) / vr;
   v.style.position = 'absolute';
   v.style.inset = 'auto';
   v.style.left = ((bw - w) / 2) + 'px';
   v.style.top = ((bh - h) / 2) + 'px';
   v.style.right = 'auto';
   v.style.bottom = 'auto';
   v.style.transform = 'none';
   v.style.maxWidth = 'none';
   v.style.maxHeight = 'none';
   v.style.width = w + 'px';
   v.style.height = h + 'px';
  };
  v.addEventListener('loadedmetadata', apply);
  v.addEventListener('loadeddata', apply);
  v.addEventListener('resize', apply);
  if (typeof ResizeObserver === 'function') {
   const ro = new ResizeObserver(apply);
   ro.observe(box);
   v._fitRo = ro;
  }
  requestAnimationFrame(apply);
 };
 window.EV_CLIP_VIDEO = videoEl;
 window.EV_FIT_COVER = fitCover;
 window.EV_DISPOSE_VIDEO = disposeVideo;

 function closeZoom() {
  disposeVideo(zoomEl?.querySelector('video'));
  if (zoomEl) zoomEl.hidden = true;
  modal?.classList.remove('zoomOpen');
  if (zoomReturnFocus?.isConnected) zoomReturnFocus.focus({ preventScroll: true });
  zoomReturnFocus = null;
 }
 function ensureZoom() {
  if (zoomEl) return zoomEl;
  zoomEl = document.createElement('div');
  zoomEl.id = 'gdZoom';
  zoomEl.setAttribute('role', 'dialog');
  zoomEl.setAttribute('aria-modal', 'true');
  zoomEl.tabIndex = -1;
  zoomEl.onkeydown = e => {
   if (e.key === 'Tab') { e.preventDefault(); zoomEl.focus(); }
   if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeZoom(); }
  };
  zoomEl.hidden = true;
  zoomEl.innerHTML = '<img alt=""><div class="gdZCap"></div>';
  zoomEl.onclick = closeZoom;
  modal?.append(zoomEl);
  return zoomEl;
 }
 function openZoom(src, cap) {
  if (!src) return;
  const z = ensureZoom();
  z.querySelector('video')?.remove();
  const img = z.querySelector('img');
  img.hidden = isVid(src);
  img.alt = cap || '';
  if (isVid(src)) {
   img.removeAttribute('src');
   const v = videoEl(src);
   v.setAttribute('aria-label', cap || '');
   img.after(v);
   v.play().catch(() => { v.controls = true; });
  } else img.src = src;
  z.querySelector('.gdZCap').textContent = cap || '';
  modal?.classList.add('zoomOpen');
  if (z.hidden) zoomReturnFocus = document.activeElement;
  z.setAttribute('aria-label', cap || (document.documentElement.lang === 'ko' ? '확대 보기' : 'Zoom'));
  z.hidden = false;
  z.focus({ preventScroll: true });
 }

 const clearHeaderTabs = () => { modal?.querySelector(':scope > .spread .gdTabs')?.remove(); };

 // Clean full-bleed media card with ZERO CLIP badge and hover-only zoom hint
 const mediaCard = (key, title, sub, opts = {}) => {
  const src = mediaOf(key);
  const animK = mediaOf(key + '_anim') ? key + '_anim' : '';
  const cls = 'gdMedia' + (opts.split ? ' split' : opts.wide ? ' wide' : '');
  const shot = src
   ? '<button type="button" class="gdShot" data-gz="' + (animK || key) + '" data-gzc="' + esc(title) + '" aria-label="' + esc(langOf() === 'ko' ? title + ' 확대' : 'Zoom ' + title) + '">' +
      '<img decoding="async" src="' + src + '"' + (animK ? ' data-still-k="' + esc(key) + '" data-anim-k="' + esc(animK) + '"' : '') + ' alt="' + esc(title) + '">' +
      '<span class="gdZoomHint" aria-hidden="true">' + ZOOM_ICO + '</span>' +
     '</button>'
   : '';
  return '<div class="' + cls + '">' + shot + '<div class="gdCap"><b>' + esc(title) + '</b><span>' + sub + '</span>' + (opts.extra || '') + '</div></div>';
 };

 // ==================== VISUAL GUIDE (CATALOG-NATIVE) ====================
 let curGuideTab = 'drive', pendingPrinLab = null;
 function renderGuideTab(k) {
  curGuideTab = k;
  releaseClips();
  window.EV_PRINCIPLES?.dispose?.();
  const g = getGuideCopy();
  const touch = isTouchLayout();
  const hdrTabs = modal?.querySelector(':scope > .spread .gdTabs');
  if (hdrTabs) {
   for (const b of hdrTabs.querySelectorAll('button')) {
    const on = b.dataset.gt === k;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
   }
  }
  const pane = $('body')?.querySelector('.gdPane');
  if (!pane) return;

  if (k === 'prin') {
   pane.innerHTML = '';
   const lang = typeof EV_I18N === 'object' && EV_I18N?.getLang ? EV_I18N.getLang() : 'en';
   const initLab = pendingPrinLab;
   pendingPrinLab = null;
   window.EV_PRINCIPLES?.mount?.(pane, lang, {
    initialLab: initLab,
    onCloseModal: () => modal?.close?.(),
    onReopenLab: id => openGuide('prin', id)
   });
   return;
  }

  if (k === 'drive') {
   const keyBadges = [keyText(keys.breaker), keyText(keys.start), keyText(keys.brake) + '+' + keyText(keys.D), keyText(keys.accelerator)];
   const hasLightsClip = !!mediaOf('lights_clip');
   pane.innerHTML =
    '<div class="gdRail">' +
     g.steps.map((s, i) =>
      '<div class="gdStep"><div class="gdStepTop"><span class="gdNum">0' + esc(s[0]) + '</span>' +
      (touch ? '' : '<span class="gdKbd">' + esc(keyBadges[i]) + '</span>') +
      '</div><strong>' + esc(s[1]) + '</strong><span>' + esc(s[2]) + '</span></div>'
     ).join('') +
    '</div>' +
    '<div class="gdMediaGrid">' +
     (hasLightsClip
      ? mediaCard('drive_clip', g.driveClipTitle, g.driveClipSub) +
        mediaCard('lights_clip', g.lightsTitle, g.lightsBody)
      : mediaCard('drive_clip', g.driveClipTitle, g.driveClipSub, { split: true })) +
    '</div>' +
    '<div class="gdNotes">' +
     '<div class="gdNote"><h4>' + esc(g.fineTitle) + '<small>' + esc(g.fineMeta) + '</small></h4><p>' + g.fineBody + '</p></div>' +
     '<div class="gdNote"><h4>' + esc(g.specsCardTitle) + '</h4><p>' + g.specsCardBody + '</p></div>' +
     (hasLightsClip ? '' : '<div class="gdNote"><h4>' + esc(g.lightsTitle) + '<small>' + esc(g.lightsMeta) + '</small></h4><p>' + g.lightsBody + '</p></div>') +
    '</div>' +
    '<p class="gdFoot">' + esc(g.foot) + '</p>';
  } else if (k === 'wire') {
   const hasMoveClip = !!mediaOf('move_clip');
   const hasShortClip = !!mediaOf('fault_tb2');
   const hasHallClip = !!mediaOf('hall_wiring_clip');
   pane.innerHTML =
    '<div class="gdMediaGrid">' +
     mediaCard('wiring_clip', g.wireClipTitle, g.wireClipSub) +
     mediaCard('fuse_clip', g.fuseClipTitle, g.fuseClipSub) +
     (hasShortClip ? mediaCard('fault_tb2', g.protTitle, g.protBody) : '') +
     (hasMoveClip ? mediaCard('move_clip', g.toolsTitle, g.toolsBody, { split: !hasShortClip && !hasHallClip }) : '') +
     (hasHallClip ? mediaCard('hall_wiring_clip', g.hallTitle, g.hallBody, { split: true }) : '') +
    '</div>' +
    (hasShortClip && hasMoveClip && hasHallClip ? '' :
     '<div class="gdNotes single">' +
      (!hasShortClip ? '<div class="gdNote"><h4>' + esc(g.protTitle) + '</h4><p>' + g.protBody + '</p></div>' : '') +
      (!hasMoveClip ? '<div class="gdNote"><h4>' + esc(g.toolsTitle) + '</h4><p>' + g.toolsBody + '</p></div>' : '') +
      (!hasHallClip ? '<div class="gdNote"><h4>' + esc(g.hallTitle) + '</h4><p>' + g.hallBody + '</p></div>' : '') +
     '</div>');
  } else if (k === 'mon') {
   const prioHtml = '<div class="gdPrio">' +
    '<span class="p4">' + esc(g.prio[0]) + '</span><i>›</i>' +
    '<span class="p3">' + esc(g.prio[1]) + '</span><i>›</i>' +
    '<span>' + esc(g.prio[2]) + '</span><i>›</i>' +
    '<span>' + esc(g.prio[3]) + '</span></div>';
   pane.innerHTML =
    '<div class="gdMediaGrid">' +
     mediaCard('closeup_shot', g.closeupTitle, g.closeupSub, { split: true, extra: prioHtml }) +
     mediaCard('plc_shot', g.plcTitle, g.plcSub) +
     mediaCard('catalog_shot', g.catTitle, g.catSub) +
    '</div>' +
    '<div class="gdNotes single"><div class="gdNote"><h4>' + esc(g.locTitle) + '</h4><p>' + g.locBody + '</p></div></div>';
  } else {
   if (!touch) {
    const kRows = [
     [tr('Breaker'), keyText(keys.breaker)],
     ['START', keyText(keys.start)],
     [tr('Brake'), keyText(keys.brake)],
     ['D / N / R', keyText(keys.D) + ' / ' + keyText(keys.N) + ' / ' + keyText(keys.R)],
     [tr('Throttle'), keyText(keys.accelerator) + ' + ' + keyText(keys.pedalUp) + '/' + keyText(keys.pedalDown)],
     [tr('Headlights') + ' / ' + tr('Hazard'), keyText(keys.light) + ' / ' + keyText(keys.hazard)],
     [tr('Turn'), keyText(keys.left) + ' / ' + keyText(keys.center) + ' / ' + keyText(keys.right)],
     [tr('Overview') + ' / ' + tr('Views'), '0 / 1–5']
    ];
    pane.innerHTML =
     '<div class="gdNote"><h4>' + esc(g.mouseTitle) + '</h4><div class="gdDiag">' + MOUSE_SVG + '<p>' + g.mouseBody + '</p></div></div>' +
     '<div class="gdNotes single"><div class="gdNote"><h4>' + esc(g.keysTitle) + '</h4>' +
      '<div class="gdKeyGrid">' + kRows.map(([n, k2]) => '<div class="gdKeyRow"><span>' + esc(n) + '</span><span class="gdKbd">' + esc(k2) + '</span></div>').join('') + '</div>' +
      '<button type="button" class="gdLinkBtn" id="gdCustKeys">' + esc(g.keysCustom) + '</button>' +
     '</div></div>';
    $('gdCustKeys')?.addEventListener('click', () => { releaseClips(); clearHeaderTabs(); modal?.classList.remove('guideModal'); if (typeof keyDialog === 'function') keyDialog(); });
   } else {
    pane.innerHTML =
     '<div class="gdNote"><h4>' + esc(g.touchTitle) + '</h4><div class="gdDiag">' + TOUCH_SVG + '<p>' + g.touchBody + '</p></div></div>' +
     '<div class="gdMediaGrid">' +
      mediaCard('mob_land_shot', g.mobLandTitle, g.mobLandSub, { wide: true }) +
     '</div>' +
     '<div class="gdNotes single"><div class="gdNote"><h4>' + esc(g.mobPillsTitle) + '</h4><p>' + g.mobPillsBody + '</p></div></div>';
   }
  }

  bindHoverClips(pane);
  for (const btn of pane.querySelectorAll('[data-gz]')) {
   btn.onclick = () => openZoom(mediaOf(btn.dataset.gz), btn.dataset.gzc);
  }
 }

 function openGuide(tab = 'drive', labId = null) {
  const g = getGuideCopy();
  pendingPrinLab = tab === 'prin' ? labId : null;
  clearHeaderTabs();
  modal?.classList.remove('settingsModal', 'catalogModal', 'terminalModal');
  modal?.classList.add('guideModal');
  dialog(g.title, '<div class="gdPane"></div>');
  const spread = modal?.querySelector(':scope > .spread');
  const closeBtn = spread?.querySelector(':scope > button');
  if (spread && closeBtn) {
   const nav = document.createElement('div');
   nav.className = 'gdTabs';
   nav.setAttribute('role', 'tablist');
   nav.innerHTML = ['drive', 'wire', 'mon', 'ctrl', 'prin'].map(k => '<button type="button" role="tab" data-gt="' + k + '">' + esc(g.tabs[k] || k) + '</button>').join('');
   spread.insertBefore(nav, closeBtn);
   for (const b of nav.querySelectorAll('button')) b.onclick = () => renderGuideTab(b.dataset.gt);
  }
  renderGuideTab(tab);
 }

 // ==================== RIGHT SLIDE-OVER 5-TAB SETTINGS DRAWER ====================
 // Each audio mixer channel pairs with its photorealistic studio render from GALLERY or GUIDE_MEDIA
 const MIX_CHANNELS = [
  ['motor',     'chMotor',     'descMotor',     'gal:Brushless DC motor'],
  ['breaker',   'chBreaker',   'descBreaker',   'gal:Circuit breaker'],
  ['contactor', 'chContactor', 'descContactor', 'gal:Contactor'],
  ['relays',    'chRelays',    'descRelays',    'gal:Relay terminal'],
  ['flasher',   'chFlasher',   'descFlasher',   'gal:Flasher relay'],
  ['switches',  'chSwitches',  'descSwitches',  'gal:Pushbutton switch'],
  ['pedals',    'chPedals',    'descPedals',    'gal:Accelerator pedal'],
  ['wiring',    'chWiring',    'descWiring',    'gal:XT90 connector pair'],
  ['faults',    'chFaults',    'descFaults',    'gal:ANL fuse']
 ];
 const audioThumbSrc = ref => {
  if (!ref) return '';
  if (ref.startsWith('gal:') && typeof GALLERY !== 'undefined' && Array.isArray(GALLERY)) {
   const name = ref.slice(4);
   const hit = GALLERY.find(x => Array.isArray(x) && x[1] === name);
   if (hit && hit[2]) return 'data:image/webp;base64,' + hit[2];
  }
  if (ref.startsWith('gm:')) return mediaOf(ref.slice(3)) || '';
  return '';
 };
 const lastNonZero = {};
 const PLAY_SVG = '<svg class="auPlayIco" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.8 8Z"/></svg><span class="auEq" aria-hidden="true"><i></i><i></i><i></i></span>';

 // Every EV_AUDIO call is defensive: newer engine methods are used when present.
 const audio = () => (typeof EV_AUDIO === 'object' && EV_AUDIO ? EV_AUDIO : null);
 const levelOf = ch => Math.round((audio()?.get?.()?.[ch] ?? 1) * 100);
 const soundOn = () => {
  const v = audio()?.isSoundOn?.();
  return typeof v === 'boolean' ? v : typeof sound !== 'undefined' ? !!sound : true;
 };
 const setSoundOn = on => {
  if (audio()?.setSound) audio().setSound(on);
  else if (soundOn() !== on) $('sound')?.click();
 };
 const toggleChMute = ch => {
  if (audio()?.toggleMute) {
   const v = audio().toggleMute(ch);
   return typeof v === 'number' ? Math.round(v * 100) : levelOf(ch);
  }
  const cur = levelOf(ch);
  if (cur > 0) lastNonZero[ch] = cur;
  const next = cur > 0 ? 0 : lastNonZero[ch] || 100;
  audio()?.set?.(ch, next / 100);
  return next;
 };

 let auRelease = null;
 const stopAudioUi = () => { auRelease?.(); auRelease = null; };

 function renderAudio(pane, s) {
  const off = !soundOn();
  const timers = {};
  const chName = ch => ch === 'master' ? s.masterTitle : s[MIX_CHANNELS.find(c => c[0] === ch)[1]];
  const muteHtml = ch => {
   const muted = levelOf(ch) === 0, lbl = muted ? s.unmuteCh : s.muteCh;
   return '<button type="button" class="auBtn auMute" aria-pressed="' + String(muted) + '" aria-label="' + esc(chName(ch) + ' ' + lbl) + '" title="' + esc(lbl) + '">' + (muted ? SPK_OFF : SPK_ON) + '</button>';
  };
  const rangeHtml = ch => {
   const pct = levelOf(ch);
   return '<input type="range" class="auRange" min="0" max="100" step="1" value="' + pct + '" style="--pct:' + pct + '%" aria-label="' + esc(chName(ch)) + '">';
  };
  const cardCls = (base, ch) => base + (levelOf(ch) === 0 ? ' muted' : '');

  pane.innerHTML =
   '<div class="auRoot' + (off ? ' off' : '') + '">' +
    '<div class="stSecLbl">' + esc(s.secMaster) + '</div>' +
    '<section class="' + cardCls('auHero', 'master') + '" data-ch="master">' +
     '<div class="auHeroHead">' +
      '<b>' + esc(s.soundTitle) + '</b>' +
      '<span class="auStatus" role="status"><i></i><span></span></span>' +
      '<button type="button" class="stTog" id="stSound" aria-pressed="' + String(!off) + '" aria-label="' + esc(s.soundTitle) + '"></button>' +
     '</div>' +
     '<div class="auHeroVol">' +
      '<div class="auHeroLbl"><span>' + esc(s.masterTitle) + '</span><output>' + levelOf('master') + '%</output></div>' +
      '<div class="auHeroRow">' + muteHtml('master') + rangeHtml('master') +
       '<button type="button" class="auBtn auPlay auTest" aria-label="' + esc(s.testAudio + ' — ' + s.masterTitle) + '">' + PLAY_SVG + '<span>' + esc(s.testAudio) + '</span></button>' +
      '</div>' +
     '</div>' +
     '<div class="auHaptic stMobOnly"><span>' + esc(s.hapticsTitle) + '</span>' +
      '<button type="button" class="stTog" id="stHaptics" aria-pressed="' + String(!!prefs.haptics) + '" aria-label="' + esc(s.hapticsTitle) + '"></button>' +
     '</div>' +
    '</section>' +
    '<div class="auBanner"' + (off ? '' : ' hidden') + '><p>' + esc(s.offBanner) + '</p><button type="button" id="stTurnOn">' + esc(s.turnOn) + '</button></div>' +
    '<div class="stSecLbl"><span>' + esc(s.secMixer) + '</span><button type="button" class="stTextBtn" id="stMixReset">' + esc(s.mixerReset) + '</button></div>' +
    '<div class="auMixer">' +
     MIX_CHANNELS.map(([ch, name, desc, thumbRef]) => {
      const src = audioThumbSrc(thumbRef);
      const isLive = thumbRef.startsWith('gm:');
      return '<div class="' + cardCls('auCh', ch) + '" data-ch="' + ch + '">' +
       '<span class="auThumb' + (isLive ? ' auThumbCover' : '') + '">' + (src ? '<img src="' + src + '" alt="' + esc(s[name]) + '" decoding="async">' : '') + '</span>' +
       '<div class="auTxt"><b>' + esc(s[name]) + '</b><small>' + esc(s[desc]) + '</small></div>' +
       muteHtml(ch) +
       '<button type="button" class="auBtn auPlay" aria-label="' + esc(s.testAudio + ' — ' + s[name]) + '" title="' + esc(s.testAudio) + '">' + PLAY_SVG + '</button>' +
       rangeHtml(ch) +
       '<output>' + levelOf(ch) + '%</output>' +
      '</div>';
     }).join('') +
    '</div>' +
   '</div>';

  const root = pane.querySelector('.auRoot');
  const cardOf = ch => root.querySelector('[data-ch="' + ch + '"]');

  const syncCard = (ch, pct = levelOf(ch)) => {
   const card = cardOf(ch);
   if (!card) return;
   const muted = pct === 0;
   card.classList.toggle('muted', muted);
   const btn = card.querySelector('.auMute');
   if (btn.getAttribute('aria-pressed') !== String(muted)) {
    const lbl = muted ? s.unmuteCh : s.muteCh;
    btn.setAttribute('aria-pressed', String(muted));
    btn.setAttribute('aria-label', chName(ch) + ' ' + lbl);
    btn.title = lbl;
    btn.innerHTML = muted ? SPK_OFF : SPK_ON;
   }
   const rng = card.querySelector('.auRange');
   if (+rng.value !== pct) rng.value = pct;
   rng.style.setProperty('--pct', pct + '%');
   card.querySelector('output').textContent = pct + '%';
  };
  const syncPower = () => {
   const on = soundOn();
   root.classList.toggle('off', !on);
   $('stSound').setAttribute('aria-pressed', String(on));
   root.querySelector('.auStatus span').textContent = on ? s.statusOn : s.statusOff;
   root.querySelector('.auBanner').hidden = on;
  };

  const unlight = ch => { clearTimeout(timers[ch]); cardOf(ch)?.classList.remove('playing'); };
  const light = (ch, ms) => {
   const card = cardOf(ch);
   if (!card) return;
   clearTimeout(timers[ch]);
   card.classList.add('playing');
   timers[ch] = setTimeout(() => unlight(ch), Math.max(220, Math.min(6000, +ms || 600)));
  };
  const unsub = audio()?.onPlay?.((ch, ms) => {
   if (!soundOn() || levelOf(ch) === 0) return;
   light(ch, ms);
  });

  const preview = (ch, fromSlider = false) => {
   if (!soundOn() || levelOf(ch) === 0 || levelOf('master') === 0) return;
   audio()?.preview?.(ch, { fromSlider });
   // Without onPlay the engine cannot report playback, so show a short cue on an explicit press.
   if (!unsub && !fromSlider) light(ch, ch === 'motor' ? 900 : 500);
  };

  const audition = ch => {
   if (!soundOn()) setSoundOn(true);
   if (levelOf('master') === 0) syncCard('master', toggleChMute('master'));
   if (ch !== 'master' && levelOf(ch) === 0) syncCard(ch, toggleChMute(ch));
   syncPower();
   preview(ch);
  };

  for (const card of root.querySelectorAll('[data-ch]')) {
   const ch = card.dataset.ch;
   const rng = card.querySelector('.auRange');
   let lastAt = 0, lastVal = -1, startVal = levelOf(ch);
   const audible = () => {
    const pct = +rng.value, now = performance.now();
    if (pct === 0 || (pct === lastVal && now - lastAt < 500)) return;
    lastAt = now; lastVal = pct;
    preview(ch, true);
   };
   rng.addEventListener('input', () => {
    const pct = +rng.value;
    audio()?.set?.(ch, pct / 100);
    syncCard(ch, pct);
    if (performance.now() - lastAt > 420) audible();
   });
   rng.addEventListener('change', () => {
    // Dragged all the way down: unmuting returns to where the drag began.
    if (+rng.value === 0) { if (startVal > 0) lastNonZero[ch] = startVal; unlight(ch); }
    else { startVal = +rng.value; if (performance.now() - lastAt > 180) audible(); }
   });
   card.querySelector('.auMute').addEventListener('click', () => {
    const next = toggleChMute(ch);
    syncCard(ch, next);
    if (next > 0) preview(ch);
    else unlight(ch);
   });
   const resetSlider = () => {
    audio()?.set?.(ch, 1);
    delete lastNonZero[ch];
    syncCard(ch, 100);
    preview(ch);
   };
   rng.addEventListener('dblclick', resetSlider);
   const outEl = card.querySelector('output');
   if (outEl) {
    outEl.classList.add('stValReset');
    outEl.title = resetTip('100%');
    outEl.addEventListener('click', resetSlider);
   }
   card.querySelector('.auPlay').addEventListener('click', () => audition(ch));
  }

  const powerTo = on => {
   setSoundOn(on);
   syncPower();
   if (on) preview('master');
   else for (const c of root.querySelectorAll('[data-ch]')) unlight(c.dataset.ch);
  };
  $('stSound').addEventListener('click', () => powerTo(!soundOn()));
  $('stTurnOn').addEventListener('click', () => { powerTo(true); $('stSound').focus(); });
  $('stHaptics').addEventListener('click', () => {
   prefs.haptics = !prefs.haptics;
   LS.set('evHaptics', prefs.haptics ? '1' : '0');
   $('stHaptics').setAttribute('aria-pressed', String(prefs.haptics));
   if (prefs.haptics) audio()?.haptic?.(12);
  });
  $('stMixReset').addEventListener('click', () => {
   audio()?.reset?.();
   for (const k of Object.keys(lastNonZero)) delete lastNonZero[k];
   for (const c of root.querySelectorAll('[data-ch]')) syncCard(c.dataset.ch, 100);
   preview('master');
  });
  syncPower();

  auRelease = () => {
   if (typeof unsub === 'function') unsub();
   for (const id of Object.values(timers)) clearTimeout(id);
  };
 }

 const seg = (id, opts, cur) =>
  '<div class="stSeg" id="' + id + '">' +
   opts.map(([v, lbl]) => '<button type="button" data-v="' + esc(String(v)) + '" class="' + (String(cur) === String(v) ? 'on' : '') + '">' + esc(lbl) + '</button>').join('') +
  '</div>';

 // Detailed engineering telemetry charts & schematic flow sketches (zero neon green, adapts to Dark & Light)
 const thrCurveSvg = (exp, tag) => {
  const x0 = 16, y0 = 56, w = 88, h = 42;
  let line = '', area = `M${x0} ${y0}`;
  const response = t => Math.pow(Math.max(0, (t - 0.04) / 0.96), exp);
  for (let i = 0; i <= 50; i++) {
   const t = i / 50, y = response(t);
   const px = (x0 + t * w).toFixed(1), py = (y0 - y * h).toFixed(1);
   line += (i ? 'L' : 'M') + px + ' ' + py;
   area += 'L' + px + ' ' + py;
  }
  area += `L${x0 + w} ${y0}Z`;
  const midX = (x0 + 0.5 * w).toFixed(1), midY = (y0 - response(0.5) * h).toFixed(1);
  const midPct = Math.round(response(0.5) * 100);
  return '<svg viewBox="0 0 114 70" fill="none" aria-hidden="true">' +
   // Subtle 25/50/75% engineering grid
   '<path d="M16 45.5h88M16 35h88M16 24.5h88M38 14v42M60 14v42M82 14v42" stroke="currentColor" stroke-opacity=".11" stroke-width=".75"/>' +
   // Axes
   '<path d="M16 12v44h90" stroke="currentColor" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/>' +
   // Linear baseline reference
   '<path d="M16 56H19.52L104 14" stroke="currentColor" stroke-opacity=".18" stroke-width="1" stroke-dasharray="2.5 2.5"/>' +
   // Shaded response area under curve
   '<path d="' + area + '" fill="currentColor" fill-opacity=".10"/>' +
   // Main response curve
   '<path class="svCurve" d="' + line + '" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
   // 50% pedal reference crosshair + readout dot
   '<path d="M' + midX + ' 56V' + midY + 'H16" stroke="currentColor" stroke-opacity=".22" stroke-width=".8" stroke-dasharray="2 2"/>' +
   '<circle class="svPulse" cx="' + midX + '" cy="' + midY + '" r="2.6" fill="currentColor"/>' +
   '<text x="14" y="16" text-anchor="end" font-size="6.2" fill="currentColor" fill-opacity=".55" font-family="ui-monospace,monospace">100</text>' +
   '<text x="14" y="58" text-anchor="end" font-size="6.2" fill="currentColor" fill-opacity=".55" font-family="ui-monospace,monospace">0</text>' +
   '<text x="60" y="66" text-anchor="middle" font-size="6.2" fill="currentColor" fill-opacity=".55" font-family="ui-monospace,monospace">50%→' + midPct + '%</text>' +
   '<text x="104" y="66" text-anchor="end" font-size="6.2" fill="currentColor" fill-opacity=".48" font-family="ui-monospace,monospace">IN</text>' +
   '<text x="19" y="18" text-anchor="start" font-size="6.2" font-weight="700" fill="currentColor" fill-opacity=".55" font-family="ui-monospace,monospace">RPM</text>' +
  '</svg>';
 };
 // Shaft speed after lift-off from 5000 rpm, no load: drag plus the regen torque of each mode.
 // Same model as plc_engine.js (rotorInertia 0.00018); it stops at 0.69 s, 0.22 s and 0.19 s.
 const regenCurveSvg = (torque, stop) => {
  const x0 = 16, y0 = 56, w = 88, h = 42, Tmax = 1;
  const k = (torque + 0.056) / 0.22;
  const at = sec => Math.max(0, (1 + k) * Math.exp(-sec / 0.428) - k);
  const X = sec => (x0 + sec / Tmax * w).toFixed(1), Y = v => (y0 - v * h).toFixed(1);
  let line = '';
  for (let i = 0; i <= 48; i++) line += (i ? 'L' : 'M') + X(i / 48 * Tmax) + ' ' + Y(at(i / 48 * Tmax));
  const label = (x, y, anchor, text, more = '') =>
   '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '" font-size="6.2"' + more + ' fill="currentColor" fill-opacity=".55" font-family="ui-monospace,monospace">' + text + '</text>';
  return '<svg viewBox="0 0 114 70" fill="none" aria-hidden="true">' +
   '<path d="M16 45.5h88M16 35h88M16 24.5h88M60 14v42M104 14v42" stroke="currentColor" stroke-opacity=".11" stroke-width=".75"/>' +
   '<path d="M16 12v44h90" stroke="currentColor" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/>' +
   '<path d="M16 56' + line.replace('M', 'L') + 'L104 56Z" fill="currentColor" fill-opacity=".10"/>' +
   '<path class="svCurve" d="' + line + '" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
   '<path d="M60 56V' + Y(at(0.5)) + '" stroke="currentColor" stroke-opacity=".24" stroke-width=".8" stroke-dasharray="2 2"/>' +
   '<circle class="svPulse" cx="60" cy="' + Y(at(0.5)) + '" r="2.6" fill="currentColor"/>' +
   label(14, 16, 'end', '100') + label(14, 58, 'end', '0') +
   (stop > Tmax ? label(106, 66, 'end', '→' + stop + 's') : label(X(stop), 66, 'middle', stop + 's')) +
   label(103, 20, 'end', 'RPM', ' font-weight="700"') +
  '</svg>';
 };
 const brakeActSvg = mode => {
  const isMc = mode === 'mc';
  return '<svg viewBox="0 0 144 62" fill="none" aria-hidden="true">' +
   // Left node: BRK
   '<rect x="7" y="19" width="28" height="22" rx="4" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-opacity=".55" stroke-width="1.2"/>' +
   '<text x="21" y="32.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" font-family="ui-monospace,monospace">BRK</text>' +
   // Arrow to middle
   '<path d="M35 30h14" stroke="currentColor" stroke-opacity=".6" stroke-width="1.3"/>' +
   (isMc
    // Open contact symbol -> coasting motor
    ? '<rect x="50" y="16" width="42" height="28" rx="4.5" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-width="1.3"/>' +
      '<path d="M58 30h8m10 0h8M66 30l8-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
      '<text x="71" y="40.5" text-anchor="middle" font-size="6.2" font-weight="700" fill="currentColor" fill-opacity=".75" font-family="ui-monospace,monospace">MC OPEN</text>' +
      '<path d="M92 30h15" stroke="currentColor" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="2.5 2"/>' +
      '<rect x="108" y="19" width="29" height="22" rx="4" fill="currentColor" fill-opacity=".05" stroke="currentColor" stroke-opacity=".35" stroke-width="1.1"/>' +
      '<text x="122.5" y="32.5" text-anchor="middle" font-size="6.6" fill="currentColor" fill-opacity=".6" font-family="ui-monospace,monospace">COAST</text>'
    // Closed MC + controller regen loop
    : '<rect x="50" y="16" width="44" height="28" rx="4.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.4"/>' +
      '<text x="72" y="28.5" text-anchor="middle" font-size="6.8" font-weight="700" fill="currentColor" font-family="ui-monospace,monospace">CTRL</text>' +
      '<text x="72" y="38.5" text-anchor="middle" font-size="6.2" fill="currentColor" fill-opacity=".8" font-family="ui-monospace,monospace">REGEN</text>' +
      '<path d="M94 27h14M108 33H94" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M105 24.5l3 2.5-3 2.5M97 30.5l-3 2.5 3 2.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="109" y="19" width="28" height="22" rx="4" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-opacity=".65" stroke-width="1.2"/>' +
      '<text x="123" y="32.5" text-anchor="middle" font-size="6.8" font-weight="700" fill="currentColor" font-family="ui-monospace,monospace">BLDC</text>') +
  '</svg>';
 };
 const pipSketchSvg = mode =>
  '<svg viewBox="0 0 96 60" fill="none" aria-hidden="true">' +
   '<rect x="7" y="7" width="82" height="46" rx="5" stroke="currentColor" stroke-opacity=".28" stroke-width="1.2"/>' +
   '<rect x="14" y="15" width="38" height="30" rx="2" fill="currentColor" fill-opacity=".10"/>' +
   (mode === 'off'
    ? '<path d="M62 24l12 12M74 24L62 36" stroke="currentColor" stroke-opacity=".42" stroke-width="1.6" stroke-linecap="round"/>'
    : '<rect x="57" y="13" width="26" height="19" rx="3" fill="currentColor" fill-opacity="' + (mode === 'open' ? '.28' : '.16') + '" stroke="currentColor" stroke-width="1.5"' + (mode === 'auto' ? ' stroke-dasharray="3 2"' : '') + '/>' +
      (mode === 'open' ? '<circle cx="79" cy="17" r="2" fill="currentColor"/>' : '<path d="M64 23l3 3 6-6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>')) +
  '</svg>';
 const hudSketchSvg = mode =>
  '<svg viewBox="0 0 96 60" fill="none" aria-hidden="true">' +
   '<rect x="7" y="7" width="82" height="46" rx="5" stroke="currentColor" stroke-opacity=".28" stroke-width="1.2"/>' +
   (mode === 'expanded'
    ? '<rect x="51" y="12" width="33" height="22" rx="3.5" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.4"/><path d="M56 18h14M56 24h23M56 29h17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    : mode === 'compact'
     ? '<rect x="59" y="12" width="25" height="11" rx="3.5" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.4"/><path d="M64 17.5h15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
     : '<path d="M64 17l10 10M74 17L64 27" stroke="currentColor" stroke-opacity=".42" stroke-width="1.6" stroke-linecap="round"/>') +
  '</svg>';
 const labelSketchSvg = mode => {
  const tags = mode === 'minimal'
   ? [[16,18,18],[56,36,20]]
   : mode === 'auto'
    ? [[14,15,18],[54,15,20],[18,37,22],[56,37,18]]
    : [[12,12,18],[36,12,18],[60,12,20],[14,27,20],[40,27,18],[64,27,18],[16,41,20],[44,41,22]];
  return '<svg viewBox="0 0 96 60" fill="none" aria-hidden="true">' +
   '<rect x="7" y="7" width="82" height="46" rx="5" stroke="currentColor" stroke-opacity=".26" stroke-width="1.2"/>' +
   tags.map(([x, y, w]) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="7" rx="2" fill="currentColor" fill-opacity="' + (mode === 'all' ? '.30' : '.24') + '" stroke="currentColor" stroke-width="1"/>').join('') +
  '</svg>';
 };
 const glideSvg = mode => {
  const path = mode === 'smooth'
   ? 'M16 44C32 44 40 16 80 16'
   : mode === 'fast'
    ? 'M16 44C22 44 26 16 80 16'
    : 'M16 44H42V16H80';
  const cls = mode === 'smooth' ? 'svDotSmooth' : mode === 'fast' ? 'svDotFast' : 'svDotInst';
  return '<svg viewBox="0 0 96 60" fill="none" aria-hidden="true">' +
   '<path d="M16 14v32h66" stroke="currentColor" stroke-opacity=".25" stroke-width="1" stroke-linecap="round"/>' +
   '<path d="M16 44h66" stroke="currentColor" stroke-opacity=".12" stroke-width="1" stroke-dasharray="2 2"/>' +
   '<path class="svCurve" d="' + path + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
   '<circle class="' + cls + '" cx="24" cy="44" r="3.4" fill="currentColor"/>' +
  '</svg>';
 };
 const dragSvg = mode => mode === 'pan'
  ? '<svg viewBox="0 0 120 60" fill="none" aria-hidden="true">' +
     '<rect x="28" y="10" width="64" height="40" rx="5" stroke="currentColor" stroke-opacity=".22" stroke-width="1.2" stroke-dasharray="3 2.5"/>' +
     '<g class="svPanMove"><path d="M60 18v24M48 30h24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
     '<path d="M56 22l4-4 4 4M56 38l4 4 4-4M52 26l-4 4 4 4M68 26l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g>' +
    '</svg>'
  : '<svg viewBox="0 0 120 60" fill="none" aria-hidden="true">' +
     '<ellipse cx="60" cy="30" rx="28" ry="11" stroke="currentColor" stroke-opacity=".38" stroke-width="1.4" stroke-dasharray="3 2.5"/>' +
     '<circle cx="60" cy="30" r="14" stroke="currentColor" stroke-opacity=".26" stroke-width="1.2"/>' +
     '<g class="svOrbitSpin"><ellipse cx="60" cy="30" rx="14" ry="22" transform="rotate(-24 60 30)" stroke="currentColor" stroke-width="1.5"/>' +
     '<circle cx="85" cy="27" r="3.2" fill="currentColor"/></g>' +
    '</svg>';
 const visCards = (id, cols, items, cur) =>
  '<div class="stVisGrid cols' + cols + '" id="' + id + '">' +
   items.map(([v, lbl, vis]) =>
    '<button type="button" class="stVisBtn' + (String(cur) === String(v) ? ' on' : '') + '" data-v="' + esc(String(v)) + '">' +
     '<span class="stVisImg">' + vis + '</span><span>' + esc(lbl) + '</span>' +
    '</button>'
   ).join('') +
  '</div>';
 const photoTag = (k, alt) => {
  const src = mediaOf(k);
  if (!src) return '';
  const animK = mediaOf(k + '_anim') ? k + '_anim' : '';
  return '<img decoding="async" src="' + src + '"' + (animK ? ' data-still-k="' + esc(k) + '" data-anim-k="' + esc(animK) + '"' : '') + ' alt="' + esc(alt) + '">';
 };
 // Touch screens play clips as they scroll into view; only one page is watched at a time
 let clipObs = null, clipPane = null;
 const releaseClips = () => {
  clipObs?.disconnect();
  clipObs = null;
  if (clipPane) {
   for (const v of clipPane.querySelectorAll('video.stAnim')) { clearTimeout(v._t); disposeVideo(v); }
   for (const im of clipPane.querySelectorAll('img.stAnim')) { clearTimeout(im._t); im.remove(); }
   clipPane = null;
  }
 };
 function bindHoverClips(pane) {
  if (!pane) return;
  releaseClips();
  clipPane = pane;
  // The clip is a second image faded over the still, so entering and leaving never cuts.
  const play = card => {
   const img = card?.querySelector?.('img[data-anim-k]');
   if (!img || card.disabled) return;
   const a = mediaOf(img.dataset.animK);
   if (!a) return;
   card.classList.add('is-playing');
   let clip = img.parentNode.querySelector(':scope > .stAnim');
   if (!clip) {
    if (isVid(a)) clip = videoEl(a);
    else { clip = new Image(); clip.alt = ''; clip.src = a; }
    clip.className = 'stAnim';
    clip.setAttribute('aria-hidden', 'true');
    img.after(clip);
    if (clip.tagName === 'VIDEO' && !document.documentElement.classList.contains('mLand')) fitCover(clip, img.parentNode);
   }
   clearTimeout(clip._t);
   const host = img.parentNode;
   const clearWait = () => host?.classList.remove('evMediaWait');
   const show = () => {
    clearWait();
    if (!card.classList.contains('is-playing')) return;
    void clip.offsetWidth;
    clip.classList.add('show');
   };
   // Autoplay refused (low power mode, in-app browser policy): the still stays.
   if (clip.tagName === 'VIDEO') {
    if (clip.readyState < 2) host?.classList.add('evMediaWait');
    clip.addEventListener('playing', clearWait, { once: true });
    clip.addEventListener('canplay', clearWait, { once: true });
    clip.addEventListener('error', clearWait, { once: true });
    clip.play().then(show, () => { clearWait(); disposeVideo(clip); card.classList.remove('is-playing'); });
   } else if (clip.decode) clip.decode().then(show, show);
   else show();
  };
  const stop = card => {
   card?.classList.remove('is-playing');
   card?.querySelector('.evMediaWait')?.classList.remove('evMediaWait');
   card?.classList.remove('evMediaWait');
   const clip = card?.querySelector?.('.stAnim');
   if (!clip) return;
   clip.classList.remove('show');
   clearTimeout(clip._t);
   clip._t = setTimeout(() => { if (clip.tagName === 'VIDEO') disposeVideo(clip); else clip.remove(); }, 340);
  };
  for (const img of pane.querySelectorAll('.gdShot img, .stLoadBtn img, .stVisImg img')) {
   const s = img.getAttribute('src') || '';
   if (!s || s.startsWith('data:') || (img.complete && img.naturalWidth > 0)) continue;
   const box = img.closest('.gdShot, .stLoadBtn, .stVisImg');
   if (!box) continue;
   box.classList.add('evMediaWait');
   const done = () => box.classList.remove('evMediaWait');
   img.addEventListener('load', done, { once: true });
   img.addEventListener('error', done, { once: true });
  }
  const isTouchAuto = !!window.matchMedia?.('(hover: none), (pointer: coarse)')?.matches
   || document.documentElement.classList.contains('mobile');
  if (isTouchAuto) {
   pane.onpointerover = pane.onpointerout = pane.onfocusin = pane.onfocusout = pane.onpointermove = null;
   if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
   const all = [...pane.querySelectorAll('.stLoadBtn, .stVisBtn, .gdShot')].filter(c => c.querySelector('img[data-anim-k]'));
   for (const c of all) if (c.disabled) stop(c);
   const cards = all.filter(c => !c.disabled);
   if (typeof IntersectionObserver === 'function' && cards.length) {
    const scrollRoot = pane.closest('#modal.settingsModal #body') || pane.closest('#modal') || null;
    const obs = new IntersectionObserver(entries => {
     for (const en of entries) {
      if (en.isIntersecting) play(en.target);
      else stop(en.target);
     }
    }, { root: scrollRoot, threshold: 0.12 });
    for (const c of cards) obs.observe(c);
    clipObs = obs;
   } else {
    for (const c of cards) play(c);
   }
   return;
  }
  pane.onpointerover = e => {
   const card = e.target.closest?.('.stLoadBtn, .stVisBtn, .gdShot');
   if (card && !card.contains(e.relatedTarget)) play(card);
  };
  pane.onpointerout = e => {
   const card = e.target.closest?.('.stLoadBtn, .stVisBtn, .gdShot');
   if (card && !card.contains(e.relatedTarget)) stop(card);
  };
  pane.onfocusin = e => {
   const card = e.target.closest?.('.stLoadBtn, .stVisBtn, .gdShot');
   if (card) play(card);
  };
  pane.onfocusout = e => {
   const card = e.target.closest?.('.stLoadBtn, .stVisBtn, .gdShot');
   if (card && !card.contains(e.relatedTarget)) stop(card);
  };
  pane.onpointermove = null;
 }
 const angleDialSvg = deg =>
  '<svg class="stAngDial" id="stAngDial" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
   '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-opacity=".28" stroke-width="1.3"/>' +
   '<circle cx="12" cy="12" r="2" fill="currentColor" fill-opacity=".55"/>' +
   '<g id="stAngHand" transform="rotate(' + (deg - 90) + ' 12 12)"><line x1="12" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="20" cy="12" r="2.2" fill="currentColor"/></g>' +
  '</svg>';

 let curSetTab = 'gen', curHwSub = 'shaft', curDispSub = 'light';
 function renderSettingsTab(tab) {
  curSetTab = tab;
  releaseClips();
  stopAudioUi();
  const s = getSetCopy();
  const body = $('body');
  if (!body) return;
  for (const b of body.querySelectorAll('.stTabs button')) {
   const on = b.dataset.st === tab;
   b.classList.toggle('on', on);
   b.setAttribute('aria-selected', String(on));
  }
  const pane = body.querySelector('.stPane');
  if (!pane) return;

  if (tab === 'gen') {
   const lang = langOf();
   const benches = [
    ['gray', s.benchGray, photoTag('bench_gray', s.benchGray)],
    ['dark', s.benchDark, photoTag('bench_dark', s.benchDark)],
    ['esd', s.benchEsd, photoTag('bench_esd', s.benchEsd)],
    ['wood', s.benchWood, photoTag('bench_wood', s.benchWood)],
    ['steel', s.benchSteel, photoTag('bench_steel', s.benchSteel)]
   ];
   const curTier = typeof window._evGetGraphicsState === 'function' ? window._evGetGraphicsState().qualityTier : prefs.qualityTier;
   const qualHints = { low: s.qualDescLow, med: s.qualDescMed, high: s.qualDescHigh, ultra: s.qualDescUltra };
   const propsKey = lvl => {
    const b = ['dark', 'esd', 'wood', 'steel'].includes(prefs.workbench) ? prefs.workbench : 'dark';
    const k = 'props_' + b + '_' + lvl;
    return mediaOf(k) ? k : ('props_' + lvl);
   };
   const propsCardsHtml = () => visCards('stProps', 4, [
    ['none', s.propsNone, photoTag(propsKey('none'), s.propsNone)],
    ['few', s.propsFew, photoTag(propsKey('few'), s.propsFew)],
    ['normal', s.propsNorm, photoTag(propsKey('normal'), s.propsNorm)],
    ['many', s.propsMany, photoTag(propsKey('many'), s.propsMany)]
   ], prefs.benchProps);
   pane.innerHTML =
    '<div class="stSecLbl">' + esc(s.secGen) + '</div>' +
    '<div class="stRow"><div class="stTxt"><b>' + esc(s.langTitle) + '</b></div>' + seg('stLang', [['en', 'English'], ['ko', '한국어']], lang) + '</div>' +
    '<div class="stRow"><div class="stTxt"><b>' + esc(s.themeTitle) + '</b></div>' + seg('stTheme', [['dark', s.themeDark], ['light', s.themeLight]], prefs.uiTheme) + '</div>' +
    '<div class="stMatRow"><div class="stRowHead"><div class="stTxt"><b>' + esc(s.qualTitle) + '</b></div>' + seg('stQual', [['low', s.qualLow], ['med', s.qualMed], ['high', s.qualHigh], ['ultra', s.qualUltra]], curTier) + '</div><p class="stLoadHint" id="stQualHint">' + esc(qualHints[curTier] || '') + '</p></div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.benchTitle) + '</b><small>' + esc(s.benchDesc || '') + '</small></div>' +
     visCards('stBench', 5, benches, prefs.workbench) +
    '</div>' +
    '<div class="stMatRow' + (prefs.workbench === 'gray' ? ' stDim' : '') + '" id="stPropsRow"><div class="stTxt"><b>' + esc(s.propsTitle) + '</b></div>' +
     '<div id="stPropsWrap">' + propsCardsHtml() + '</div>' +
     '<p class="stLoadHint" id="stPropsHint">' + esc(prefs.workbench === 'gray' ? (s.propsDescGray || '') : (s.propsDesc || '')) + '</p>' +
    '</div>' +
    '<div class="stFootAct"><button type="button" class="stResetBtn" id="stResetPrefs">' + esc(s.resetPrefs) + '</button></div>';

   const bindPropsBtns = () => {
    $('stProps')?.querySelectorAll('button').forEach(b => b.onclick = () => {
     prefs.benchProps = b.dataset.v;
     LS.set('evBenchProps', prefs.benchProps);
     window._evSyncWorkbench?.();
     $('stProps').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    });
   };
   bindHoverClips(pane);
   bindPropsBtns();
   $('stLang')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    EV_I18N.setLang(b.dataset.v); // onChange below redraws this panel
   });
   $('stTheme')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    prefs.uiTheme = b.dataset.v;
    LS.set('evUiTheme', prefs.uiTheme);
    prefs.applyTheme();
    $('stTheme').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === prefs.uiTheme));
   });
   $('stQual')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    const tier = b.dataset.v;
    if (tier !== 'low' && typeof qualityAllowed !== 'undefined' && !qualityAllowed) {
     warn('High graphics unavailable on this device');
     return;
    }
    prefs.qualityTier = tier;
    LS.set('evQualityTier', tier);
    LS.set('evQuality', tier === 'low' ? '0' : '1');
    prefs.applyGraphics();
    $('stQual').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === prefs.qualityTier));
    const qh = $('stQualHint'); if (qh) qh.textContent = qualHints[tier] || '';
   });
   $('stBench')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    prefs.workbench = b.dataset.v;
    LS.set('evWorkbench', prefs.workbench);
    window._evSyncWorkbench?.();
    $('stBench').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === prefs.workbench));
    $('stPropsRow')?.classList.toggle('stDim', prefs.workbench === 'gray');
    const ph = $('stPropsHint'); if (ph) ph.textContent = prefs.workbench === 'gray' ? (s.propsDescGray || '') : (s.propsDesc || '');
    const wrap = $('stPropsWrap');
    if (wrap) { wrap.innerHTML = propsCardsHtml(); bindHoverClips(pane); bindPropsBtns(); }
   });
   $('stResetPrefs')?.addEventListener('click', () => {
    prefs.resetAll();
    if (typeof warn === 'function') warn(getSetCopy().resetDone);
    openSettings('gen');
   });
  } else if (tab === 'hw') {
   const loads = [
    ['none', s.loadNone, s.loadDescNone],
    ['fan', s.loadFan, s.loadDescFan],
    ['flywheel', s.loadFly, s.loadDescFly],
    ['wheel', s.loadWheel, s.loadDescWheel],
    ['dyno45', s.loadDyno45, s.loadDescDyno45],
    ['dyno60', s.loadDyno60, s.loadDescDyno60]
   ];
   const curLoadDesc = (loads.find(x => x[0] === prefs.shaftLoad) || loads[0])[2];
   const loadWarnOf = k => k === 'dyno60' ? s.loadWarnDyno60 : k === 'dyno45' ? s.loadWarnDyno45 : s.loadWarnGen;
   const isDynoLoad = k => k === 'dyno45' || k === 'dyno60';
   const thrHints = { eco: s.curveDescEco, linear: s.curveDescLin, sport: s.curveDescSport };
   const regenHints = { coast: s.regenDescCoast, normal: s.regenDescNorm, strong: s.regenDescStrong };
   const brkTypeHints = { switch: s.brkTypeDescSw, analog: s.brkTypeDescAn };
   const brkActHints = { mc: s.brkActDescMc, regen: s.brkActDescRegen };
   const hwSubBar =
    '<div class="stSubBar" id="stHwSub" role="tablist">' +
     [['shaft', s.subShaft || s.secShaft], ['ctrl', s.subCtrl || s.secCtrl], ['prot', s.subProt || s.secProt]]
      .map(([k, lbl]) => '<button type="button" role="tab" data-sub="' + k + '" class="' + (curHwSub === k ? 'on' : '') + '" aria-selected="' + String(curHwSub === k) + '">' + esc(lbl) + '</button>').join('') +
    '</div>';
   const hwBody = curHwSub === 'shaft' ? (
    '<div class="stSecLbl"><span>' + esc(s.secShaft) + '</span><button type="button" class="stTextBtn" id="stResetSpecs">' + esc(s.resetSpecs) + '</button></div>' +
    '<div class="stMatRow" style="border-bottom:0"><div class="stLoadGrid" id="stShaftLoad">' +
     loads.map(([k, lbl]) => {
      const thumb = '<span class="stLoadImg">' + photoTag('load_' + k, lbl) + '</span>';
      return '<button type="button" class="stLoadBtn' + (prefs.shaftLoad === k ? ' on' : '') + '" data-v="' + k + '">' + thumb + '<span>' + esc(lbl) + '</span></button>';
     }).join('') +
    '</div><p class="stLoadHint" id="stLoadHint">' + esc(curLoadDesc) + '</p>' +
    '<p class="stLoadWarn' + (isDynoLoad(prefs.shaftLoad) ? ' on' : '') + '" id="stLoadWarn" role="note"><i>⚠</i><span>' + esc(loadWarnOf(prefs.shaftLoad)) + '</span></p></div>'
   ) : curHwSub === 'ctrl' ? (
    '<div class="stSecLbl"><span>' + esc(s.secCtrl) + '</span><button type="button" class="stTextBtn" id="stResetSpecs">' + esc(s.resetSpecs) + '</button></div>' +
    '<div class="stRow"><div class="stTxt"><b>' + esc(s.maxRpmTitle) + '</b><small>' + esc(s.maxRpmDesc || '') + '</small></div>' + seg('stMaxRpm', [[3000, '3000 rpm'], [5000, '5000 rpm'], [6000, '6000 rpm']], prefs.maxRpm) + '</div>' +
    '<div class="stRow"><div class="stTxt"><b>' + esc(s.revLimTitle) + '</b><small>' + esc(s.revLimDesc || '') + '</small></div>' + seg('stRevLim', [[30, '30%'], [50, '50%'], [100, '100%']], prefs.revLimit) + '</div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.thrCurveTitle) + '</b></div>' +
     visCards('stThrCurve', 3, [['eco', s.curveEco, thrCurveSvg(1.65, 'eco')], ['linear', s.curveLin, thrCurveSvg(1.0, 'lin')], ['sport', s.curveSport, thrCurveSvg(0.65, 'spt')]], prefs.throttleCurve) +
     '<p class="stLoadHint" id="stThrHint">' + esc(thrHints[prefs.throttleCurve] || '') + '</p>' +
    '</div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.brkActTitle) + '</b></div>' +
     visCards('stBrkAct', 2, [['mc', s.brkActMc, brakeActSvg('mc')], ['regen', s.brkActRegen, brakeActSvg('regen')]], prefs.brakeAction) +
     '<p class="stLoadHint" id="stBrkActHint">' + esc(brkActHints[prefs.brakeAction] || '') + '</p>' +
    '</div>' +
    '<div class="stMatRow" id="stBrkTypeRow"><div class="stTxt"><b>' + esc(s.brkTypeTitle) + (prefs.brakeAction !== 'regen' ? '<em class="stLowTag">' + esc(s.brkTypeLockedAn || s.brkActRegen) + '</em>' : '') + '</b></div>' +
     visCards('stBrkType', 2, [['switch', s.brkTypeSw, photoTag('brake_switch', s.brkTypeSw)], ['analog', s.brkTypeAn, photoTag('brake_analog', s.brkTypeAn)]], prefs.brakeType) +
     '<p class="stLoadHint" id="stBrkTypeHint">' + esc(brkTypeHints[prefs.brakeType] || '') + '</p>' +
    '</div>' +
    '<div class="stMatRow' + (prefs.brakeAction !== 'regen' ? ' stDim' : '') + '" id="stRegenRow" style="border-bottom:0"><div class="stTxt"><b>' + esc(s.regenTitle) + (prefs.brakeAction !== 'regen' ? '<em class="stLowTag">' + esc(s.brkActRegen) + '</em>' : '') + '</b></div>' +
     visCards('stRegen', 3, [['coast', s.regenCoast, regenCurveSvg(0, 0.7)], ['normal', s.regenNorm, regenCurveSvg(0.267, 0.2)], ['strong', s.regenStrong, regenCurveSvg(0.352, 0.2)]], prefs.regenMode) +
     '<p class="stLoadHint" id="stRegenHint">' + esc(prefs.brakeAction !== 'regen' ? (s.regenDescLocked || '') : (regenHints[prefs.regenMode] || '')) + '</p>' +
    '</div>'
   ) : (
    '<div class="stSecLbl"><span>' + esc(s.secProt) + '</span><button type="button" class="stTextBtn" id="stResetSpecs">' + esc(s.resetSpecs) + '</button></div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.diodeTitle) + '</b></div>' +
     visCards('stDiode', 2, [['1', s.diodeOn, photoTag('diode_on', s.diodeOn)], ['0', s.diodeOff, photoTag('diode_off', s.diodeOff)]], prefs.diodeInstalled ? '1' : '0') +
     '<p class="stLoadHint" id="stDiodeDesc">' + esc(prefs.diodeInstalled ? (s.diodeDescOn || '') : (s.diodeDescOff || '')) + '</p>' +
    '</div>' +
    '<div class="stRow"><div class="stTxt"><b>' + esc(s.batVTitle) + '</b><small>' + esc(s.batVDesc || '') + '</small></div>' + seg('stBatV', [[44, '44 V'], [48, '48 V'], [52, '52 V']], prefs.batteryV) + '</div>' +
    '<div class="stRow"><div class="stTxt"><b>' + esc(s.brkRTitle) + '</b><small>' + esc(s.brkRDesc || '') + '</small></div>' + seg('stBrkR', [[20, '20 A'], [40, '40 A'], [63, '63 A']], prefs.breakerRating) + '</div>' +
    '<div class="stRow"><div class="stTxt"><b>' + esc(s.fuseRTitle) + '</b><small>' + esc(s.fuseRDesc || '') + '</small></div>' + seg('stFuseR', [[30, '30 A'], [50, '50 A'], [80, '80 A']], prefs.fuseRating) + '</div>'
   );
   pane.innerHTML = hwSubBar + hwBody;
   $('stHwSub')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    curHwSub = b.dataset.sub;
    renderSettingsTab('hw');
   });

   bindHoverClips(pane);
   const bindSeg = (id, fn) => {
    $(id)?.querySelectorAll('button').forEach(b => b.onclick = () => {
     fn(b.dataset.v);
     $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    });
   };
   $('stShaftLoad')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    prefs.shaftLoad = b.dataset.v;
    prefs.applySpecs();
    $('stShaftLoad').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === prefs.shaftLoad));
    const hit = loads.find(x => x[0] === prefs.shaftLoad);
    const hint = $('stLoadHint');
    if (hint && hit) hint.textContent = hit[2];
    const warn = $('stLoadWarn');
    if (warn) {
     warn.classList.toggle('on', isDynoLoad(prefs.shaftLoad));
     const sp = warn.querySelector('span');
     if (sp) sp.textContent = loadWarnOf(prefs.shaftLoad);
    }
   });
   const syncBrakeLocks = () => {
    const locked = prefs.brakeAction !== 'regen';
    if (locked && prefs.brakeType === 'analog') {
     prefs.brakeType = 'switch';
    }
    const btRow = $('stBrkTypeRow');
    if (btRow) {
     const hdr = btRow.querySelector('.stTxt b');
     if (hdr) hdr.innerHTML = esc(s.brkTypeTitle) + (locked ? '<em class="stLowTag">' + esc(s.brkTypeLockedAn || s.brkActRegen) + '</em>' : '');
    }
    $('stBrkType')?.querySelectorAll('button').forEach(b => {
     const isAn = b.dataset.v === 'analog';
     b.disabled = locked && isAn;
     b.classList.toggle('stDim', locked && isAn);
     b.classList.toggle('on', b.dataset.v === prefs.brakeType);
    });
    const bt = $('stBrkTypeHint');
    if (bt) bt.textContent = brkTypeHints[prefs.brakeType] || '';
    const row = $('stRegenRow');
    if (row) {
     row.classList.toggle('stDim', locked);
     const hdr = row.querySelector('.stTxt b');
     if (hdr) hdr.innerHTML = esc(s.regenTitle) + (locked ? '<em class="stLowTag">' + esc(s.brkActRegen) + '</em>' : '');
    }
    $('stRegen')?.querySelectorAll('button').forEach(b => { b.disabled = locked; });
    const rh = $('stRegenHint');
    if (rh) rh.textContent = locked ? (s.regenDescLocked || '') : (regenHints[prefs.regenMode] || '');
   };
   syncBrakeLocks();
   bindSeg('stMaxRpm', v => { prefs.maxRpm = +v; prefs.applySpecs(); });
   bindSeg('stRevLim', v => { prefs.revLimit = +v; prefs.applySpecs(); });
   bindSeg('stThrCurve', v => { prefs.throttleCurve = v; prefs.applySpecs(); const el = $('stThrHint'); if (el) el.textContent = thrHints[v] || ''; });
   bindSeg('stRegen', v => { if (prefs.brakeAction !== 'regen') return; prefs.regenMode = v; prefs.applySpecs(); const el = $('stRegenHint'); if (el) el.textContent = regenHints[v] || ''; });
   const syncDiode = () => {
    $('stDiode')?.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === (prefs.diodeInstalled ? '1' : '0')));
    const dd = $('stDiodeDesc'); if (dd) dd.textContent = prefs.diodeInstalled ? (s.diodeDescOn || '') : (s.diodeDescOff || '');
   };
   bindSeg('stBrkAct', v => {
    const prev = prefs.brakeAction;
    prefs.brakeAction = v;
    if (v === 'regen' && prev !== 'regen') {
     prefs.diodeInstalled = false;
    } else if (v === 'mc' && prev !== 'mc') {
     prefs.diodeInstalled = true;
    }
    syncDiode();
    const ba = $('stBrkActHint'); if (ba) ba.textContent = brkActHints[v] || '';
    syncBrakeLocks();
    bindHoverClips(pane); // the analog card has just been locked or unlocked
    prefs.applySpecs();
   });
   bindSeg('stDiode', v => {
    prefs.diodeInstalled = v === '1';
    syncDiode();
    prefs.applySpecs();
   });
   bindSeg('stBrkType', v => {
    if (v === 'analog' && prefs.brakeAction !== 'regen') return;
    prefs.brakeType = v;
    syncBrakeLocks();
    prefs.applySpecs();
   });
   bindSeg('stBatV', v => { prefs.batteryV = +v; prefs.applySpecs(); });
   bindSeg('stBrkR', v => { prefs.breakerRating = +v; prefs.applySpecs(); });
   bindSeg('stFuseR', v => { prefs.fuseRating = +v; prefs.applySpecs(); });
   $('stResetSpecs')?.addEventListener('click', () => {
    prefs.resetSpecs();
    if (typeof update === 'function') update();
    renderSettingsTab('hw');
   });
  } else if (tab === 'audio') {
   renderAudio(pane, s);
  } else if (tab === 'disp') {
   const curHud = document.documentElement.classList.contains('hudOff') ? 'hidden' : $('hud')?.classList.contains('mini') ? 'compact' : 'expanded';
   const curDeck = document.querySelector('main')?.classList.contains('deck-off') ? 'collapsed' : 'open';
   const isLow = prefs.qualityTier === 'low' || (typeof quality !== 'undefined' && !quality);
   const lightHints = { studio: s.lightDescStudio, workshop: s.lightDescWorkshop, lab: s.lightDescLab, night: s.lightDescNight };
   const toneHints = { standard: s.toneDescStd, crisp: s.toneDescCrisp, cinematic: s.toneDescCine, soft: s.toneDescSoft };
   const expPct = Math.round(((prefs.exposure - 75) / 50) * 100);
   const angPct = Math.round((prefs.keyAngle / 360) * 100);
   const hdrTag = isLow ? '<em class="stLowTag">' + esc(s.hdrOnlyNote) + '</em>' : '';
   const dispSubBar =
    '<div class="stSubBar" id="stDispSub" role="tablist">' +
     [['light', s.subLight || s.secLighting], ['pip', s.subPip || s.secCloseUp], ['hud', s.subHud || s.secHud]]
      .map(([k, lbl]) => '<button type="button" role="tab" data-sub="' + k + '" class="' + (curDispSub === k ? 'on' : '') + '" aria-selected="' + String(curDispSub === k) + '">' + esc(lbl) + '</button>').join('') +
    '</div>';
   const dispBody = curDispSub === 'light' ? (
    '<div class="stSecLbl"><span>' + esc(s.secLighting) + '</span><button type="button" class="stTextBtn" id="stResetLook">' + esc(s.resetLook) + '</button></div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.lightTitle) + '</b></div>' +
     visCards('stLighting', 4, [
      ['studio', s.lightStudio, photoTag('light_studio', s.lightStudio)],
      ['workshop', s.lightWorkshop, photoTag('light_workshop', s.lightWorkshop)],
      ['lab', s.lightLab, photoTag('light_lab', s.lightLab)],
      ['night', s.lightNight, photoTag('light_night', s.lightNight)]
     ], prefs.lighting) +
     '<p class="stLoadHint" id="stLightHint">' + esc(lightHints[prefs.lighting] || '') + '</p>' +
    '</div>' +
    '<div class="stMatRow' + (isLow ? ' stDim' : '') + '"><div class="stTxt"><b>' + esc(s.toneTitle) + hdrTag + '</b></div>' +
     visCards('stTone', 4, [
      ['standard', s.toneStd, photoTag('look_standard', s.toneStd)],
      ['crisp', s.toneCrisp, photoTag('look_crisp', s.toneCrisp)],
      ['cinematic', s.toneCine, photoTag('look_cinematic', s.toneCine)],
      ['soft', s.toneSoft, photoTag('look_soft', s.toneSoft)]
     ], prefs.shaderTone) +
     '<p class="stLoadHint" id="stToneHint">' + esc(toneHints[prefs.shaderTone] || '') + '</p>' +
    '</div>' +
    '<div class="stSlRow"><span class="stSlLbl">' + esc(s.expTitle) + '</span><input type="range" id="stExp" min="75" max="125" step="1" value="' + prefs.exposure + '" style="--p:' + expPct + '%" aria-label="' + esc(s.expTitle) + '"><output id="stExpOut" class="stValReset" title="' + esc(resetTip('100%')) + '">' + prefs.exposure + '%</output></div>' +
    '<div class="stSlRow hasDial"><span class="stSlLbl">' + esc(s.angleTitle) + '</span>' + angleDialSvg(prefs.keyAngle) + '<input type="range" id="stAngle" min="0" max="360" step="1" value="' + prefs.keyAngle + '" style="--p:' + angPct + '%" aria-label="' + esc(s.angleTitle) + '"><output id="stAngleOut" class="stValReset" title="' + esc(resetTip('219°')) + '">' + prefs.keyAngle + '°</output></div>' +
    '<div class="stMatRow' + (isLow ? ' stDim' : '') + '"><div class="stTxt"><b>' + esc(s.aoTitle) + hdrTag + '</b><small>' + esc(s.aoDesc || '') + '</small></div>' +
     visCards('stAo', 3, [
      ['off', s.aoOff, photoTag('ao_off', s.aoOff)],
      ['normal', s.aoNorm, photoTag('ao_normal', s.aoNorm)],
      ['deep', s.aoDeep, photoTag('ao_deep', s.aoDeep)]
     ], prefs.aoLevel) +
    '</div>' +
    '<div class="stMatRow' + (isLow ? ' stDim' : '') + '" style="border-bottom:0"><div class="stTxt"><b>' + esc(s.bloomTitle) + hdrTag + '</b><small>' + esc(s.bloomDesc || '') + '</small></div>' +
     visCards('stBloom', 3, [
      ['off', s.bloomOff, photoTag('bloom_off', s.bloomOff)],
      ['normal', s.bloomNorm, photoTag('bloom_normal', s.bloomNorm)],
      ['strong', s.bloomStrong, photoTag('bloom_strong', s.bloomStrong)]
     ], prefs.bloomLevel) +
    '</div>'
   ) : curDispSub === 'pip' ? (
    '<div class="stSecLbl">' + esc(s.secCloseUp) + '</div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.pipModeTitle) + '</b><small>' + esc(s.pipDesc || '') + '</small></div>' +
     visCards('stPipMode', 3, [['auto', s.pipAuto, photoTag('pip_auto', s.pipAuto) || pipSketchSvg('auto')], ['open', s.pipOpen, photoTag('pip_open', s.pipOpen) || pipSketchSvg('open')], ['off', s.pipOff, photoTag('pip_off', s.pipOff) || pipSketchSvg('off')]], prefs.pipMode) +
    '</div>' +
    '<div class="stRow" style="border-bottom:0"><div class="stTxt"><b>' + esc(s.pipDwellTitle) + '</b><small>' + esc(s.pipDwellDesc || '') + '</small></div>' + seg('stPipDwell', [['short', s.dwellShort], ['normal', s.dwellNorm], ['long', s.dwellLong]], prefs.pipDwell) + '</div>'
   ) : (
    '<div class="stSecLbl">' + esc(s.secHud) + '</div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.labelsTitle) + '</b><small>' + esc(s.labelsDesc || '') + '</small></div>' +
     visCards('stLabels', 3, [['minimal', s.lblMin, photoTag('lbl_min', s.lblMin) || labelSketchSvg('minimal')], ['auto', s.lblAuto, photoTag('lbl_auto', s.lblAuto) || labelSketchSvg('auto')], ['all', s.lblAll, photoTag('lbl_all', s.lblAll) || labelSketchSvg('all')]], prefs.labelDensity) +
    '</div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.hudTitle) + '</b><small>' + esc(s.hudDesc || '') + '</small></div>' +
     visCards('stHud', 3, [['expanded', s.hudExp, photoTag('hud_exp', s.hudExp) || hudSketchSvg('expanded')], ['compact', s.hudMini, photoTag('hud_mini', s.hudMini) || hudSketchSvg('compact')], ['hidden', s.hudOff, photoTag('hud_off', s.hudOff) || hudSketchSvg('hidden')]], curHud) +
    '</div>' +
    '<div class="stRow stPcOnly"><div class="stTxt"><b>' + esc(s.deckTitle) + '</b><small>' + esc(s.deckDesc || '') + '</small></div>' + seg('stDeck', [['open', s.deckOpen], ['collapsed', s.deckClosed]], curDeck) + '</div>' +
    '<div class="stRow" style="border-bottom:0"><div class="stTxt"><b>' + esc(s.burnTitle) + '</b><small>' + esc(s.burnDesc || '') + '</small></div>' + seg('stBurn', [['1', s.on], ['0', s.off]], prefs.scorch ? '1' : '0') + '</div>'
   );
   pane.innerHTML = dispSubBar + dispBody;
   $('stDispSub')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    curDispSub = b.dataset.sub;
    renderSettingsTab('disp');
   });

   bindHoverClips(pane);
   const bindSeg = (id, fn) => {
    $(id)?.querySelectorAll('button').forEach(b => b.onclick = () => {
     fn(b.dataset.v);
     $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    });
   };
   $('stLighting')?.querySelectorAll('button').forEach(b => b.onclick = () => {
    prefs.lighting = b.dataset.v;
    LS.set('evLighting', prefs.lighting);
    prefs.applyGraphics();
    $('stLighting').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === prefs.lighting));
    const lh = $('stLightHint'); if (lh) lh.textContent = lightHints[prefs.lighting] || '';
   });
   bindSeg('stTone', v => { prefs.shaderTone = v; LS.set('evShaderTone', v); prefs.applyGraphics(); const th = $('stToneHint'); if (th) th.textContent = toneHints[v] || ''; });
   bindSeg('stAo', v => { prefs.aoLevel = v; LS.set('evAoLevel', v); prefs.applyGraphics(); });
   bindSeg('stBloom', v => { prefs.bloomLevel = v; LS.set('evBloomLevel', v); prefs.applyGraphics(); });
   const setExp = v => {
    prefs.exposure = v;
    LS.set('evExposure', String(prefs.exposure));
    const inp = $('stExp');
    if (inp) { inp.value = prefs.exposure; inp.style.setProperty('--p', Math.round(((prefs.exposure - 75) / 50) * 100) + '%'); }
    const out = $('stExpOut'); if (out) out.textContent = prefs.exposure + '%';
    prefs.applyGraphics();
   };
   $('stExp')?.addEventListener('input', e => setExp(+e.target.value));
   $('stExp')?.addEventListener('dblclick', () => setExp(DEFAULTS.exposure));
   $('stExpOut')?.addEventListener('click', () => setExp(DEFAULTS.exposure));
   const setAngle = v => {
    prefs.keyAngle = v;
    LS.set('evKeyAngle', String(prefs.keyAngle));
    const inp = $('stAngle');
    if (inp) { inp.value = prefs.keyAngle; inp.style.setProperty('--p', Math.round((prefs.keyAngle / 360) * 100) + '%'); }
    const out = $('stAngleOut'); if (out) out.textContent = prefs.keyAngle + '°';
    const hand = $('stAngHand'); if (hand) hand.setAttribute('transform', 'rotate(' + (prefs.keyAngle - 90) + ' 12 12)');
    prefs.applyGraphics();
   };
   $('stAngle')?.addEventListener('input', e => setAngle(+e.target.value));
   $('stAngle')?.addEventListener('dblclick', () => setAngle(DEFAULTS.keyAngle));
   $('stAngleOut')?.addEventListener('click', () => setAngle(DEFAULTS.keyAngle));
   $('stAngDial')?.addEventListener('click', () => setAngle(DEFAULTS.keyAngle));
   $('stResetLook')?.addEventListener('click', () => {
    prefs.resetLook();
    renderSettingsTab('disp');
   });
   bindSeg('stPipMode', v => {
    prefs.pipMode = v; LS.set('evPipMode', v);
    document.documentElement.classList.toggle('pipOff', v === 'off');
    if (typeof closeUp === 'object' && closeUp?.applyPrefs) closeUp.applyPrefs();
    window._evMobPipPrefs?.();
   });
   bindSeg('stPipDwell', v => { prefs.pipDwell = v; LS.set('evPipDwell', v); });
   bindSeg('stLabels', v => { prefs.labelDensity = v; LS.set('evLabelDensity', v); if (typeof place === 'function') place(); });
   bindSeg('stHud', v => { prefs.hudMode = v; LS.set('evHudMode', v); window._evSyncHudMode?.(v); });
   bindSeg('stDeck', v => { prefs.deckPref = v; LS.set('evDeckPref', v); window._evSyncDeckPref?.(v); });
   bindSeg('stBurn', v => { prefs.scorch = v === '1'; LS.set('evScorch', v); window._evSyncScorch?.(); });
  } else {
   const curDrag = (typeof orbitMode === 'boolean' && orbitMode) ? 'orbit' : 'pan';
   const curBrakeHold = typeof brakeHold === 'boolean' ? brakeHold : true;
   pane.innerHTML =
    '<div class="stSecLbl">' + esc(s.secCam) + '</div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.glideTitle) + '</b><small>' + esc(s.glideDesc || '') + '</small></div>' +
     visCards('stGlide', 3, [['smooth', s.glideSmooth, photoTag('glide_smooth', s.glideSmooth) || glideSvg('smooth')], ['fast', s.glideFast, photoTag('glide_fast', s.glideFast) || glideSvg('fast')], ['instant', s.glideInst, photoTag('glide_inst', s.glideInst) || glideSvg('instant')]], prefs.camGlide) +
    '</div>' +
    '<div class="stMatRow"><div class="stTxt"><b>' + esc(s.dragTitle) + '</b><small>' + esc(s.dragDesc || '') + '</small></div>' +
     visCards('stDrag', 2, [['pan', s.dragPan, photoTag('drag_pan', s.dragPan) || dragSvg('pan')], ['orbit', s.dragOrbit, photoTag('drag_orbit', s.dragOrbit) || dragSvg('orbit')]], curDrag) +
    '</div>' +
    '<div class="stRow stPcOnly"><div class="stTxt"><b>' + esc(s.invZoomTitle) + '</b><small>' + esc(s.invZoomDesc || '') + '</small></div>' + seg('stInvZoom', [['0', s.off], ['1', s.on]], prefs.invertZoom ? '1' : '0') + '</div>' +
    '<div class="stSecLbl stPcOnly">' + esc(s.secInput) + '</div>' +
    '<div class="stRow stPcOnly"><div class="stTxt"><b>' + esc(s.wDepthTitle) + '</b><small>' + esc(s.wDepthDesc || '') + '</small></div>' + seg('stWDepth', [[30, '30%'], [50, '50%'], [100, '100%']], prefs.footDepth) + '</div>' +
    '<div class="stRow stPcOnly"><div class="stTxt"><b>' + esc(s.trimTitle) + '</b><small>' + esc(s.trimDesc || '') + '</small></div>' + seg('stTrim', [['low', s.trimLow], ['med', s.trimMed], ['high', s.trimHigh]], prefs.trimSpeed) + '</div>' +
    '<div class="stRow stPcOnly"><div class="stTxt"><b>' + esc(s.fineHoldTitle) + '</b><small>' + esc(s.fineHoldDesc || '') + '</small></div>' + seg('stFineHold', [['0', s.off], ['1', s.on]], prefs.fineHold ? '1' : '0') + '</div>' +
    '<div class="stRow stPcOnly"><div class="stTxt"><b>' + esc(s.brakeModeTitle) + '</b><small>' + esc(s.brakeModeDesc || '') + '</small></div>' + seg('stBrakeMode', [['1', s.brakeHold], ['0', s.brakeToggle]], curBrakeHold ? '1' : '0') + '</div>' +
    '<div class="stRow stPcOnly"><div class="stTxt"><b>' + esc(s.keysTitle) + '</b></div>' +
     '<button type="button" class="gdLinkBtn" id="stKeys" style="margin:0">' + esc(s.keysBtn) + '</button>' +
    '</div>';

   bindHoverClips(pane);
   const bindSeg = (id, fn) => {
    $(id)?.querySelectorAll('button').forEach(b => b.onclick = () => {
     fn(b.dataset.v);
     $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    });
   };
   bindSeg('stGlide', v => { prefs.camGlide = v; LS.set('evCamGlide', v); });
   bindSeg('stDrag', v => { prefs.defaultDrag = v; LS.set('evDefaultDrag', v); window._evSyncDrag?.(); });
   bindSeg('stInvZoom', v => { prefs.invertZoom = v === '1'; LS.set('evInvertZoom', v); });
   bindSeg('stWDepth', v => { prefs.footDepth = +v; LS.set('evFootDepth', v); if (typeof FOOT_DEPTH !== 'undefined') FOOT_DEPTH = prefs.footDepth; });
   bindSeg('stTrim', v => { prefs.trimSpeed = v; LS.set('evTrimSpeed', v); if (typeof DEPTH_RATE !== 'undefined') DEPTH_RATE = v === 'low' ? 45 : v === 'high' ? 130 : 80; });
   bindSeg('stFineHold', v => { prefs.fineHold = v === '1'; LS.set('evFineHold', v); window._evSyncPcFine?.(); });
   bindSeg('stBrakeMode', v => { window._evSetBrakeHold?.(v === '1'); });
   $('stKeys')?.addEventListener('click', () => {
    releaseClips();
    modal?.classList.remove('settingsModal');
    if (typeof keyDialog === 'function') keyDialog();
   });
  }
 }

 function openSettings(tab = 'gen', keepSub = false) {
  if (!keepSub) { curHwSub = 'shaft'; curDispSub = 'light'; }
  const s = getSetCopy();
  clearHeaderTabs();
  modal?.classList.remove('guideModal', 'catalogModal', 'terminalModal');
  modal?.classList.add('settingsModal');
  dialog(s.title,
   '<div class="stTabsWrap"><div class="stTabs" role="tablist">' +
    ['gen', 'hw', 'audio', 'disp', 'ctrl'].map(k => '<button type="button" role="tab" data-st="' + k + '">' + esc(s.tabs[k]) + '</button>').join('') +
   '</div></div><div class="stPane"></div>'
  );
  for (const b of $('body').querySelectorAll('.stTabs button')) {
   b.onclick = () => renderSettingsTab(b.dataset.st);
  }
  renderSettingsTab(tab);
 }

 const helpBtn = $('help'), setBtn = $('settingsBtn');
 if (helpBtn) helpBtn.onclick = () => openGuide();
 if (setBtn) setBtn.onclick = () => openSettings();

 modal?.addEventListener('close', () => {
  window.EV_PRINCIPLES?.dispose?.();
  releaseClips();
  closeZoom();
  stopAudioUi();
  clearHeaderTabs();
  modal.classList.remove('guideModal', 'settingsModal');
 });
 document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && zoomEl && !zoomEl.hidden) {
   e.preventDefault();
   e.stopImmediatePropagation();
   closeZoom();
  }
 }, true);
 modal?.addEventListener('cancel', e => {
  if (zoomEl && !zoomEl.hidden) {
   e.preventDefault();
   e.stopImmediatePropagation();
   closeZoom();
  }
 }, true);

 window.openGuide = openGuide;
 window.openSettings = openSettings;
 if (typeof EV_I18N === 'object' && EV_I18N?.onChange) {
  EV_I18N.onChange(() => {
   if (modal?.open && modal.classList.contains('settingsModal')) openSettings(curSetTab, true);
   else if (modal?.open && modal.classList.contains('guideModal')) openGuide(curGuideTab);
  });
 }
})();
