(function () {
'use strict';
/* mạng chập chờn lúc cập nhật có thể trộn tệp cũ với tệp mới: tải lại cho khớp */
if (!document.getElementById('deco') || !Shape.CT_KEYS || !Shape.BOX || !Shape.seeNose || !Engine.GRAD || !Engine.HSL || !Shape.facing || !('doneN' in Shape) || !Engine.prototype.warm || !Presets.mood || !window.Draft || !Draft.collage || !window.Batch || (window.Layers && !Layers.current)) { let n = 2; try { n = +sessionStorage.mix || 0; sessionStorage.mix = n+1; } catch {} if (n < 2) setTimeout(() => Promise.allSettled([...document.scripts].map(x => x.src && fetch(x.src, { cache:'reload' }))).then(() => location.reload()), 1500); return; }
try { sessionStorage.removeItem('mix'); } catch {}
const $ = s => document.querySelector(s), el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const PREVIEW = 1600, FIELD = 384;
/* điện thoại: iPhone và iPad chỉ cho canvas tới 16,7 triệu điểm ảnh, tổng bộ nhớ canvas cũng ít */
const TOUCH = matchMedia('(pointer:coarse)').matches, IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPad tự nhận là máy Mac
const PHONE = IOS || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 600);
const MAX_IN = PHONE ? 16e6 : 67e6, MAX_OUT = PHONE ? 16.7e6 : 100e6, STEPS = PHONE ? 30 : 60, BUDGET = PHONE ? 37e6 : 500e6;

const ICON = {
  natural:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM9.500 14.500c1.500 1.200 3.500 1.200 5 0',
  balance:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM12 1.500v21M8.500 10h1.500M14 10h1.500M9.800 15h4.400',
  slim:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM1.500 12h3M3.200 10.200L5 12l-1.800 1.800M22.500 12h-3M20.800 10.200L19 12l1.800 1.800',
  jaw:'M6 4v8.500l3.500 7h5l3.500-7V4M2 17l3.500-1.500M22 17l-3.500-1.500',
  vface:'M5.500 4c0 7 2.500 13 6.500 16.500C16 17 18.500 11 18.500 4M2 20c2 0 4-.5 5-2M22 20c-2 0-4-.5-5-2',
  vline:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM8 15.500l4 4 4-4',
  cheek:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM8.300 11.500a1.800 1.800 0 1 0 .1 0M15.700 11.500a1.800 1.800 0 1 0 .1 0',
  temple:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM3 5.500l3 2M21 5.500l-3 2',
  faceSize:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM9 12h6M12 9v6',
  forehead:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM8 8.500h8M12 1v1.500',
  chinLen:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM12 16v7M10 21.500l2 1.500 2-1.500',
  chinSharp:'M6 4c0 7 2 12 6 17 4-5 6-10 6-17',
  jowl:'M17 3v7.500c0 1.500-.6 2.700-1.700 3.700L11 18c-1 .9-2.300 1.200-3.500 1.200H5M20.500 13c0 3-1.500 5.500-4 7.500M20.500 13l-2 1.500M20.500 13l1.500 2',
  dchin:'M14 3c-5 0-8 2.500-8 6l-2 3.500L6 13c0 3 1 4.500 4 4.500l1 4M10 17.500c3 .5 5-1 6-3M12.500 20.500c2.500 0 4.500-1.500 5.500-4',
  noseLift:'M10 4c0 4-3 8-3.500 11-.3 2 1.500 3 3 2.500M14 4c0 4 3 8 3.500 11 .3 2-1.500 3-3 2.500M9.500 17.500c1.500 1.500 3.500 1.500 5 0M12 14V8M10 10l2-2 2 2',
  noseSize:'M4 4l5 5M4 8V4h4M20 4l-5 5M16 4h4v4M4 20l5-5M8 20H4v-4M20 20l-5-5M20 16v4h-4',
  noseLen:'M12 3c0 5-5 9-5 12.500 0 2 2.500 3 5 2M19 5v14M17 7l2-2 2 2M17 17l2 2 2-2',
  noseWing:'M10 4c0 4-3 8-3.500 11-.3 2 1.500 3 3 2.500M14 4c0 4 3 8 3.500 11 .3 2-1.500 3-3 2.500M9.500 17.500c1.500 1.500 3.500 1.500 5 0M2 15h2.500M22 15h-2.500',
  noseRoot:'M10 4c0 4-3 8-3.500 11-.3 2 1.500 3 3 2.500M14 4c0 4 3 8 3.500 11 .3 2-1.500 3-3 2.500M9.500 17.500c1.500 1.500 3.500 1.500 5 0M5 5h2.500M19 5h-2.500',
  noseBridge:'M10 4c0 4-3 8-3.500 11-.3 2 1.500 3 3 2.500M14 4c0 4 3 8 3.500 11 .3 2-1.500 3-3 2.500M9.500 17.500c1.500 1.500 3.500 1.500 5 0M12 6v7',
  noseTip:'M10 4c0 4-3 8-3.500 11-.3 2 1.500 3 3 2.500M14 4c0 4 3 8 3.500 11 .3 2-1.500 3-3 2.500M9.500 17.500c1.500 1.500 3.500 1.500 5 0M12 13a1.500 1.500 0 1 0 .1 0',
  eyeSize:'M2.500 12.500S6 6.500 12 6.500s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM12 15.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeHeight:'M2.500 12.500S6 6.500 12 6.500s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM12 9.500v6M10.500 11L12 9.500l1.500 1.500M10.500 14l1.500 1.500 1.500-1.500',
  eyeWidth:'M2.500 12.500S6 6.500 12 6.500s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM7.500 12.500h9M9 11l-1.500 1.500L9 14M15 11l1.500 1.500L15 14',
  eyeDist:'M2 12s2-3 4-3 4 3 4 3-2 3-4 3-4-3-4-3zM14 12s2-3 4-3 4 3 4 3-2 3-4 3-4-3-4-3zM10 19h4',
  eyeTilt:'M3 15s3.500-5.500 9-6l9-2s-1.500 8-8 9-10-1-10-1z',
  eyeInner:'M2.500 12.500S6 6.500 12 6.500s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM2 8l3 2.500',
  iris:'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  eyeBright:'M2.500 12.500S6 6.500 12 6.500s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM12 9.500l.9 2.100 2.100.9-2.100.9-.9 2.100-.9-2.100-2.100-.9 2.100-.9z',
  brow:'M3 13c4-5 11-6 18-3-6-.5-11 .5-17 4.500zM12 20v-3M10.500 18.500L12 17l1.500 1.500',
  browDist:'M2 12c2-3 5-3 8-1M22 12c-2-3-5-3-8-1M10 18h4M3 18h3M18 18h3',
  browTilt:'M3 16c5-6 11-8 18-9-5 3-10 4-17 10.500z',
  lipRoll:'M3 12c3-4 5.500-5 7-5 1 0 1.500.7 2 .7s1-.7 2-.7c1.500 0 4 1 7 5-2.500 3.500-5.500 5.500-9 5.500S5.500 15.500 3 12zM3 12c4 1.200 14 1.200 18 0M12 2v2M6 3.500l1 1.800M18 3.500l-1 1.800',
  lipUpper:'M3 12c3-4 5.500-5 7-5 1 0 1.500.7 2 .7s1-.7 2-.7c1.500 0 4 1 7 5-2.500 3.500-5.500 5.500-9 5.500S5.500 15.500 3 12zM3 12c4 1.200 14 1.200 18 0M12 5V2',
  lipLower:'M3 12c3-4 5.500-5 7-5 1 0 1.500.7 2 .7s1-.7 2-.7c1.500 0 4 1 7 5-2.500 3.500-5.500 5.500-9 5.500S5.500 15.500 3 12zM3 12c4 1.200 14 1.200 18 0M12 19.500v3',
  mouthSize:'M3 12c3-4 5.500-5 7-5 1 0 1.500.7 2 .7s1-.7 2-.7c1.500 0 4 1 7 5-2.500 3.500-5.500 5.500-9 5.500S5.500 15.500 3 12zM3 12c4 1.200 14 1.200 18 0',
  mouthWidth:'M3 12c3-4 5.500-5 7-5 1 0 1.500.7 2 .7s1-.7 2-.7c1.500 0 4 1 7 5-2.500 3.500-5.500 5.500-9 5.500S5.500 15.500 3 12zM3 12c4 1.200 14 1.200 18 0M4 21h16',
  lipBow:'M3 13l6-5 3 2.500L15 8l6 5c-3 3-6 4.500-9 4.500S6 16 3 13z',
  mouthTilt:'M4 15.500c1.800-4.300 4-6 5.500-6.400 1-.3 1.600.2 2.100.1s.9-.9 1.900-1.200c1.500-.4 4.200 0 7.500 1-1.500 4-4 6.600-7.500 7.500s-6.700.4-9.500-1zM4 15.500c5-.6 12-2.500 17-6.500',
  smile:'M4 10c1.500 5 4.500 7.500 8 7.500s6.500-2.500 8-7.500M2.500 11L5 9.500M21.500 11L19 9.500',
  lipTint:'M12 3.500c3.500 4.200 6 7 6 10.400a6 6 0 0 1-12 0c0-3.400 2.500-6.200 6-10.400z',
  lipGloss:'M3 12c3-4 5.500-5 7-5 1 0 1.500.7 2 .7s1-.7 2-.7c1.500 0 4 1 7 5-2.500 3.500-5.500 5.500-9 5.500S5.500 15.500 3 12zM3 12c4 1.200 14 1.200 18 0M10 14.500h4',
  teeth:'M7 4c-3 0-4 3-3 6s1.500 3 2 6 1 4.500 2 4.500 1.500-5 4-5 3 5 4 5 1.500-1.500 2-4.500 1-3 2-6 0-6-3-6c-2 0-3 1-5 1s-3-1-5-1z',
  teethTone:'M7 4c-3 0-4 3-3 6s1.500 3 2 6 1 4.500 2 4.500 1.500-5 4-5 3 5 4 5 1.500-1.500 2-4.500 1-3 2-6 0-6-3-6c-2 0-3 1-5 1s-3-1-5-1zM9 9h6',
  smooth:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM7 17L17 7M10 18.500l8-8M5.500 13.500l8-8',
  texture:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9v.01M13 8v.01M16 11v.01M8 13v.01M12 12v.01M15 15v.01M11 16v.01',
  wrinkle:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM9 8c2-1 4-1 6 0M9 10.500c2-1 4-1 6 0M9 15.500c1.500 1 4.500 1 6 0',
  shine:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM10 7.500l.7 1.600 1.600.7-1.600.7-.7 1.600-.7-1.600-1.600-.7 1.600-.7zM14.500 13v.01M13 16.500v.01',
  cCheek:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM6.500 11.500l3.500 3M17.500 11.500l-3.500 3',
  cJaw:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM8.300 13.500c.5 2 1.500 3.500 2.500 4.300M15.700 13.500c-.5 2-1.500 3.500-2.500 4.300',
  cFore:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM8.500 8c.7-1.500 2-2.200 3.500-2.200s2.800.7 3.500 2.200',
  cNose:'M10 4c0 4-3 8-3.500 11-.3 2 1.500 3 3 2.500M14 4c0 4 3 8 3.500 11 .3 2-1.500 3-3 2.500M9.500 17.500c1.500 1.500 3.500 1.500 5 0M11 7v6M13 7v6',
  hCheek:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM8.300 10.500v3M6.800 12h3M15.700 10.500v3M14.200 12h3',
  hNose:'M10 4c0 4-3 8-3.500 11-.3 2 1.500 3 3 2.500M14 4c0 4 3 8 3.500 11 .3 2-1.500 3-3 2.500M9.500 17.500c1.500 1.500 3.500 1.500 5 0M12 10.500v4M10 12.500h4',
  hFore:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM12 6v3M10.500 7.500h3M12 15.500v2.500M10.800 16.800h2.400',
  hair:'M5 20c-1-9 0-16 7-16s8 7 7 16M8.500 20c0-5-.5-8 1-11 2 1.500 4 2 6 1.500.5 3 0 6 0 9.500',
  hairShine:'M5 20c-1-9 0-16 7-16s8 7 7 16M8.500 9.500c2-1.500 5-1.500 7 0M12 13l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z',
  hairLight:'M5 20c-1-9 0-16 7-16s8 7 7 16M12 11.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM12 8.500v.01M12 19.500v.01M7.700 14v.01M16.300 14v.01',
  bgEdge:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500M2.500 17v.01M4 13.500v.01M21.500 17v.01M20 13.500v.01',
  dark:'M4 10s3-4 8-4 8 4 8 4-3 4-8 4-8-4-8-4zM6 17c4 2 8 2 12 0',
  white:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700',
  pink:'M12 20S4 15 4 9.500C4 6.500 6 5 8 5s3.300 1.200 4 2.500C12.700 6.200 14 5 16 5s4 1.500 4 4.500C20 15 12 20 12 20z',
  warm:'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z',
  sat:'M12 3.500c3.500 4.200 6 7 6 10.400a6 6 0 0 1-12 0c0-3.400 2.500-6.200 6-10.400zM9 14a3 3 0 0 0 3 3',
  even:'M4 8h16M4 12h16M4 16h16',
  mkAmt:'M8 21v-8h8v8zM9.500 13V7l5-3.500V13',
  browFill:'M3 14.500c3.500-5.500 9.500-7.500 18-4.500-6.500-.6-11 1-14.500 5zM7 19h10',
  browW:'M3 9.500c5-3 11-3 18 0M3 18.500c5-3 11-3 18 0M12 9.500v5',
  lens:'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM15.500 7v.01',
  shade:'M3 15c4-6 14-6 18 0-5 3.500-13 3.500-18 0zM3.500 10.500C6 6 9 4.500 12 4.500s6 1.500 8.500 6M7.500 9.500C9 8 10.500 7.500 12 7.500s3 .5 4.500 2',
  glit:'M10 4l1.600 4.900L16.500 10.500l-4.900 1.600L10 17l-1.600-4.900L3.500 10.500l4.900-1.600zM18 14l.9 2.600 2.600.9-2.600.9L18 21l-.9-2.600-2.600-.9 2.600-.9z',
  aegyo:'M3 10.500C5.500 6.500 8.500 5 12 5s6.500 1.500 9 5.500c-5 3.500-13 3.500-18 0zM5 15.500c4 3.500 10 3.500 14 0',
  blush:'M12 3.500c4 0 6 2.900 6 7s-2.500 10-6 10-6-5.900-6-10 2-7 6-7zM8 13h2M14 13h2',
  lid:'M2.500 12.500S6 6.500 12 6.500s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM4 7.500C6 5 9 3.500 12 3.500s6 1.500 8 4',
  lidHeight:'M2.500 12.500S6 6.500 12 6.500s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM12 3v3.500',
  lash:'M3 14c4-5 14-5 18 0M5 11.300L3.300 8.500M9 9.500L8 6M15 9.500l1-3.500M19 11.300l1.700-2.800M12 9V5',
  lashDense:'M3 14c4-5 14-5 18 0M4.500 11.500L3 9M7 10L6 7M9.500 9.300L9 6M12 9V5.500M14.500 9.300L15 6M17 10l1-3M19.500 11.500L21 9',
  lashCurl:'M4 17c5 0 9-4 9-10M9 17c5 0 9-4 9-10',
  lashLow:'M3 10c4 5 14 5 18 0M7 13l-1 3M12 14v3.500M17 13l1 3',
  liner:'M3 13c4-5 13-6 18-7-3 3-4 5-6 6M5 21l3-1 9-9',
  height:'M9 6.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 8.500v7M6 10h6M9 15.500L7 22M9 15.500l2 6.500M18 3v18M16 5l2-2 2 2M16 19l2 2 2-2',
  legLen:'M8 2v8l-1 12M15 2v8l1 12M8 4h7M20.500 9v12M19 19.500l1.500 1.500 1.500-1.500',
  weight:'M12 6.500a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM7 9h10M9 9c0 3 .8 4 .8 5.500L9 22M15 9c0 3-.8 4-.8 5.500L15 22M3 13h3M21 13h-3',
  bust:'M7 3c0 5-3 6-3 10M17 3c0 5 3 6 3 10M5 13c0 3 6 3 7 0 1 3 7 3 7 0M7 21c0-2-1-3-1.500-4M17 21c0-2 1-3 1.500-4',
  waist:'M6 3c0 6 3 6 3 9s-3 4-3 9M18 3c0 6-3 6-3 9s3 4 3 9M2 12h4M22 12h-4',
  belly:'M7 3c0 5-2 6-2 10s2 5 2 8M17 3c0 5 2 6 2 10s-2 5-2 8M12 13v1.500',
  hip:'M8 3c0 5-4 6-4 12v6M16 3c0 5 4 6 4 12v6M12 15v6',
  arm:'M5 21c0-6 3-8 3-12 0-3 4-3 4 0 0 4-1 7-1 12M16 5l3 3-3 3',
  thigh:'M7 3c-2 6 0 11 1 18M17 3c2 6 0 11-1 18M12 7l-1.500 14M12 7l1.500 14',
  calf:'M9 3c0 5-2.500 7-1 12l1 6h4M15 3c0 6-1 10-2 14',
  shoulderSq:'M12 8.500a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600zM3 21v-8h18v8',
  shoulderLv:'M12 8.500a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600zM3 14h18M6 18h12',
  shoulderW:'M12 8.500a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600zM2 16h20M4.500 13.500L2 16l2.500 2.500M19.500 13.500L22 16l-2.500 2.500',
  neck:'M9 4c-1 5 1 7-1 10-1 2-4 2-5 4M15 4c1 5-1 7 1 10 1 2 4 2 5 4M12 6v7',
  handSize:'M8 14V8a1.300 1.300 0 0 1 2.600 0v4.500M10.600 12V6.500a1.300 1.300 0 0 1 2.600 0V12M13.200 12.500V7.800a1.300 1.300 0 0 1 2.600 0V15c0 3-1.600 5-4.300 5-2.200 0-3.300-1-4.400-3l-1.700-3c.6-.8 1.600-.8 2.300.2L8 14.500M2.500 6.500v-4h4M21.500 17.500v4h-4',
  headSize:'M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM4 21c0-4 3-6 8-6s8 2 8 6',
  bright:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700',
  contrast:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M12 8l7-2M12 12h9M12 16l7 2',
  high:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 9h8M8 12h5',
  shadow:'M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z',
  fade:'M4 6h16M4 11h11M4 16h6',
  temp:'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM18 5h3M18 9h3',
  tint:'M12 3.500c3.500 4.200 6 7 6 10.400a6 6 0 0 1-12 0c0-3.400 2.500-6.200 6-10.400zM12 6v14',
  satur:'M12 3.500c3.500 4.200 6 7 6 10.400a6 6 0 0 1-12 0c0-3.400 2.500-6.200 6-10.400zM7 14h10',
  vib:'M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z',
  hue:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v4M12 17v4M3 12h4M17 12h4',
  sharp:'M12 4L3.500 19h17zM12 4v15',
  clarity:'M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0zM8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0z',
  vignette:'M4 4h16v16H4zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z',
  grain:'M5 5v.01M10 6v.01M15 5v.01M19 8v.01M7 10v.01M12 11v.01M17 13v.01M5 15v.01M10 16v.01M14 18v.01M19 18v.01M7 20v.01',
  deblur:'M12 4L3.500 19h17zM12 4v15M12 9l4.500 10M12 14l2 5',
  denoise:'M4 12h4l2-5 3 10 2-5h5',
  bgBlur:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 4v.01M12 20v.01M4 12v.01M20 12v.01M6.500 6.500v.01M17.500 17.500v.01M17.500 6.500v.01M6.500 17.500v.01',
  bgHl:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 5v.01M20 5v.01M4 19v.01M20 19v.01',
  bgLight:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17 20a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  bgBright:'M3 18l5-7 4 5 3-3 6 5zM17 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  bgSat:'M3 18l5-7 4 5 3-3 6 5zM16 3c1.500 2 2.500 3 2.500 4.500a2.500 2.500 0 0 1-5 0C13.500 6 14.500 5 16 3z',
  bgTemp:'M3 18l5-7 4 5 3-3 6 5zM17 3v6',
  bgDim:'M4 4h16v16H4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  scAmt:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500',
  scRange:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  scFace:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500',
  c_soft:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v.01M12 21v.01M3 12v.01M21 12v.01M5.600 5.600v.01M18.400 5.600v.01M5.600 18.400v.01M18.400 18.400v.01',
  bgSize:'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM2 12h4M18 12h4',
  flash:'M13 2.500L5.500 13.500H11L10 21.500l8.500-11.500H13z',
  flashBg:'M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z',
  flashShadow:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 20c0-4 2.500-6 6-6M15 8a4 4 0 0 1 0 6c3.500 0 6 2.500 6 6',
  flashTone:'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z',
  autoAmt:'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 15v5M16.500 17.500h5',
  b_size:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  b_power:'M4 18h3v-4H4zM10.500 18h3V9h-3zM17 18h3V4h-3z',
};
/* ---------- danh mục công cụ ----------
   s(khoá, tên, phạm vi, hai chiều): hai chiều = -100..100, không thì 0..100
   phạm vi f: theo từng khuôn mặt, g: cả ảnh, p: cần thấy dáng người
   Mỗi màn có nhiều mục (subs), mỗi mục là một dải nút: kéo thanh, kiểu có sẵn hoặc màu. */
const s = (k, label, scope, two) => ({ k, label, scope, lo:two });
const BROWT = [['dark','Đen nâu'],['brown','Nâu'],['light','Nâu sáng'],['red','Nâu đỏ'],['ash','Xám khói']], LENST = [['chestnut','Hạt dẻ'],['honey','Nâu mật ong'],['smoke','Nâu khói'],['gray','Xám'],['blue','Xanh xám'],['moss','Xanh rêu']],
  SHADET = [['milk','Nâu sữa'],['peach','Cam đào'],['rose','Hồng khô'],['red','Nâu đỏ'],['smoke','Nâu khói'],['mauve','Tím khói'],['gold','Vàng nhũ'],['pink','Hồng nhũ']];
/* trang điểm trọn bộ: [khoá, tên, mức khi kéo Độ mạnh hết thanh]. Chạm một kiểu là ghi thẳng vào các thanh bên dưới nên chỉnh thêm từng thanh được; SETA: các thanh đi theo Độ mạnh, SETB: màu và kiểu đi kèm */
const SETS = [
  ['natural', 'Tự nhiên', { lipColor:'#c97b6b', lipTint:.5, lipGloss:.25, blushColor:'#f0937a', blush:.4, browTone:'dark', browFill:.4, lash:.25, lashStyle:'natural', lashDense:.35, shadeTone:'milk', shade:.35, aegyo:.25 }],
  ['korea', 'Hàn trong trẻo', { lipColor:'#e06c8c', lipTint:.55, lipGloss:.65, blushColor:'#ee7f86', blush:.5, browTone:'brown', browFill:.45, lensTone:'chestnut', lens:.5, lash:.3, lashStyle:'natural', lashDense:.4, lashLow:.15, hCheek:.35, hNose:.3, shadeTone:'rose', shade:.4, glit:.3, aegyo:.6 }],
  ['japan', 'Nhật má đào', { lipColor:'#d96a5b', lipTint:.5, lipGloss:.45, blushColor:'#ee7f86', blush:.7, browTone:'light', browFill:.5, lensTone:'honey', lens:.4, lash:.35, lashStyle:'doll', lashDense:.4, lashLow:.25, shadeTone:'peach', shade:.45, glit:.2, aegyo:.55 }],
  ['china', 'Trung Hoa đỏ', { lipColor:'#b3202f', lipTint:.85, lipGloss:.15, blushColor:'#c9707a', blush:.4, browTone:'dark', browFill:.65, lash:.4, lashStyle:'fox', lashDense:.45, liner:.4, cNose:.3, hNose:.25, shadeTone:'red', shade:.45, aegyo:.3 }],
  ['west', 'Tây nâu', { lipColor:'#a4474a', lipTint:.55, lipGloss:.1, blushColor:'#c9707a', blush:.35, browTone:'brown', browFill:.7, browW:.15, lensTone:'honey', lens:.6, lash:.45, lashStyle:'thick', lashDense:.4, liner:.3, cCheek:.5, cJaw:.35, cNose:.4, hCheek:.4, hNose:.3, shadeTone:'smoke', shade:.55 }],
  ['party', 'Dự tiệc', { lipColor:'#7d2338', lipTint:.8, lipGloss:.4, blushColor:'#e56f95', blush:.45, browTone:'dark', browFill:.65, lensTone:'gray', lens:.55, lash:.5, lashStyle:'thick', lashDense:.5, lashLow:.2, liner:.5, cCheek:.35, cNose:.3, hCheek:.5, hNose:.4, shadeTone:'mauve', shade:.55, glit:.35, aegyo:.3 }],
  ['nude', 'Nude', { lipColor:'#c97b6b', lipTint:.7, lipGloss:.1, blushColor:'#c9707a', blush:.35, browTone:'ash', browFill:.5, lensTone:'smoke', lens:.4, lash:.3, lashStyle:'natural', lashDense:.4, cCheek:.3, cJaw:.25, hCheek:.25, shadeTone:'milk', shade:.55, aegyo:.25 }]];
const SETA = ['lipTint','lipGloss','blush','browFill','lens','shade','aegyo','lash','lashLow','liner', ...Shape.CONTOUR], SETB = ['lipColor','blushColor','browTone','browW','lensTone','shadeTone','glit','lashStyle','lashDense','lashCurl'];
const TABS = [
  { id:'auto', name:'Tự động', icon:ICON.autoAmt },
  { id:'face', name:'Mặt', icon:'M12 3c4.200 0 6.500 3 6.500 7.500S15.500 21 12 21s-6.500-6-6.500-10.500S7.800 3 12 3zM9.500 10v.5M14.500 10v.5M9.800 15.500c1.300 1 3.100 1 4.400 0', face:true, lock:true, subs:[
    ['Mặt', [s('natural','Tự nhiên','f'), s('balance','Cân đối','f'), s('slim','Má','f',1), s('jaw','Góc hàm','f',1), s('vface','Mặt chữ V','f'), s('vline','Cằm V-line','f'), s('dchin','Nọng cằm','f'), s('jowl','Mỡ dưới hàm','f'), s('chinLen','Chiều dài cằm','f',1), s('chinSharp','Đầu cằm','f',1), s('cheek','Xương gò má','f',1), s('temple','Thái dương','f',1), s('forehead','Trán','f',1), s('faceSize','Cỡ mặt','f',1), s('headSize','Cỡ đầu','g',1)]],
    ['Mắt', [s('eyeSize','Kích cỡ','f',1), s('eyeHeight','Chiều cao','f',1), s('eyeWidth','Chiều ngang','f',1), s('eyeDist','Khoảng cách','f',1), s('eyeTilt','Đuôi mắt','f',1), s('eyeInner','Khoé trong','f'), s('iris','Con ngươi','f',1), s('eyeBright','Sáng mắt','g')]],
    ['Mũi', [s('noseLift','Nâng mũi','f'), s('noseSize','Kích cỡ','f',1), s('noseLen','Độ dài','f',1), s('noseWing','Cánh','f',1), s('noseRoot','Gốc','f',1), s('noseBridge','Sống mũi','f',1), s('noseTip','Đầu mũi','f',1)]],
    ['Môi', [s('mouthSize','Kích cỡ','f',1), s('mouthWidth','Bề ngang','f',1), s('mouthTilt','Độ nghiêng','f',1), s('lipUpper','Môi trên','f',1), s('lipLower','Môi dưới','f',1), s('lipBow','Môi chữ M','f',1), s('lipRoll','Môi lật','f'), s('smile','Cười mỉm','f',1), s('teeth','Trắng răng','g',1), s('teethTone','Tông răng','g',1)]],
    ['Mày', [s('brow','Vị trí','f',1), s('browDist','Khoảng cách','f',1), s('browTilt','Đuôi mày','f',1)]]] },
  { id:'skin', name:'Da', icon:'M12 3c3.500 4.200 6 7.200 6 10.600A6 6 0 0 1 6 13.600C6 10.200 8.500 7.200 12 3zM9.300 14a2.800 2.800 0 0 0 2.700 2.800', subs:[
    ['Độ mịn', [s('smooth','Mịn da','g'), s('texture','Giữ vân da','g'), s('wrinkle','Xoá nhăn','g',1), s('dark','Quầng thâm','g'), s('shine','Bóng dầu','g')]],
    ['Nhăn', [{ lines:true }]],
    ['Màu da', [s('white','Trắng da','g',1), s('pink','Hồng hào','g',1), s('warm','Tông ấm','g',1), s('sat','Sắc độ','g',1), s('even','Đều màu','g')]],
    ['Mụn', [{ spots:true }]]] },
  { id:'makeup', name:'Trang điểm', icon:'M8 21v-8h8v8zM9.500 13V7l5-3.500V13', face:true, subs:[
    ['Trọn bộ', [{ sets:true, choice:'mkSet', list:SETS }, s('mkAmt','Độ mạnh','f')]],
    ['Son môi', [{ colors:'lipColor', list:['#c2445a','#b3202f','#d96a5b','#e06c8c','#a4474a','#7d2338','#c97b6b'] }, s('lipTint','Độ đậm','f'), s('lipGloss','Độ bóng','f')]],
    ['Má hồng', [{ colors:'blushColor', list:['#ee7f86','#f0937a','#e56f95','#c9707a'] }, s('blush','Độ đậm','f')]],
    ['Kẻ mày', [{ tones:Shape.BROW_TONE, choice:'browTone', amt:'browFill', list:BROWT }, s('browFill','Độ đậm','f'), s('browW','Độ dày','f',1)]],
    ['Kính áp tròng', [{ tones:Shape.LENS_TONE, choice:'lensTone', amt:'lens', list:LENST }, s('lens','Độ rõ','f')]],
    ['Phấn mắt', [{ tones:Shape.SHADOW_TONE, choice:'shadeTone', amt:'shade', list:SHADET }, s('shade','Độ đậm','f'), s('glit','Độ nhũ','f')]],
    ['Bọng mắt cười', [s('aegyo','Độ rõ','f')]],
    ['Tạo khối', [{ contour:true }, s('cCheek','Khối má','f'), s('cJaw','Khối hàm','f'), s('cFore','Khối trán','f'), s('cNose','Sống mũi','f'), s('hCheek','Bắt sáng má','f'), s('hNose','Bắt sáng mũi','f'), s('hFore','Bắt sáng trán, cằm','f')]],
    ['Mắt hai mí', [{ choice:'lidStyle', list:[['open','Mở đuôi'],['parallel','Song song'],['round','Cong tròn']] }, s('lid','Độ rõ','f'), s('lidHeight','Bề rộng','f')]],
    ['Lông mi', [{ choice:'lashStyle', list:[['natural','Tự nhiên'],['thick','Dày'],['doll','Búp bê'],['fox','Đuôi cáo'],['cluster','Chùm']] }, s('lash','Độ dài','f'), s('lashDense','Độ dày','f'), s('lashCurl','Độ cong','f'), s('lashLow','Mi dưới','f'), s('liner','Kẻ mắt','f')]]] },
  { id:'hair', name:'Tóc', icon:ICON.hair, subs:[
    ['Màu tóc', [{ hairs:true }, s('hair','Độ đậm','g'), s('hairShine','Độ bóng','g'), s('hairLight','Độ sáng','g',1)]]] },
  { id:'body', name:'Chỉnh dáng', icon:'M12 6.500a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM7 9h10M9 9c0 3 .8 4 .8 5.500L9 22M15 9c0 3-.8 4-.8 5.500L15 22', lock:true, subs:[
    ['Vóc dáng', [s('weight','Thân hình','p',1), s('waist','Eo','p',1), s('belly','Bụng','p',1), s('bust','Ngực','p',1), s('hip','Hông','p',1), s('arm','Tay','p',1), ...(window.Hands ? [s('handSize','Cỡ bàn tay','h',1)] : []), s('thigh','Đùi','p',1), s('calf','Bắp chân','p',1)]],
    ['Chiều cao', [s('height','Thân người','g',1), s('legLen','Chân dài','g',1), { zone:true }]],
    ['Vai và cổ', [s('shoulderSq','Vai vuông','p',1), s('shoulderW','Rộng vai','p',1), s('shoulderLv','Cân vai','p'), s('neck','Cổ','p',1), s('headSize','Cỡ đầu','p',1)]]] },
  { id:'preset', name:'Bộ lọc', icon:'M8.500 14a5 5 0 1 1 0-10 5 5 0 0 1 0 10zM15.500 14a5 5 0 1 0 0-10M12 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10z' },
  { id:'color', name:'Điều chỉnh', icon:'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400M4 12h16', subs:[
    ['Ánh sáng', [s('bright','Độ sáng','g',1), s('contrast','Tương phản','g',1), s('high','Vùng sáng','g',1), s('shadow','Vùng tối','g',1), s('fade','Phai màu','g')]],
    ['Màu sắc', [s('temp','Nhiệt độ','g',1), s('tint','Ám màu','g',1), s('satur','Bão hoà','g',1), s('vib','Độ tươi','g',1), s('hue','Sắc độ','g',1)]],
    ['Từng màu', [{ hsl:true }]],
    ['Đường cong', [{ curve:true }]],
    ['Chi tiết', [s('sharp','Độ nét','g'), s('clarity','Độ trong','g',1), s('vignette','Tối góc','g'), s('grain','Hạt phim','g')]]] },
  { id:'bg', name:'Khung cảnh', icon:'M3 19l5.500-8 4 5.500L15 13l6 6zM16.500 8.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', subs:[
    ['Làm mờ', [{ kinds:'BLUR' }, s('bgBlur','Độ mờ','g'), s('bgHl','Loé sáng','g')]],
    ['Đổi nền', [{ backs:true }, s('bgEdge','Mềm viền','g')]],
    ['Đèn bokeh', [{ kinds:'LIGHT' }, s('bgLight','Số đốm đèn','g'), s('bgBlur','Độ mờ','g')]],
    ['Ánh sáng', [{ kinds:'SCENE' }, s('scAmt','Ánh sáng','g'), s('scRange','Phạm vi','g'), s('scFace','Chiếu lên người','g')]],
    ['Màu nền', [s('bgBright','Sáng nền','g',1), s('bgSat','Đậm nhạt','g',1), s('bgTemp','Ấm lạnh','g',1), s('bgDim','Tối quanh','g')]],
    ['Vùng nét', [{ kinds:'REGION' }, s('bgSize','Cỡ vùng','g')]]] },
  { id:'erase', name:'Xoá vật', icon:'M8.500 19.500L3.800 14.800a1.800 1.800 0 0 1 0-2.600l8.400-8.400a1.800 1.800 0 0 1 2.600 0l5.400 5.400a1.800 1.800 0 0 1 0 2.600l-7.700 7.700zM8 8l8 8M8 20h12', subs:[['Xoá vật', []], ['Khắc phục', []]] },
  { id:'flash', name:'Đèn flash', icon:ICON.flash, subs:[
    ['Kiểu đèn', [{ kinds:'FLASH' }, s('flash','Độ mạnh','g')]],
    ['Chỉnh đèn', [s('flash','Độ mạnh','g'), s('flashBg','Tối nền','g'), s('flashShadow','Bóng đổ','g'), s('flashTone','Màu đèn','g',1)]]] },
  { id:'sharpen', name:'Làm nét HD', icon:'M4 6h16v12H4zM8 9.500v5M11 9.500v5M8 12h3M13.500 9.500v5c3 0 3.500-1 3.500-2.500s-.5-2.500-3.500-2.500z', subs:[
    ['Làm nét ảnh', [{ hd:true }]],
    ['Chỉnh thêm', [{ kinds:'SHARP' }, s('deblur','Làm nét','g'), s('denoise','Khử hạt','g'), s('clarity','Độ trong','g',1)]],
    ['Cỡ ảnh lưu', [{ size:true }]]] },
  { id:'brush', name:'Nắn tay', icon:'M8 12V5.500a1.500 1.500 0 0 1 3 0V11M11 10.500V4a1.500 1.500 0 0 1 3 0v6.500M14 11V5.500a1.500 1.500 0 0 1 3 0V14c0 4-2 7-6 7-3 0-4.500-1.500-6-4.500L3.500 13c.8-1 2-1 3 .3L8 15' },
  { id:'idphoto', name:'Ảnh thẻ', icon:'M5 3h14v18H5zM12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7.500 18c0-2.500 2-3.500 4.500-3.500s4.500 1 4.500 3.500', subs:[
    ['Cỡ ảnh', [{ ids:true }]], ['Kiểm tra', [{ idtest:true }]], ['Nền ảnh', [{ idbg:true }, s('bgEdge','Mềm viền','g')]], ['Áo', [{ idao:true }]], ['Tờ in', [{ sheet:true }]]] },
];
/* từng màu: tên, màu nút; khoá của ba thanh nằm trong Engine.HSL */
const HUES = [['Đỏ','#e5484d'],['Cam','#f0883e'],['Vàng','#e8c93a'],['Xanh lá','#46b35a'],['Xanh ngọc','#35bdb6'],['Xanh dương','#4a7fe8'],['Tím','#8b5cd6'],['Hồng','#e05cae']], HSL = Engine.HSL.flat();
const CHAN = [['m','Chung','#fff'],['r','Đỏ','#ff5a5f'],['g','Xanh lá','#4fd07f'],['b','Xanh dương','#6aa8ff']], MAXP = 5, REDO = 'M4 12a8 8 0 1 0 2.500-5.800M4 3v5h5', BIN = 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13';
const DEFAULTS = { lidHeight:.4, lashDense:.5, lashCurl:.5, mkAmt:.7 };
const MAIN = { browW:['browFill', 'Độ đậm'], glit:['shade', 'Độ đậm'], lidHeight:['lid', 'Độ rõ'], lashDense:['lash', 'Độ dài'], lashCurl:['lash', 'Độ dài'], flashBg:['flash', 'Độ mạnh'], flashShadow:['flash', 'Độ mạnh'], flashTone:['flash', 'Độ mạnh'] };
const GDEF = { bgHl:.5, flashBg:.4, flashShadow:.3, lockBg:1, scRange:.5, scFace:.35, bgSize:.45, bgEdge:.3, hairShine:.3 };
const CT = (...v) => Object.fromEntries(Shape.CONTOUR.map((k, i) => [k, v[i] || 0])), CONTOUR = [['Tắt', CT()], ['Tự nhiên', CT(.45, .4, .3, .35, .4, .35, .3)], ['Rõ nét', CT(.85, .75, .6, .7, .75, .7, .6)]];
const HAIR = [['Nâu hạt dẻ','#6b4230'],['Nâu lạnh','#64564e'],['Nâu đỏ','#83402c'],['Vàng mật ong','#bd8644'],['Vàng khói','#b5a283'],['Đỏ rượu','#74202f'],['Hồng','#d98aa0'],['Xanh khói','#5d788c'],['Tím khói','#806c91'],['Bạch kim','#ded7cb']];
const BACKS = [['Trắng','#ffffff'],['Xanh ảnh thẻ','#3d8bd4'],['Xám','#9da0a6'],['Be','#e7d9c4'],['Hồng','#f4c8d1']], GRADS = ['Xanh trời','Nắng hồng','Xám studio','Tím chiều'];
const SHARP = [['Tắt', { deblur:0, denoise:0 }], ['Nhẹ', { deblur:.2, denoise:0 }], ['Vừa', { deblur:.45, denoise:.1 }], ['Mạnh', { deblur:.8, denoise:.15 }], ['Ảnh tối nhiều hạt', { deblur:.45, denoise:.6 }]];
const BG = (bgShape, bgBlur, bgLight = 0, bgColor = 0) => ({ bgShape, bgBlur, bgLight, bgColor });
const BLUR = [['Tắt', BG(0, 0)], ['Mờ mịn', BG(0, .5)], ['Bokeh tròn', BG(1, .5)], ['Lục giác', BG(2, .5)], ['Trái tim', BG(3, .6)], ['Ngôi sao', BG(4, .6)], ['Bong bóng', BG(5, .55)], ['Xoáy', BG(6, .6)], ['Chuyển động', BG(7, .5)], ['Mờ tâm', BG(9, .5)], ['Giọt nước', BG(8, .6)]];
const SC = (scKind, scAmt, scRange, scFace) => ({ scKind, scAmt, scRange, scFace });
const SCENE = [['Tắt', { scKind:0 }], ['Sáng dịu', SC(1, .6, .5, .6)], ['Nắng xiên', SC(2, .7, .6, .4)], ['Ráng chiều', SC(3, .6, .5, .35)], ['Ánh nến', SC(4, .6, .5, .5)], ['Đèn neon', SC(5, .65, .5, .4)], ['Nắng qua rèm', SC(6, .6, .5, .6)], ['Tâm điểm', SC(7, .6, .5, .3)]];
const REGION = [['Theo người', { bgRegion:0 }], ['Hình tròn', { bgRegion:1 }], ['Dải ngang', { bgRegion:2 }]];
const LIGHT = [['Tắt', BG(0, 0)], ['Đèn vàng', BG(1, .5, .5, 0)], ['Đèn màu', BG(1, .5, .5, 1)], ['Đèn lục giác', BG(2, .5, .5, 0)], ['Đèn trái tim', BG(3, .5, .5, 0)], ['Đèn ngôi sao', BG(4, .5, .5, 0)]];
/* kiểu đang dùng: so hình dạng, không so độ mạnh, nên kéo thanh vẫn giữ nút sáng */
const sameBg = f => { const g = k => S.g[k] || 0, on = g('bgBlur') > 0 || g('bgLight') > 0, fo = f.bgBlur > 0; return on === fo && (!on || (g('bgShape') === f.bgShape && (g('bgLight') > 0) === (f.bgLight > 0) && (!(f.bgLight > 0) || g('bgColor') === f.bgColor))); };
/* cỡ lưu tính theo cạnh ngắn, như cách gọi 720p, 1080p */
const SIZES = [[0, 'Gốc'], [720, 'HD'], [1080, 'Full HD'], [1440, '2K'], [2160, '4K']];
let saveSize = 0;
const FLASH = [['Tắt', { flash:0 }], ['Trực diện', { flash:.6, flashBg:.4, flashShadow:.45, flashTone:-.1 }], ['Bù sáng nhẹ', { flash:.3, flashBg:0, flashShadow:0, flashTone:0 }], ['Đêm tiệc', { flash:.8, flashBg:.75, flashShadow:.4, flashTone:-.05 }], ['Máy phim', { flash:.65, flashBg:.5, flashShadow:.5, flashTone:.45 }], ['Tạp chí', { flash:.55, flashBg:.6, flashShadow:0, flashTone:-.35 }]];
const MAKEUP = ['lid','lidHeight','lidStyle','lash','lashStyle','lashDense','lashCurl','lashLow','liner','lipTint','lipColor','lipGloss','lipRoll','blush','blushColor','dchin','browFill','browW','browTone','lens','lensTone','shade','shadeTone','glit','aegyo'];

/* ---------- trạng thái ---------- */
let S, src, full, det, base, origin, comp = null, engine, field = null, tab = '', facePick = -1, before = false, group = 'Tất cả', thumbSrc, showZone = false, fileName = 'anh';
let patches = [], working = false, saving = false, modals = 0, live = false, pend = false, entry = null, entry0 = null, entrySize = 0, side = '', cur = {}, sub = {};
let history = [], hpos = -1, busy = false, opening = 0, loadId = 0, shown = 0; // opening: số tệp đang đọc, trong lúc đó không cho sửa ảnh cũ vì sắp bị thay
const brush = { mode:'push', size:.12, power:.5 };
const view = { k:1, x:0, y:0 };
const fresh = () => ({ layers:[], g:{}, faces:det ? det.faces.map(() => ({})) : [], preset:'none', presetAmt:1, zones:defaultZones(), auto:null });
function defaultZones() {
  const z = { body:[.12, .97], leg:[.55, .95] }, p = det && det.poses[0];
  if (p) { const v = i => p[i][2] > .5, hy = (p[23][1]+p[24][1])/2, ay = Math.max(p[27][1], p[28][1]), sy = (p[11][1]+p[12][1])/2;
    if (v(23) && hy < .92) z.leg = [clamp(hy+.02, .05, .93), clamp(v(27) ? ay : 1, hy+.06, 1)];
    z.body = [clamp(sy, .02, .9), z.leg[1]]; }
  return z;
}
/* mặt làm mẫu cho thanh kéo khi chọn mọi mặt: mặt đầu tiên chưa bị xoá */
const pick0 = () => facePick >= 0 ? facePick : Math.max(0, det.gone ? det.gone.indexOf(false) : 0);
const getV = d => { if (d.scope === 'h') return handGet(); if (d.scope !== 'f') return S.g[d.k] ?? GDEF[d.k] ?? 0; const f = S.faces[pick0()]; return (f && f[d.k]) ?? DEFAULTS[d.k] ?? 0; };
/* đang chỉnh mọi mặt mà mỗi mặt một mức: số của một mặt không nói thay cho cả nhóm */
const mixed = (d, k = d.k) => { if (d.scope === 'h') return handMixed(); if (d.scope !== 'f' || d.free || (facePick >= 0 && !d.all)) return false; const V = S.faces.filter((_, i) => !det.gone[i]).map(f => f[k] ?? DEFAULTS[k] ?? 0); return V.some(v => Math.abs(v-V[0]) > .004); };
/* kéo thanh phụ khi chưa chọn kiểu: tự bật kiểu đầu tiên để thanh có tác dụng */
const HAIR0 = () => { if (!S.g.hairColor) S.g.hairColor = HAIR[0][1]; if (!(S.g.hair > 0)) S.g.hair = .8; };
const NEEDS = { scAmt:'scKind', scRange:'scKind', scFace:'scKind', bgSize:'bgRegion' };
/* vùng nét chỉ thấy được khi nền có hiệu ứng: chưa có gì thì bật mờ nền */
const needBlur = () => { if (!(S.g.bgBlur > 0) && !S.g.scKind && !['bgBright','bgSat','bgTemp','bgDim'].some(k => S.g[k])) { S.g.bgBlur = .5; S.g.bgShape = S.g.bgShape || 1; } };
function setV(scope, k, v) { if (scope === 'h') handSet(v); else if (scope !== 'f') { S.g[k] = v; if (k === 'hair' && !S.g.hairColor) S.g.hairColor = HAIR[0][1]; if (k === 'hairShine' || k === 'hairLight') HAIR0(); if (NEEDS[k] && !S.g[NEEDS[k]] && v > 0) { S.g[NEEDS[k]] = 1; if (k === 'scRange' || k === 'scFace') S.g.scAmt = S.g.scAmt || .6; if (k === 'bgSize') needBlur(); } } else S.faces.forEach((f, i) => { if (facePick < 0 || facePick === i) k === 'mkAmt' ? regrade(f, i, v) : f[k] = v; }); }
/* trọn bộ: mặc một kiểu cho một mặt (không có kiểu là tẩy trang, chừa Mắt hai mí) */
const setOf = f => f && SETS.find(q => q[0] === f.mkSet), part = (L, k, v) => Math.round((L[k] || 0)*v*100)/100;
function wear(f, id, v) { for (const k of [...SETA, ...SETB, 'mkSet', 'mkAmt']) delete f[k]; const q = SETS.find(q => q[0] === id); if (!q) return; Object.assign(f, q[2], { mkSet:id, mkAmt:v }); for (const k of SETA) if (q[2][k]) f[k] = part(q[2], k, v); }
/* đổi Độ mạnh: thanh nào người dùng đã tự kéo khác đi thì giữ nguyên. So với lúc bắt đầu kéo, kẻo đang kéo mà trùng số thì bị tính nhầm */
let graded = {}; function regrade(f, i, v) {
  const h = history[hpos], q = setOf(f); if (graded.h !== h) graded = { h, F:h ? JSON.parse(h.s).faces : [] }; const o = graded.F[i], was = o && o.mkSet === f.mkSet ? o : { ...f }, p = was.mkAmt ?? DEFAULTS.mkAmt; f.mkAmt = v;
  if (q) for (const k of SETA) if (q[2][k] && Math.abs((was[k] || 0)-part(q[2], k, p)) < .004) f[k] = part(q[2], k, v);
}
/* màu phấn nhũ bật sẵn Độ nhũ, màu lì tắt đi; thanh đã tự kéo thì giữ nguyên */
const glitter = id => { const T = Shape.SHADOW_TONE; S.faces.forEach((f, i) => { if ((facePick < 0 || facePick === i) && Math.abs((f.glit || 0)-(T[f.shadeTone] || T.milk)[2]) < .004) { if (T[id][2]) f.glit = T[id][2]; else delete f.glit; } }); };
const ensure = (k, v) => S.faces.forEach((f, i) => { if ((facePick < 0 || facePick === i) && !f[k]) f[k] = v; });

/* ---------- cỡ bàn tay (js/hands.js) ----------
   S.g.handSize là mức chung. S.hands giữ mức riêng [{x, y, v}] theo chỗ của lòng bàn tay chứ không theo số thứ tự, nên nhận diện lại hay cắt ảnh vẫn đúng tay.
   det.hands: các bàn tay đã tìm thấy; chưa có nghĩa là chưa tìm, vì bộ nhận diện này chỉ tải khi cần */
const handOn = st => !!st.g.handSize || !!(st.hands && st.hands.some(o => o.v));
/* bàn tay nằm gần trọn trong các mảnh đã xoá thì thôi; chỉ đọc lại khi có mảnh mới */
let goneMemo = {}; function handGone(i) {
  if (!patches.some(p => !p.wr)) return false; if (goneMemo.p !== patches || goneMemo.h !== det.hands) {
    const f = base.full0, w = 256, h = Math.max(1, Math.round(w*f.height/f.width)), c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }), kx = w/f.width, ky = h/f.height; for (const p of patches) if (!p.wr) x.drawImage(p.c, p.x*kx, p.y*ky, p.c.width*kx, p.c.height*ky);
    const d = x.getImageData(0, 0, w, h).data; c.width = 0; goneMemo = { p:patches, h:det.hands, L:det.hands.map(H => H.filter(q => q[0] >= 0 && q[1] >= 0 && q[0] < 1 && q[1] < 1 && d[((q[1]*h|0)*w+(q[0]*w|0))*4+3] > 128).length > 13) }; }
  return goneMemo.L[i];
}
/* bàn tay để chọn: lòng bàn tay còn trong khung; cắt ảnh chỉ còn thấy ngón thì vẫn cho chỉnh tay đó */
const handList = () => { const L = (det.hands || []).map((_, i) => i).filter(i => { if (handGone(i)) return false; const [x, y, w, h] = Hands.box(det.hands[i]); return x < 1 && y < 1 && x+w > 0 && y+h > 0; }), M = L.filter(i => Hands.center(det.hands[i]).every(v => v > 0 && v < 1)); return M.length ? M : L; }, handPick = () => { const p = det.handPick ?? -1; return p >= 0 && det.hands && det.hands[p] && !handGone(p) ? p : -1; };
/* mức riêng thuộc về bàn tay nào: tay gần chỗ đã nhớ nhất, không quá xa */
const handOf = o => { let b = -1, m = 1; det.hands.forEach((H, i) => { const c = Hands.center(H), [, , w, h] = Hands.box(H), W = src.width, U = src.height, d = Math.hypot((c[0]-o.x)*W, (c[1]-o.y)*U)/(.6*Math.max(w*W, h*U)); if (d < m) { m = d; b = i; } }); return b; };
function handVals(st) { const V = det.hands.map(() => st.g.handSize || 0); for (const o of st.hands || []) { const i = handOf(o); if (i >= 0) V[i] = o.v; } return V.map((v, i) => handGone(i) ? 0 : v); }
function handGet() { if (!det.hands) return S.g.handSize || 0; const V = handVals(S), i = handPick(); return V[i >= 0 ? i : handList()[0]] || 0; }
const handMixed = () => { if (!det.hands || handPick() >= 0) return false; const V = handVals(S), L = handList(); return L.some(i => Math.abs(V[i]-V[L[0]]) > .004); };
function handSet(v) {
  const i = det.hands ? handPick() : -1; if (i < 0) { delete S.hands; if (v) S.g.handSize = v; else delete S.g.handSize; return; }
  const L = (S.hands || []).filter(o => handOf(o) !== i); if (v !== (S.g.handSize || 0)) { const c = Hands.center(det.hands[i]); L.push({ x:c[0], y:c[1], v }); } if (L.length) S.hands = L; else delete S.hands;
}
/* tìm bàn tay của ảnh đang mở. Tải mô hình thì vẫn dùng app bình thường; đang kéo dở thì đợi buông tay rồi mới tìm */
let handJob = null; const handLoad = () => handJob ? 'Đang tìm bàn tay… Lần đầu cần tải thêm khoảng 8 MB, bạn cứ làm việc khác, xong app tự bật thanh này.' : 'Chưa tải được phần tìm bàn tay. Kiểm tra mạng rồi bấm Thử lại.';
function findHands(now) {
  if (handJob) return handJob; const D = det, nb = base, id = shown, B = $('#busy'), T = 'Đang tìm bàn tay…', wait = ms => new Promise(r => setTimeout(r, ms)); D.handErr = false; let mine = false;
  handJob = (async () => {
    try {
      await Detect.loadHand(); while (!now && id === shown && (stroke || pts.size || live || pend || busy || opening || working || saving)) await wait(250);
      if (id !== shown || !nb.src0.width) return false; if (B.hidden) { mine = true; B.textContent = T; B.hidden = false; } await wait(60);
      const L = await Detect.hands(nb.src0, nb.full0, D.poses); D.hands = L; if (nb.det !== D && !nb.det.hands) nb.det.hands = L; if (nb === base && handMask()) { prepare(); engine.setField(field); } if (handOn(S)) { keep.at = null; keepSoon(); } return true; // ghi các bàn tay vào bản dở để lần sau khỏi tìm lại
    } catch (e) { console.warn('Chưa tìm được bàn tay', e); D.handErr = true; if (id === shown && S && handOn(S) && tab !== 'body') toast('Chưa tải được phần tìm bàn tay nên Cỡ bàn tay chưa hiện. Có mạng thì app tự thử lại.'); return false; }
    finally { handJob = null; if (mine && B.textContent === T && !busy && !opening && !working) B.hidden = true; if (src) { if (tab === 'body' && !live && !stroke) panel(); draw(); } }
  })(); return handJob;
}
/* phần tách người bỏ sót bàn tay thì khoá nền sẽ giữ yên luôn bàn tay: tô thêm hình bàn tay vào vùng người, chỉ dùng cho khoá nền */
function handMask() {
  if (!det.info.people || !det.hands || !det.mask || det.mask.hands === det.hands) return false; const m = det.mask, c = m.canvas, D = m.dist || (m.dist = Shape.distField(c, m.img, m.hair)), L = det.hands.filter((H, i) => !handGone(i) && Hands.lost(H, D)); m.hands = det.hands; if (!L.length) return false;
  const q = m.pre; if (q && q.hands === det.hands && q.lost === L.length) { m.dist = q.far; return true; } const t = handSeg(c, L); m.dist = Shape.distField(t, m.img, m.hair); t.width = 0; return true;
}
const handSeg = (c, L) => { const t = Shape.mk(c.width, c.height), x = t.getContext('2d', { willReadFrequently:true }); x.drawImage(c, 0, 0); x.fillStyle = '#fff'; for (const H of L) Hands.stamp(x, H, t.width, t.height); return t; };
/* tính trước khoảng cách tới người cho ảnh gốc mới nb, vừa làm vừa nhường màn hình; compose dùng lại nên không đứng máy. rest: trả về true là thôi */
async function preMask(nb, ps, rest) {
  const D = nb.det, holes = ps.filter(p => p.bg && p.hole), im = nb.src0; if (!D.info.people) return true; const c = holes.length ? cutSeg(holes, D) : D.seg, q = { p:ps, seg:D.seg, dist:await Shape.distSoon(rest, c, im, D.hair), hands:D.hands, lost:0 }; if (!q.dist) return false;
  const L = (D.hands || []).filter(H => Hands.lost(H, q.dist)); if (L.length) { const t = handSeg(c, L); q.lost = L.length; q.far = await Shape.distSoon(rest, t, im, D.hair); t.width = 0; } if (holes.length) c.width = 0; if (L.length && !q.far) return false; nb.pre = q; return true;
}
const maskOf = (canvas, img) => { const q = base.pre && base.pre.p === patches && base.pre.seg === det.seg ? base.pre : null; return { canvas, img, hair:det.hair, ...(q ? { pre:q, dist:q.dist } : {}) }; };
const handMiss = () => handOn(S) && !det.hands && !det.failed;
addEventListener('online', () => { if (src && det.handErr) { det.handErr = false; if (tab === 'body' && !live && !stroke) panel(); draw(); } });
const handBrush = c => { const b = btn(c, 'Mở Nắn tay'); b.onclick = () => { brush.mode = 'shrink'; openTab('brush'); }; return b; };
/* phần trên thanh kéo: chọn tay, ghi chú. Trả false khi chưa kéo được */
function handPanel(opts, bar, hint) {
  if (!det.hands) { if (!handJob && !det.handErr && !busy && !opening) findHands(); hint(handLoad()); if (!handJob) { const b = btn('big', 'Thử lại'); b.onclick = () => { findHands(); panel(); }; bar.append(b); } return false; }
  const L = handList(), p = handPick();
  if (!L.length) { hint('Không thấy rõ bàn tay nào trong ảnh. Bạn vào Nắn tay, chọn Thu nhỏ, chỉnh Cỡ cọ vừa bàn tay rồi chạm vài lần lên giữa bàn tay.'); bar.append(handBrush('big')); return false; }
  if (L.length > 1) for (const i of [-1, ...L]) { const b = btn('opt', i < 0 ? 'Mọi bàn tay' : 'Tay '+(i+1)); b.dataset.hand = i; b.setAttribute('aria-pressed', p === i); b.title = 'Đếm từ trái sang phải'; b.onclick = () => { det.handPick = i; panel(); ringOn(i, true); }; opts.append(b); }
  const T = Hands.tight(det.hands, seenFaces(), src.width, src.height), Q = (p < 0 ? L : [p]).map(i => T[i]), near = Q.includes('near');
  if (near || Q.includes('edge')) { hint(near ? 'Bàn tay sát mặt hoặc sát tay kia nên thanh này ít tác dụng. Muốn nhỏ thêm thì vào Nắn tay, chọn Thu nhỏ.' : 'Bàn tay sát mép ảnh nên thanh này khó thu nhỏ. Muốn nhỏ thêm thì vào Nắn tay, chọn Thu nhỏ.'); opts.append(handBrush('pill')); }
  else hint((L.length > 1 && p < 0 ? 'Chạm vào một bàn tay trên ảnh để chỉnh riêng tay đó. ' : '')+'Nền có đường thẳng thì kéo nhẹ tay sẽ đẹp hơn.');
  return true;
}

/* ---------- vẽ ---------- */
let queued = false, lastCt = '', lastMk = '', lateMk = '', lastPt = null, lastLut = null, wallT = 0, edgeIn = null, edgeWas = null, lateN = 0, lateAt = 0, neckT = 0; // wallT: -1 đang vẽ kiểu cũ vì nền sau cổ chưa xong, >0 lúc bắt đầu hiện dần
function draw() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(true); }); } }
const skinMap = () => det.info.people && det.mask ? det.mask.canvas : null; // không nhận ra người thì khỏi dùng mặt nạ
const neckFrom = () => ({ img:det.own || src, seg:skinMap(), hair:det.hair, tag:patches, base }); // nguồn để dựng lại da dưới cằm
/* phần nền dựng sẵn sau viền hàm, cổ; ms: xem Shape.wallFill, 0 là chỉ hỏi xem xong chưa */
const wallOf = ms => det.info.people && det.mask && det.mask.dist && det.faces.length ? Shape.wallFill(det.faces, { ...neckFrom(), img:det.mask.img, dist:det.mask.dist }, ms) : null;
/* bản sắp lưu có cần phần nền ấy không */
const wallDue = () => (S.g.lockBg ?? 1) > 0 && !(S.g.bgNew > 0) && !(S.g.bgBlur > 0) && S.faces.some(f => Object.values(f).some(v => typeof v === 'number' && v)) && wallOf(0) !== null;
/* soon: xem Shape.edgeField; không đưa thì tính cho đủ */
function warpOf(st, w, h, soon) {
  const body = [], face = [], F = look(st.faces), near = seenFaces(), poses = det.poses.filter((_, i) => !det.goneP[i]);
  poses.forEach(p => body.push(...Shape.bodyOps(p, st.g, w, h))); near.forEach(f => body.push(...Shape.headOps(f, poses, st.g, w, h, near)));
  det.faces.forEach((f, i) => face.push(...Shape.faceOps(f, F[i] || {}, w, h, near)));
  let edge = Shape.edgeField(det.faces, F, w, h, skinMap(), det.hair, soon); if (det.hands && handOn(st)) edge = Hands.field(det.hands, handVals(st), near, edge, w, h, (st.g.lockBg ?? 1) > 0 && det.info.people && !(st.g.bgNew > 0) ? det.mask.dist : null);
  const wall = (st.g.lockBg ?? 1) > 0 && !(st.g.bgBlur > 0) ? wallOf(0) : null; if (wall === undefined || (wall && wall.old)) idle(shown); // vừa xoá gì đó gần cổ thì dựng lại; nền làm mờ có quầng sát viền cũ nên giữ cách cũ
  return { body, face, edge, wall, lock:(st.g.lockBg ?? 1) > 0, lockS:near.length ? clamp(Math.max(...near.map(f => Shape.frame(f, w, h).fw))/Math.max(w, h)/.25, .15, 1) : 1, ...Shape.stretch(st.g, st.zones, h) };
}
const plainBack = st => !!st.id && st.g.bgNew === 1; // ảnh thẻ: nền trắng, xanh giữ đúng màu dù ảnh đang chỉnh màu
function applyTo(E, st, w, h) {
  E.hair = det.hair; E.photo = photos.get(st.g.bgPhoto); E.setLut(Presets.lut(st.preset)); E.render({ ...GDEF, ...st.g }, st.g, warpOf(st, w, h), st.presetAmt, { plain:plainBack(st) });
}
/* mấy thanh đang dùng còn thiếu phần viền hay da dưới cằm nào không; ms: xem Shape.neckFill, không đưa thì làm xong luôn */
const lacks = ms => { const F = look(S.faces), q = ms ? { ms, late:0 } : null, from = neckFrom(); let n = 0; det.faces.forEach((f, i) => { if (F[i].dchin > .3 && !Shape.neckFill(f, det.faces, from, ms, !!ms)) n++; }); Shape.edgeField(det.faces, F, src.width, src.height, skinMap(), det.hair, q); return n+(q ? q.late : 0) > 0; };
/* chờ tính xong để bản lưu luôn đủ; settle: cần ngay khung hình cuối cùng trên màn hình */
async function ready(id) { for (const t = performance.now(); lacks(performance.now()-t < 8000 ? 30 : 0);) { await new Promise(r => setTimeout(r, Shape.wallHere ? 0 : 16)); if (id !== shown || !src || !S) throw new Error('changed'); } } // luồng phụ treo thì sau 8 giây tính luôn tại chỗ
function settle() { if (!src || !S) return; lacks(); edgeIn = null; lateN = neckT = 0; lastMk = lateMk = ''; }
/* phần viền vừa tính xong thì nhập dần vào trong 0,2 giây (chỉ trên màn hình) để khuôn mặt không nhảy */
function easeIn(W, late) {
  const now = performance.now(); if (late < lateN && Shape.doneN !== lateAt) edgeIn = { from:edgeWas, t:now-16 }; lateN = late; lateAt = Shape.doneN;
  const E = W.edge, e = edgeIn; if (e) { const t = (now-e.t)/200, A = e.from; if (!E || t >= 1 || (A && A.data.length !== E.data.length)) edgeIn = null; else { const k = t*t*(3-2*t), a = A && A.data, b = E.data, d = new Float32Array(b.length); for (let i = 0; i < d.length; i++) { const z = a ? a[i] : 0; d[i] = z+(b[i]-z)*k; } W.edge = { w:E.w, h:E.h, data:d }; draw(); } }
  edgeWas = W.edge;
}
/* soon: vẽ theo lượt màn hình. Phần viền, da dưới cằm chưa xong thì vẽ tạm với những gì đã có; luồng phụ tính xong sẽ gọi vẽ lại, không có luồng phụ thì mỗi lượt làm một đoạn rồi vẽ tiếp, để tay kéo không bị khựng */
function paint(soon) {
  if (!engine || !S) return; engine.fast = PHONE && live; if (!handJob && !busy && !det.handErr && handMiss()) findHands(); // mở lại bản dở, hoàn tác qua lần cắt: ảnh đó có thể chưa tìm bàn tay
  if (before) { engine.setMakeup(empty, empty); engine.setContour(null); lateMk = ''; lastMk = lastCt = 'none'; engine.hasLut = false; engine.dirty = true;
    engine.render({}, {}, { body:[], face:[], ...Shape.stretch({}, S.zones, src.height) }, 0, { noField:true }); lastLut = null; }
  else {
    const mk = JSON.stringify(S.faces.map(f => MAKEUP.map(k => f[k])));
    if (mk !== lastMk || (patches !== lastPt && S.faces.some(f => f.dchin > 0 || f.browFill > 0 || f.lens > 0 || f.shade > 0 || f.aegyo > 0 || f.blush > 0))) {
      const from = neckFrom(), F = look(S.faces), ms = 14; // không có luồng phụ thì mỗi lượt làm chừng ấy mili giây cho từng phần
      if (soon === true && lateMk === mk && lastPt === patches && !det.faces.every((f, i) => !(F[i].dchin > .3) || Shape.neckFill(f, det.faces, from, ms, true))) { if (Shape.wallHere) draw(); } // chỉ chờ dựng nốt, chưa có gì mới để tô
      else { const now = performance.now(); from.ms = ms; if (neckT < 0) from.k = .08; else if (neckT) from.k = Math.min(1, (now-neckT)/200); lastPt = patches; const m = Shape.buildMakeup(det.faces, F, src.width, src.height, from); engine.setMakeup(...m); for (const c of m) c.width = 0;
        if (from.late) { if (from.fresh) neckT = -1; } else if (neckT < 0) neckT = now-16; else if (from.k === 1) neckT = 0; // da dưới cằm vừa dựng xong: hiện dần
        const half = from.late || neckT > 0; lastMk = half ? '' : mk; lateMk = from.late ? mk : ''; if (neckT > 0 || (from.late && Shape.wallHere)) draw(); }
    }
    const ct = JSON.stringify(S.faces.map(f => Shape.CT_KEYS.map(k => f[k] || 0)));
    if (ct !== lastCt) { const c = Shape.buildContour(det.faces, look(S.faces), src.width, src.height); engine.setContour(c); if (c) c.width = 0; lastCt = ct; }
    engine.hair = det.hair; engine.photo = photos.get(S.g.bgPhoto);
    if (S.preset !== lastLut) { engine.setLut(Presets.lut(S.preset)); lastLut = S.preset; }
    // phần nền sau cổ vừa dựng xong lúc hình đang chỉnh: hiện dần trong 0,2 giây cho khỏi giật (chỉ trên màn hình, bản lưu luôn dùng đủ)
    const Q = { ms:14, late:0 }, W = warpOf(S, src.width, src.height, Q), now = performance.now(); easeIn(W, Q.late+(lateMk ? 1 : 0)); if (Q.late && Shape.wallHere) draw(); if (W.wall === undefined) wallT = W.edge || W.face.length || W.body.length ? -1 : 0; else if (W.wall && wallT) { if (wallT < 0) wallT = now-16; const t = (now-wallT)/200; if (t < 1) { W.wallK = t; draw(); } else wallT = 0; }
    engine.render({ ...GDEF, ...S.g }, S.g, W, S.presetAmt, { plain:plainBack(S) });
  }
  deco(); layout();
}
const empty = Shape.mk(2, 2);

/* ---------- chữ, nhãn dán, nét vẽ, che mờ (js/layers.js) ----------
   Toạ độ theo ảnh kết quả; S.layZ là mức kéo dài lúc đặt, đổi chiều cao hay chân dài thì các lớp dời theo ảnh */
const knots = () => { const { ys, yo } = Shape.stretch(S.g, S.zones, 1); return [ys, yo]; };
const bend = (v, A, B) => { if (v <= A[0]) return v; for (let j = 0; j < 5; j++) if (v <= A[j+1] && A[j+1] > A[j]) return B[j]+(v-A[j])/(A[j+1]-A[j])*(B[j+1]-B[j]); return B[5]+v-A[5]; };
let layMemo = {};
function layersNow() {
  const L = S.layers || [], A = S.layZ; if (!L.length || !window.Layers) return []; const B = knots(), key = JSON.stringify(B); if (!A || JSON.stringify(A) === key) return L;
  if (layMemo.L !== L || layMemo.key !== key || layMemo.src !== src) { const w = src.width, h = src.height, h0 = h*A[1][5], h1 = h*B[1][5]; layMemo = { L, key, src, out:Layers.map(L, [w, h0], [w, h1], (x, y) => [x, bend(bend(y*A[1][5], A[1], A[0]), B[0], B[1])/B[1][5]], Math.max(w, h0)/Math.max(w, h1)) }; }
  return layMemo.out;
}
/* xem trước: canvas trong suốt đè lên ảnh, chỉ vẽ lại khi lớp đổi; có che mờ thì phải chép ảnh sang vì ô mờ lấy màu từ ảnh */
const dc = $('#deco'); let decoL = null; dc.addEventListener('contextrestored', () => { decoL = null; draw(); });
function deco() {
  splitDraw();
  const L = before ? [] : layersNow(); dc.hidden = !L.length;
  if (!L.length) { decoL = null; if (!before && dc.width > 1) dc.width = dc.height = 1; return; }
  const wet = L.some(i => i.t === 'hide'), same = dc.width === cv.width && dc.height === cv.height; if (same && !wet && L === decoL) return;
  if (!same) { dc.width = cv.width; dc.height = cv.height; } const x = dc.getContext('2d'); x.clearRect(0, 0, dc.width, dc.height); if (wet) x.drawImage(cv, 0, 0); Layers.draw(x, dc.width, dc.height, L); decoL = L;
}
async function layersOpen(tool) {
  if (!src || busy || opening || working || modal()) return; if (!window.Layers) { toast('Chưa tải được phần trang trí. Hãy tải lại trang.'); return; }
  if (pend || live) commit(); setBefore(false); settle(); paint(); const id = shown; let r; modals++;
  try { r = await Layers.open({ view:cv, items:layersNow(), tool, changed:() => keepSoon() }); } catch (e) { console.error(e); toast('Chưa mở được phần trang trí. Hãy thử lại.'); } finally { modals--; }
  if (id === shown && !r) keepSoon(); if (id !== shown || !r) return; S.layers = r; if (r.length) S.layZ = knots(); else delete S.layZ; commit(); draw();
}

/* ---------- khung nhìn ---------- */
const cv = $('#view'), stage = $('#stage');
/* so sánh hai nửa: canvas ảnh gốc, vạch kéo và nút bật cạnh con mắt */
const sp = el('canvas'), cutEl = el('div', 'cut'), cmp = el('button'); sp.id = 'split'; sp.hidden = cutEl.hidden = true; dc.after(sp); cutEl.append(el('b', '', 'Trước'), el('i'), el('b', '', 'Sau')); stage.append(cutEl);
for (const [k, v] of Object.entries({ tabindex:0, role:'slider', 'aria-label':'Vạch so sánh trước và sau', 'aria-valuemin':0, 'aria-valuemax':100 })) cutEl.setAttribute(k, v);
cmp.type = 'button'; cmp.id = 'cmp'; cmp.disabled = true; cmp.title = 'So sánh hai nửa'; cmp.setAttribute('aria-label', cmp.title); cmp.setAttribute('aria-pressed', false); cmp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M9 5.500H4v13h5M15 5.500h5v13h-5M7 12H5.500M17 12h1.500"/></svg>';
{ const g = el('div', 'duo'), e = $('#eye'); e.replaceWith(g); g.append(cmp, e); }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (src) toast('Card đồ hoạ vừa khởi động lại, đang khôi phục ảnh…'); });
/* dựng lại khung ảnh; card chưa sẵn sàng thì thử thêm vài lần */
let reviveT; function revive(n = 0) { clearTimeout(reviveT); if (cv.getContext('webgl2').isContextLost()) return;
  try { engine = new Engine(cv); if (src && S) { prepare(); engine.setField(field); if (before && (patches.length || base.hd)) engine.setSource(srcWas(), src.width, src.height, blurOf(src.width, src.height)); paint(); } }
  catch (e) { console.warn(e); if (n < 5) reviveT = setTimeout(revive, 300*(n+1), n+1); else toast('Chưa khôi phục được khung ảnh. Hãy bấm Lưu ảnh để giữ bản đang chỉnh rồi tải lại trang.'); } }
cv.addEventListener('webglcontextrestored', () => revive());
/* màn hẹp: chừa hàng nút phóng to và con mắt ở dưới để không che ảnh; xoay ngang thì các nút nằm bên cạnh ảnh */
let cut = false, cutNot = false, cutBar = null; // hàng nút cắt lúc vừa chọn ảnh, xem cutShow
const LAND = matchMedia('(max-height:500px) and (orientation:landscape)'), viewH = () => { const h = stage.clientHeight-(stage.clientWidth < 600 && !LAND.matches ? 46 : 0); return cutBar && !cutBar.hidden ? Math.min(h, cutBar.offsetTop) : h; };
function layout() {
  const W = stage.clientWidth, H = viewH(), pad = Math.min(W, H) < 600 ? 8 : 28, f = Math.max(.01, Math.min((W-pad*2)/cv.width, (H-pad*2)/cv.height));
  const k = f*view.k, w = cv.width*k, h = cv.height*k, mk = $('#mark');
  cv.style.width = w+'px'; cv.style.height = h+'px';
  cv.style.transform = `translate(${(W-w)/2+view.x}px,${(H-h)/2+view.y}px)`;
  for (const c of [mk, dc, sp]) { c.style.width = cv.style.width; c.style.height = cv.style.height; c.style.transform = cv.style.transform; }
  $('#zoomv').textContent = Math.round(view.k*100)+'%'; splitPlace((W-w)/2+view.x, w, W); srcMark((W-w)/2+view.x, (H-h)/2+view.y, w, h); ringMark((W-w)/2+view.x, (H-h)/2+view.y, w, h);
  const z = $('#zones'); z.hidden = !(showZone && tab === 'body' && subName() === 'Chiều cao' && !before);
  if (!z.hidden) { const { ys, yo } = Shape.stretch(S.g, S.zones, src.height), map = y => { y *= src.height; for (let i = 0; i < 5; i++) if (y <= ys[i+1]+.01 && ys[i+1] > ys[i]) return (yo[i]+(y-ys[i])/(ys[i+1]-ys[i])*(yo[i+1]-yo[i])); return yo[5]; };
    [...z.children].forEach((c, i) => { c.style.top = (H-h)/2+view.y+map(S.zones.leg[i])/yo[5]*h+'px'; c.setAttribute('aria-valuenow', Math.round(S.zones.leg[i]*100)); }); }
}
new ResizeObserver(() => src && layout()).observe(stage);
function zoomAt(m, cx, cy) { const r = stage.getBoundingClientRect(), nk = clamp(view.k*m, 1, 12), q = nk/view.k, x = cx-r.left-r.width/2, y = cy-r.top-viewH()/2;
  view.x = x-(x-view.x)*q; view.y = y-(y-view.y)*q; view.k = nk; if (nk === 1) view.x = view.y = 0; layout(); }
stage.addEventListener('wheel', e => { if (!src || e.target.closest('#empty')) return; e.preventDefault(); zoomAt(Math.exp(-e.deltaY*.0016), e.clientX, e.clientY); }, { passive:false });
$('#zin').onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(1.4, r.left+r.width/2, r.top+viewH()/2); };
$('#zout').onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(1/1.4, r.left+r.width/2, r.top+viewH()/2); };
$('#zoomv').onclick = () => { view.k = 1; view.x = view.y = 0; layout(); };

const pts = new Map(); let stroke = null, pinch = 0, tapAt = null;
const local = e => { const r = cv.getBoundingClientRect(); return [(e.clientX-r.left)/r.width, (e.clientY-r.top)/r.height]; };
stage.addEventListener('pointerdown', e => {
  if (!src || e.target.closest('button,.zone,#empty')) return;
  if (split.id != null) { pts.set(split.id, split.at); split.id = null; } // đang giữ nút so sánh mà thêm ngón nữa thì thành chụm
  stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  tapAt = pts.size === 1 && e.button === 0 && !before && !busy && !opening && !working ? { x:e.clientX, y:e.clientY, t:e.timeStamp } : null;
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0]-b[0], a[1]-b[1]); dropStroke(); if (rub() === 'line') $('#cursor').hidden = true; }
  else if (pts.size > 2 || e.button !== 0 || before || busy || opening || (working && !(lineN && rub() === 'line'))) return; // nét mờ nhăn trước chưa xong vẫn quét tiếp được
  else if (rub() === 'clone') cloneDown(local(e));
  else if (rub()) { startErase(local(e), rub()); if (rub() === 'line') moveCursor(e); }
  else if (placing()) { stroke = { place:true, did:true }; place(local(e)); }
  else if (tab === 'brush') { stroke = { last:local(e) }; if (brush.mode !== 'push') { dab(local(e), [0, 0]); engine.setField(field); draw(); } }
});
stage.addEventListener('pointermove', e => {
  if (pts.size < 2 || rub() !== 'line') moveCursor(e);
  const p = pts.get(e.pointerId); if (!p) return; const n = [e.clientX, e.clientY];
  if (pts.size === 2) { pts.set(e.pointerId, n); const [a, b] = [...pts.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]); view.x += (n[0]-p[0])/2; view.y += (n[1]-p[1])/2; zoomAt(d/(pinch||d), (a[0]+b[0])/2, (a[1]+b[1])/2); pinch = d; return; }
  pts.set(e.pointerId, n);
  if (stroke && stroke.pick) return;
  if (stroke && stroke.place) place(local(e));
  else if (stroke && stroke.clone) { cloneTo(local(e)); layout(); }
  else if (stroke && stroke.mask) { markTo(local(e)); stroke.last = local(e); }
  else if (stroke) { const q = local(e), a = stroke.last, steps = clamp(Math.ceil(Math.hypot((q[0]-a[0])*cv.width, (q[1]-a[1])*cv.height)/(brush.size*Math.min(cv.width, cv.height)*.12)), 1, 120);
    const d = [(q[0]-a[0])/steps, (q[1]-a[1])/steps]; for (let i = 1; i <= steps; i++) dab([a[0]+d[0]*i, a[1]+d[1]*i], d); stroke.last = q; engine.setField(field); draw(); }
  else if (view.k > 1) { view.x += n[0]-p[0]; view.y += n[1]-p[1]; layout(); }
});
/* bỏ nét đang quét dở, ảnh về đúng bước vừa rồi */
function dropStroke() { const k = stroke; stroke = null; if (!k) return; if (k.mask) { freeStroke(k); layout(); } else if (k.did) { restore(history[hpos]); draw(); } }
const endPtr = e => { const p = tapAt; tapAt = null; pts.delete(e.pointerId);
  if (p && !stroke && !pts.size && e.type === 'pointerup' && e.timeStamp-p.t < (picking() ? 700 : 400) && Math.hypot(e.clientX-p.x, e.clientY-p.y) < 10 && !busy && !working && !before) return picking() ? pickTap(local(e)) : tapFace(local(e));
  if (!stroke || pts.size) return; if (e.type === 'pointercancel') return dropStroke();
  const k = stroke; stroke = null; if (k.pick) { clone.q = k.pick; clone.pick = false; panel(); layout(); } else if (k.clone) endClone(k); else if (k.line) runLine(k); else if (k.spot) runSpot(k); else if (k.mask) runErase(k.mask); else if (k.did) { commit(); if (tab === 'brush' || tab === 'bg') panel(); } };
stage.addEventListener('pointerup', endPtr); stage.addEventListener('pointercancel', endPtr);
stage.addEventListener('pointerleave', () => $('#cursor').hidden = true);
/* đang kéo thanh Cỡ cọ của mục Nhăn: hiện vòng cọ giữa ảnh để thấy cỡ */
let sizeT; function sizeRing() { const r = stage.getBoundingClientRect(), c = $('#cursor'); moveCursor({ clientX:r.left+r.width/2, clientY:r.top+viewH()/2, target:stage }); clearTimeout(sizeT); sizeT = setTimeout(() => { if (!stroke) c.hidden = true; }, 900); }
function moveCursor(e) { const c = $('#cursor'), on = src && (tab === 'brush' || rub()) && !before && !e.target.closest('button,.cut,#empty'); c.hidden = !on; if (!on) return;
  const r = stage.getBoundingClientRect(), d = (rub() ? rubSize[rub()]/view.k : brush.size)*Math.min(cv.clientWidth, cv.clientHeight)*2; c.style.width = c.style.height = d+'px'; c.style.left = e.clientX-r.left+'px'; c.style.top = e.clientY-r.top+'px'; }

/* cọ nắn: trường dịch chuyển lưu theo toạ độ ảnh nguồn, nên kéo chân sau khi nắn vẫn đúng chỗ */
function toSrcY(v) { const { ys, yo } = Shape.stretch(S.g, S.zones, src.height), h = src.height, Y = v*yo[5]; if (Y <= 0) return Y/h; if (Y >= yo[5]) return 1+(Y-yo[5])/h;
  for (let j = 0; j < 5; j++) if (Y <= yo[j+1] && yo[j+1] > yo[j]) return (ys[j]+(Y-yo[j])/(yo[j+1]-yo[j])*(ys[j+1]-ys[j]))/h; return 1; }
let tmp = null;
function dab(c, d) {
  if (!field) { const a = src.width/src.height; field = { w:a > 1 ? FIELD : Math.round(FIELD*a), h:a > 1 ? Math.round(FIELD/a) : FIELD }; field.data = new Float32Array(field.w*field.h*2); }
  else if (!stroke.did) field = { ...field, data:field.data.slice() };
  stroke.did = true;
  if (!tmp || tmp.length !== field.data.length) tmp = new Float32Array(field.data.length);
  const { w, h, data } = field, old = tmp, m = Math.min(cv.width, cv.height), rx = brush.size*m/cv.width, ro = brush.size*m/cv.height, ry = (toSrcY(c[1]+ro)-toSrcY(c[1]-ro))/2, c1 = toSrcY(c[1]), c0 = toSrcY(c[1]-d[1]);
  c = [c[0], c1]; d = [d[0], c1-c0];
  const samp = (x, y, k) => { x = clamp(x*w-.5, 0, w-1.001); y = clamp(y*h-.5, 0, h-1.001); const i = x|0, j = y|0, a = x-i, b = y-j, q = (I, J) => old[(Math.min(J, h-1)*w+Math.min(I, w-1))*2+k]; return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b; };
  const x0 = Math.max(0, (c[0]-rx)*w|0), x1 = Math.min(w-1, Math.ceil((c[0]+rx)*w)), y0 = Math.max(0, (c[1]-ry)*h|0), y1 = Math.min(h-1, Math.ceil((c[1]+ry)*h));
  const far = Math.ceil((Math.abs(d[1])+Math.abs(ry)*.07)*h)+2, ya = Math.max(0, y0-far)*w*2, yb = Math.min(h, y1+far+1)*w*2; if (yb > ya) tmp.set(data.subarray(ya, yb), ya); // chỉ chép các hàng cọ chạm tới
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const x = (i+.5)/w, y = (j+.5)/h, qx = x-c[0], qy = y-c[1], t = (qx/rx)**2+(qy/ry)**2; if (t >= 1) continue;
    const f = (1-t)**2, o = (j*w+i)*2; let ex, ey;
    if (brush.mode === 'undo') { data[o] = old[o]*(1-f*brush.power*.5); data[o+1] = old[o+1]*(1-f*brush.power*.5); continue; }
    if (brush.mode === 'push') { ex = -d[0]*f*(.35+brush.power*.65); ey = -d[1]*f*(.35+brush.power*.65); }
    else { const k = (brush.mode === 'grow' ? -1 : 1)*f*brush.power*.07; ex = qx*k; ey = qy*k; }
    data[o] = samp(x+ex, y+ey, 0)+ex; data[o+1] = samp(x+ex, y+ey, 1)+ey;
  }
}

/* ---------- xoá vật thể ---------- */
const rubSize = { erase:.035, spot:.015, clone:.04, line:.055 }; // bán kính cọ so với cạnh ngắn của ảnh trên màn hình
/* cách quét của mục đang mở: xoá vật, xoá mụn, mờ nhăn, chép từ chỗ khác */
const rub = () => tab === 'erase' ? (sub.erase === 1 ? 'clone' : picking() ? '' : 'erase') : tab === 'skin' && subName() === 'Mụn' ? 'spot' : tab === 'skin' && subName() === 'Nhăn' ? 'line' : '';
function freeStroke(k) { const m = $('#mark'); m.hidden = true; m.classList.remove('real', 'thin'); for (const c of [k.mask, k.vm, k.snap, k.tip]) if (c) c.width = 0; }
/* từ một điểm trên ảnh đang xem về đúng điểm trên ảnh gốc, đi ngược mọi phép nắn */
const sampleF = (F, x, y) => { x = clamp(x*F.w-.5, 0, F.w-1); y = clamp(y*F.h-.5, 0, F.h-1); const i = x|0, j = y|0, a = x-i, b = y-j, I = Math.min(i+1, F.w-1), J = Math.min(j+1, F.h-1), q = (X, Y, k) => F.data[(Y*F.w+X)*2+k];
    return [0, 1].map(k => (q(i, j, k)*(1-a)+q(I, j, k)*a)*(1-b)+(q(i, J, k)*(1-a)+q(I, J, k)*a)*b); };
function srcPoint(q, W) {
  const w = src.width, h = src.height, at = sampleF; let x = q[0], y = toSrcY(q[1]); if (field) { const d = at(field, x, y); x += d[0]; y += d[1]; } x *= w; y *= h; const bx = x, by = y;
  const run = L => { for (const o of L) { const dx = x-o[0], dy = y-o[1], a = dx*o[4]+dy*o[5], b = dy*o[4]-dx*o[5], t = (a/o[2])**2+(b/o[3])**2; if (t >= 1) continue; const k = (1-t)**2, m = (a*o[8]-o[10])*k, n = (b*o[9]-o[11])*k; x += m*o[4]-n*o[5]; y += m*o[5]+n*o[4]; } };
  run(W.body); if (W.edge) { const d = at(W.edge, x/w, y/h); x += d[0]*w; y += d[1]*h; } run(W.face);
  // hai bước cuối giống hệt FS_FINAL: khoá nền rồi chặn ở mép ảnh
  const X = x, Y = y; let mx = x-bx, my = y-by; const L = Math.hypot(mx, my)/Math.max(w, h), D = W.lock && det.info.people && !swapped() && det.mask.dist;
  if (D && L > 1e-6) { const ls = W.lockS ?? 1, [sp, sure] = at(D, x/w, y/h), gr = clamp((at(D, bx/w, by/h)[0]-sp)/L, 0, 1), t = clamp((sp-.005*ls)/(L*(2.6-1.3*gr)+.004*ls), 0, 1), u = clamp((sp-.005*ls)/(L*2+.004*ls), 0, 1);
    const a = t*t*(3-2*t), b = u < .5 ? u*4/3 : 1-(1-u)*(1-u)*4/3, k = 1-a-(Math.max(a, b)-a)*sure*(1-gr); mx *= k; my *= k; }
  const lim = (m, b, n) => { const r = Math.min(Math.abs(m)/(Math.max(m >= 0 ? n-b : b, 0)*.7+1e-4), 1e4); return b+m/Math.sqrt(Math.sqrt(1+r**4)); };
  // nền đứng yên sau viền (wall trong FS_FINAL): chạm vào nền thì lấy đúng chỗ đó, chạm vào người thì lấy chỗ đã nắn
  const A = D && W.wall && W.wall.data ? W.wall : null, cell = (x, y) => { const i = Math.floor((x/w-A.box[0])/A.box[2]*A.w), j = Math.floor((y/h-A.box[1])/A.box[3]*A.h), o = (j*A.w+i)*4; return i < 1 || j < 1 || i > A.w-2 || j > A.h-2 ? [0, 0, 0] : [A.data[o], A.data[o+1], A.data[o+2]]; };
  if (A && L*Math.max(cv.width, cv.height) > .9) { const c = cell(bx, by); if (c[2] >= 16) { const px = lim(X-bx, bx, w), py = lim(Y-by, by, h), z = cell(px, py); return at(D, px/w, py/h)[0] < .0043*(W.lockS ?? 1) || z[0] || z[1] ? [px, py] : [bx+c[0]*w, by+c[1]*h]; } }
  return [lim(mx, bx, w), lim(my, by, h)];
}
function startErase(q, kind = 'erase') {
  const m = $('#mark'); m.width = cv.width; m.height = cv.height; m.classList.toggle('thin', kind === 'line'); m.hidden = false;
  stroke = { last:q, line:kind === 'line', back:line.back, wipe:line.wipe && !line.back, amt:line.wipe ? line.hard : line.amt, spot:kind === 'spot', size:rubSize[kind], box:[1e9, 1e9, -1e9, -1e9], mask:Shape.mk(src.width, src.height), warp:warpOf(S, src.width, src.height) }; markTo(q);
}
/* cọ xoá giữ nguyên cỡ trên màn hình, nên phóng to ảnh thì quét được chỗ nhỏ hơn */
function markTo(q) {
  const m = $('#mark').getContext('2d'), k = stroke.mask.getContext('2d'), a = stroke.last, r = Math.max(2, stroke.size/view.k*Math.min(cv.width, cv.height)*2), n = Math.max(1, Math.ceil(Math.hypot((q[0]-a[0])*cv.width, (q[1]-a[1])*cv.height)/20));
  m.lineCap = k.lineCap = 'round'; m.lineWidth = r; k.lineWidth = stroke.line ? r*.8 : r+4; stroke.r = r/2; m.strokeStyle = '#ff4a7a'; k.strokeStyle = '#f00';
  m.beginPath(); m.moveTo(a[0]*cv.width, a[1]*cv.height); m.lineTo(q[0]*cv.width+.01, q[1]*cv.height); m.stroke();
  k.beginPath(); for (let i = 0; i <= n; i++) { const p = srcPoint([a[0]+(q[0]-a[0])*i/n, a[1]+(q[1]-a[1])*i/n], stroke.warp); i ? k.lineTo(p[0]+.01, p[1]) : k.moveTo(p[0], p[1]); grow(stroke.box, p, r/2+3); } k.stroke();
}
const grow = (b, p, r) => { b[0] = Math.min(b[0], p[0]-r); b[1] = Math.min(b[1], p[1]-r); b[2] = Math.max(b[2], p[0]+r); b[3] = Math.max(b[3], p[1]+r); };
/* xoá mụn: chỉ tính trên một ô nhỏ quanh chỗ chạm nên nhanh */
async function runSpot(k) {
  if (!window.Spots) { freeStroke(k); toast('Chưa tải được phần xoá mụn. Hãy tải lại trang.'); return; }
  working = true; syncBar(); panel(); const id = shown, B = $('#busy'), slow = setTimeout(() => { if (working && id === shown) { B.textContent = 'Đang xoá…'; B.hidden = false; } }, 350); await new Promise(r => setTimeout(r, 20));
  try { const F = full.width/src.width, G = full.height/src.height, b = k.box, big = Math.max(b[2]-b[0], b[3]-b[1])*F > 600, p = big ? await Erase.run(full, k.mask, null) : await Spots.heal(full, [b[0]*F, b[1]*G, b[2]*F, b[3]*G], c => { c.scale(F, G); c.drawImage(k.mask, 0, 0); });
    if (id === shown && p) { p.bg = false; patches = [...patches, p]; compose(); working = false; commit(); } }
  catch (e) { console.error(e); if (id === shown) toast(e.message === 'erase-big' ? 'Vùng quét quá lớn. Hãy chạm từng nốt nhỏ.' : 'Chưa xoá được chỗ này. Hãy thử lại.'); }
  clearTimeout(slow); if (id !== shown) { k.mask.width = 0; if (working) { working = false; panel(); syncBar(); } return; }
  working = false; paint(); freeStroke(k); B.hidden = true; panel(); syncBar();
}
/* ---------- mờ nhăn bằng cọ (js/lines.js) ----------
   Mỗi nét là một mảnh vá có dấu wr. Luôn tính từ ảnh chưa mờ nhăn (ảnh gốc của bước cùng các mảnh vá khác), nên chạm lại chỉ đậm dần tới một mức và Trả lại lấy đúng ảnh cũ.
   lineN: số nét đang chờ tính; nét ngắn tính xong ngay trong lúc nhấc tay */
const line = { amt:.6, back:false, wipe:false, hard:1 }; let lineN = 0, lineJob = Promise.resolve();
const lineNow = ([x, y, w, h]) => { const c = Shape.mk(w, h); c.getContext('2d', { willReadFrequently:true }).drawImage(full, -x, -y); return c; };
const lineRef = ([x, y, w, h], all) => { const c = Shape.mk(w, h), q = c.getContext('2d', { willReadFrequently:true }); q.drawImage(base.full0, -x, -y); for (const p of patches) if (!p.wr || (!all && p.wipe)) q.drawImage(p.c, p.x-x, p.y-y); return c; }; // Trả lại (all) lấy ảnh trước mọi nét; Mờ nhăn thì giữ các chỗ đã xoá hẳn
const breath = () => { const ch = new MessageChannel(); let t = performance.now(); return () => performance.now()-t < 24 ? null : new Promise(r => { ch.port1.onmessage = () => { t = performance.now(); r(); }; ch.port2.postMessage(0); }); };
/* các mảnh mờ nhăn chồng nhau nhiều thì gộp lại cho nhẹ bộ nhớ */
function addLine(p) {
  let i = patches.length; while (i && patches[i-1].wr) i--; const L = [...patches.slice(i), p], px = L.reduce((a, q) => a+q.c.width*q.c.height, 0), x = Math.min(...L.map(q => q.x)), y = Math.min(...L.map(q => q.y)), w = Math.max(...L.map(q => q.x+q.c.width))-x, h = Math.max(...L.map(q => q.y+q.c.height))-y;
  if (L.length > 2 && px > 4e6 && w*h < px*.6) { const c = Shape.mk(w, h), q = c.getContext('2d', { willReadFrequently:true }), rest = patches.slice(0, i); for (const o of L) q.drawImage(o.c, o.x-x, o.y-y); p.c.width = 0; if (comp && comp.p === patches) comp.p = rest; patches = [...rest, { ...p, wipe:L.some(o => o.wipe), x, y, c }]; }
  else patches = [...patches, p];
}
function runLine(k) {
  if (!window.Lines) { freeStroke(k); toast('Chưa tải được phần mờ nhăn. Hãy tải lại trang.'); return; }
  const id = shown, go = () => oneLine(k, id); return lineN++ ? lineJob = lineJob.then(go) : lineJob = go();
}
async function oneLine(k, id) {
  if (id !== shown) { k.mask.width = 0; if (!--lineN && working) { working = false; panel(); syncBar(); } return; } // nét còn xếp hàng của ảnh trước, ảnh khác đã mở
  const F = full.width/src.width, G = full.height/src.height, b = k.box, fw = Math.max(0, ...seenFaces().map(f => Shape.frame(f, full.width, full.height).fw)) || Math.min(full.width, full.height)*.5, big = ((b[2]-b[0])*F/fw+.15)*((b[3]-b[1])*G/fw+.15) > .28; let say = '', slow = 0;
  working = true; if (big) { syncBar(); slow = setTimeout(() => { if (working && id === shown) { $('#busy').textContent = k.back ? 'Đang trả lại…' : k.wipe ? 'Đang xoá nếp…' : 'Đang mờ nhăn…'; $('#busy').hidden = false; } }, 350); }
  try { const p = k.back && !patches.some(q => q.wr) ? { none:'back' } : await Lines.run({ full, ref:k.wipe ? lineNow : q => lineRef(q, k.back), wipe:k.wipe, mask:k.mask, area:[b[0]*F, b[1]*G, b[2]*F, b[3]*G], r:k.r*F, amt:k.amt, back:k.back, faces:seenFaces(), people:det.info.people, seg:det.mask && det.mask.canvas, hair:det.hair, rest:big ? breath() : null });
    if (id === shown && p.c) { if (p.sight) say = 'Chỗ này sát kính nên app giữ nguyên.'; addLine(p); compose(); commit(); }
    else if (p.none) { const hit = patches.some(q => q.wr && q.x < b[2]*F && q.y < b[3]*G && q.x+q.c.width > b[0]*F && q.y+q.c.height > b[1]*G); say = { back:'Chỗ này chưa mờ nhăn nên không có gì để trả lại.', skin:'App không thấy da ở chỗ này nên giữ nguyên.', glass:'Chỗ này sát kính nên app giữ nguyên.', smooth:hit ? 'Chỗ này đã mờ hết mức.' : 'Không thấy nếp nhăn nào rõ ở chỗ này.' }[p.none] || ''; } }
  catch (e) { if (id === shown) { console.error(e); say = 'Chưa mờ được nếp nhăn này. Hãy thử lại.'; } }
  clearTimeout(slow); lineN--; k.mask.width = 0; if (id !== shown) { if (!lineN && working) { working = false; panel(); syncBar(); } return; }
  if (!stroke) $('#mark').hidden = true; if (!lineN) { working = false; if (slow) $('#busy').hidden = true; syncBar(); } if (say) toast(say); draw();
}
/* tìm và xoá mọi nốt trong một bước lịch sử */
async function autoSpots() {
  if (busy || opening || working || !src) return; if (!window.Spots) { toast('Chưa tải được phần xoá mụn. Hãy tải lại trang.'); return; }
  const F = seenFaces(); if (!F.length) { toast('Không tìm thấy khuôn mặt. Hãy chạm từng nốt để xoá.'); return; }
  if (pend || live) commit(); setBefore(false); working = true; syncBar(); panel(); const id = shown, B = $('#busy'); B.textContent = 'Đang tìm mụn…'; B.hidden = false; await new Promise(r => setTimeout(r, 40)); let say = '';
  try { const { spots, small } = await Spots.find(full, F, det.seg, det.hair); let L = [];
    if (id === shown && spots.length) { B.textContent = `Đang xoá ${spots.length} nốt…`; L = await Spots.healAll(full, spots, () => { if (id !== shown) throw new Error('gone'); }); }
    if (id === shown) { if (L.length) { patches = [...patches, ...L]; compose(); working = false; commit(); } say = L.length ? `Đã xoá ${spots.length} nốt. Nốt nào còn sót thì chạm vào để xoá.` : small ? 'Mặt trong ảnh nhỏ quá nên không tự tìm được. Hãy chạm từng nốt để xoá.' : 'Không thấy nốt mụn nào rõ. Hãy chạm từng nốt để xoá.'; } }
  catch (e) { if (id === shown) { console.error(e); say = 'Chưa xoá được mụn. Hãy thử lại.'; } }
  working = false; if (id === shown) { B.hidden = true; draw(); } if (say) toast(say); panel(); syncBar();
}

/* ---------- khắc phục: chép từ chỗ khác ----------
   clone.q: chỗ lấy mẫu trên ảnh đang xem. Mỗi nét bắt đầu lại từ chỗ đó và đi song song với tay */
const clone = { q:null, pick:false, soft:.6 };
/* vòng mảnh báo mặt vừa chọn: chỉ là khung vẽ đè trên màn hình, không nằm trong ảnh */
const ringEl = el('div'); ringEl.id = 'ring'; ringEl.hidden = true; $('#stage').append(ringEl); let ringT = 0, ringI = -1, ringH = false; // ringH: vòng cho bàn tay
function faceBox(i) { const L = det.faces[i].slice(0, 468), X = L.map(p => p[0]), Y = L.map(p => p[1]), x = Math.min(...X), y = Math.min(...Y); return [x, y, Math.max(...X)-x, Math.max(...Y)-y]; }
function ringMark(X, Y, w, h) {
  if (ringEl.hidden) return; if (!src || !(ringH ? det.hands || [] : det.faces)[ringI]) { ringEl.hidden = true; return; }
  const [x, y, a, b] = ringH ? Hands.box(det.hands[ringI]) : faceBox(ringI), { ys, yo } = Shape.stretch(S.g, S.zones, src.height), at = v => { v *= src.height; for (let j = 0; j < 5; j++) if (v <= ys[j+1] && ys[j+1] > ys[j]) return (yo[j]+(v-ys[j])/(ys[j+1]-ys[j])*(yo[j+1]-yo[j]))/yo[5]; return 1; }, t = at(y-b*.14), e = at(y+b*1.05);
  Object.assign(ringEl.style, { left:X+(x-a*.08)*w+'px', top:Y+t*h+'px', width:a*1.16*w+'px', height:(e-t)*h+'px' });
}
function ringOn(i, hand = false) { clearTimeout(ringT); ringI = i; ringH = hand; ringEl.hidden = i < 0; if (i < 0) return; ringEl.dataset.n = i+1; layout(); ringT = setTimeout(() => { ringEl.hidden = true; }, 1100); }
/* chạm nhanh lên một khuôn mặt cũng như bấm nút Mặt của người đó */
function tapFace(q) {
  const [x, y] = srcPoint(q, warpOf(S, src.width, src.height)); let best = null, near = 1;
  for (const b of $('#panel').querySelectorAll('.opt[data-face]')) { const i = +b.dataset.face; if (i < 0) continue; const [X, Y, w, h] = faceBox(i), r = Math.hypot((x/src.width-X-w/2)/(w*.6), (y/src.height-Y-h*.46)/(h*.64)); if (r < near) { near = r; best = b; } }
  for (const b of $('#panel').querySelectorAll('.opt[data-hand]')) { const i = +b.dataset.hand; if (i < 0) continue; const [X, Y, w, h] = Hands.box(det.hands[i]), W = src.width, H = src.height, p = Math.max(w*W, h*H)*.12, r = Math.hypot((x-(X+w/2)*W)/(w*W*.6+p), (y-(Y+h/2)*H)/(h*H*.6+p)); if (r < near) { near = r; best = b; } }
  if (best) best.click();
}
const srcEl = el('div'); srcEl.id = 'srcmark'; srcEl.hidden = true; $('#stage').append(srcEl);
function srcMark(X, Y, w, h) {
  const on = !srcEl.hidden || clone.q; if (!on) return; const q = clone.q; srcEl.hidden = !q || !src || before || rub() !== 'clone'; if (srcEl.hidden) return;
  const k = stroke && stroke.clone ? stroke : null, x = q[0]+(k ? k.last[0]-k.from[0] : 0), y = q[1]+(k ? k.last[1]-k.from[1] : 0), d = Math.max(18, rubSize.clone/view.k*Math.min(w, h)*2);
  srcEl.style.width = srcEl.style.height = d+'px'; srcEl.style.left = X+x*w+'px'; srcEl.style.top = Y+y*h+'px';
}
function cloneDown(q) {
  if (q[0] < 0 || q[1] < 0 || q[0] > 1 || q[1] > 1) return;
  if (!clone.q || clone.pick) { stroke = { pick:q }; return; } // chọn khi nhấc tay, để chụm hai ngón không chọn nhầm
  settle(); const m = $('#mark'), W = warpOf(S, src.width, src.height), a = srcPoint(clone.q, W), b = srcPoint(q, W), snap = Shape.mk(cv.width, cv.height), tip = Shape.mk(128, 128), t = tip.getContext('2d'), g = t.createRadialGradient(64, 64, 0, 64, 64, 64), hard = 1-clone.soft*.95;
  paint(); snap.getContext('2d').drawImage(cv, 0, 0); m.width = cv.width; m.height = cv.height; m.classList.add('real'); m.hidden = false;
  g.addColorStop(0, '#000'); for (let i = 0; i <= 10; i++) { const x = i/10; g.addColorStop(Math.min(1, hard+(1-hard)*x), `rgba(0,0,0,${((1-x*x*(3-2*x))**2).toFixed(3)})`); } t.fillStyle = g; t.fillRect(0, 0, 128, 128);
  stroke = { clone:true, from:q, last:q, warp:W, snap, tip, off:[a[0]-b[0], a[1]-b[1]], box:[1e9, 1e9, -1e9, -1e9], mask:Shape.mk(src.width, src.height), vm:Shape.mk(cv.width, cv.height) }; cloneTo(q, true); layout();
}
function cloneTo(q, first) {
  const k = stroke, a = k.last, r = Math.max(2, rubSize.clone/view.k*Math.min(cv.width, cv.height)), D = [1e9, 1e9, -1e9, -1e9], V = k.vm.getContext('2d'), M = k.mask.getContext('2d'), n = first ? 1 : clamp(Math.ceil(Math.hypot((q[0]-a[0])*cv.width, (q[1]-a[1])*cv.height)/(r*.15)), 1, 300);
  for (let i = 1; i <= n; i++) { const x = a[0]+(q[0]-a[0])*i/n, y = a[1]+(q[1]-a[1])*i/n, p = srcPoint([x, y], k.warp), v = [x*cv.width, y*cv.height]; V.drawImage(k.tip, v[0]-r, v[1]-r, 2*r, 2*r); M.drawImage(k.tip, p[0]-r, p[1]-r, 2*r, 2*r); grow(D, v, r+1); grow(k.box, p, r+1); }
  k.last = q; const m = $('#mark').getContext('2d'); m.save(); m.beginPath(); m.rect(Math.floor(D[0]), Math.floor(D[1]), Math.ceil(D[2]-D[0])+1, Math.ceil(D[3]-D[1])+1); m.clip(); m.clearRect(0, 0, cv.width, cv.height); m.drawImage(k.vm, 0, 0); m.globalCompositeOperation = 'source-in'; m.drawImage(k.snap, (k.from[0]-clone.q[0])*cv.width, (k.from[1]-clone.q[1])*cv.height); m.restore();
}
function endClone(k) {
  const F = full.width/src.width, G = full.height/src.height, X = Math.max(0, Math.floor(k.box[0]*F)), Y = Math.max(0, Math.floor(k.box[1]*G)), w = Math.min(full.width, Math.ceil(k.box[2]*F))-X, h = Math.min(full.height, Math.ceil(k.box[3]*G))-Y;
  if (w > 0 && h > 0) { const c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(full, -X-Math.round(k.off[0]*F), -Y-Math.round(k.off[1]*G)); x.globalCompositeOperation = 'destination-in'; x.imageSmoothingQuality = 'high'; x.drawImage(k.mask, -X, -Y, full.width, full.height);
    patches = [...patches, { x:X, y:Y, c, bg:false, hole:null }]; compose(); commit(); }
  paint(); freeStroke(k); layout(); panel();
}
/* ---------- xoá người phía sau, chạm để chọn vật (js/pick.js) ----------
   pk.L: các món đã khoanh, tính theo điểm ảnh của full. Món nào keep thì giữ lại, còn lại sẽ xoá. pk.who: ảnh đang xem, mỗi điểm là số thứ tự của món nằm ở đó */
const pk = { tap:false, seen:null, L:null, who:null, w:0, h:0, at:[], n:0 }, picking = () => tab === 'erase' && !sub.erase && (pk.tap || !!pk.L);
function pickOff() { if (!pk.L) return; if (window.Pick) Pick.free(pk.L); pk.L = pk.who = null; pk.n++; const m = $('#mark'); m.hidden = true; m.classList.remove('real'); m.width = m.height = 1; }
let pickT = 0; const pickFree = (t = 0) => { clearTimeout(pickT); pickT = setTimeout(() => { if (working) return pickFree(5000); if (window.Lite) Lite.free('find', 'touch', ...(Detect.cpu ? [] : ['seg'])); }, t); };
function pickDraw() {
  const L = pk.L, m = $('#mark'), k = Math.min(1, 1000/Math.max(cv.width, cv.height)), w = pk.w = Math.max(1, Math.round(cv.width*k)), h = pk.h = Math.max(1, Math.round(cv.height*k)); if (!L) return;
  // từng món theo ảnh gốc, rồi dời sang ảnh đang xem vì người có thể đã được nắn
  const q = Math.min(1, 1000/Math.max(src.width, src.height)), a = Math.round(src.width*q), b = Math.round(src.height*q), id = new Uint8Array(a*b), t = Shape.mk(a, b), x = t.getContext('2d', { willReadFrequently:true });
  L.map((o, i) => [o, i]).sort((u, v) => v[0].S-u[0].S).forEach(([o, i]) => { const l = Math.max(0, Math.floor(o.X*a/full.width)), y = Math.max(0, Math.floor(o.Y*b/full.height)), W = Math.min(a, Math.ceil((o.X+o.S)*a/full.width))-l, H = Math.min(b, Math.ceil((o.Y+o.S)*b/full.height))-y; if (W < 1 || H < 1) return; x.clearRect(0, 0, a, b); Pick.draw(x, o, a/full.width, b/full.height, 0, !o.keep); const d = x.getImageData(l, y, W, H).data; for (let j = 0; j < W*H; j++) if (d[j*4+3] > 110) id[(y+(j/W|0))*a+l+j%W] = i+1; }); t.width = 0;
  const G = 16, gw = Math.ceil(w/G)+1, gh = Math.ceil(h/G)+1, P = new Float32Array(gw*gh*2), warp = warpOf(S, src.width, src.height); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const z = srcPoint([i*G/w, j*G/h], warp); P[(j*gw+i)*2] = z[0]*q; P[(j*gw+i)*2+1] = z[1]*q; }
  const who = pk.who = new Uint8Array(w*h), box = L.map(() => [1e9, 1e9, -1, -1]);
  for (let y = 0; y < h; y++) { const j = y/G|0, v = y/G-j; for (let x = 0; x < w; x++) { const i = x/G|0, u = x/G-i, o = (j*gw+i)*2, f = k => (P[o+k]*(1-u)+P[o+2+k]*u)*(1-v)+(P[o+gw*2+k]*(1-u)+P[o+gw*2+2+k]*u)*v, X = f(0)|0, Y = f(1)|0; if (X < 0 || Y < 0 || X >= a || Y >= b) continue; const n = id[Y*a+X]; if (!n) continue; who[y*w+x] = n; const B = box[n-1]; if (x < B[0]) B[0] = x; if (x > B[2]) B[2] = x; if (y < B[1]) B[1] = y; if (y > B[3]) B[3] = y; } }
  m.width = w; m.height = h; const c = m.getContext('2d'), I = c.createImageData(w, h), D = I.data, unit = w/Math.max(1, cv.clientWidth/view.k), e = Math.max(1, Math.round(1.4*unit));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w+x, n = who[i]; if (!n) continue; const keep = L[n-1].keep, rim = x < e || y < e || x >= w-e || y >= h-e || who[i-e] !== n || who[i+e] !== n || who[i-e*w] !== n || who[i+e*w] !== n, o = i*4; D[o] = 255; D[o+1] = keep ? 255 : rim ? 255 : 74; D[o+2] = keep ? 255 : rim ? 255 : 122; D[o+3] = rim ? 235 : keep ? 0 : 150; }
  c.putImageData(I, 0, 0); const r = 10*unit; c.lineWidth = 2*unit; c.lineCap = c.lineJoin = 'round';
  pk.at = L.map((o, i) => { const B = box[i]; if (B[2] < 0) return null; const x = clamp((B[0]+B[2])/2, r+2, w-r-2), y = clamp(B[1]-r-3*unit, r+2, h-r-2); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = o.keep ? '#fff' : '#ff4a7a'; c.fill(); c.strokeStyle = o.keep ? '#111' : '#fff'; c.beginPath(); if (o.keep) { c.moveTo(x-r*.42, y+r*.02); c.lineTo(x-r*.1, y+r*.36); c.lineTo(x+r*.45, y-r*.32); } else { c.moveTo(x-r*.35, y-r*.35); c.lineTo(x+r*.35, y+r*.35); c.moveTo(x+r*.35, y-r*.35); c.lineTo(x-r*.35, y+r*.35); } c.stroke(); return [x, y]; });
  m.classList.remove('thin'); m.classList.add('real'); m.hidden = before; layout();
}
/* món nằm dưới ngón tay, hoặc gần ngón tay nhất trong khoảng 18 điểm màn hình */
function pickHit(q) {
  if (!pk.L || !pk.who) return -1; const { w, h, who } = pk, x = q[0]*w, y = q[1]*h, r = 18*w/Math.max(1, cv.clientWidth); let best = -1, d = r*r;
  const on = x >= 0 && y >= 0 && x < w && y < h ? who[(y|0)*w+(x|0)] : 0; if (on) return on-1;
  pk.at.forEach((p, i) => { if (p) { const e = (p[0]-x)**2+(p[1]-y)**2; if (e < d) { d = e; best = i; } } });
  for (let v = Math.max(0, y-r|0); v < Math.min(h, y+r); v++) for (let u = Math.max(0, x-r|0); u < Math.min(w, x+r); u++) { const n = who[v*w+u]; if (n) { const e = (u-x)**2+(v-y)**2; if (e < d) { d = e; best = n-1; } } }
  return best;
}
/* chạy một việc có báo tiến độ; ảnh khác đã mở thì bỏ */
async function pickJob(first, fn) {
  if (busy || opening || working || !src) return; if (!window.Pick) { toast('Chưa tải được phần tìm người. Hãy tải lại trang.'); return; }
  if (pend || live) commit(); setBefore(false); clearTimeout(pickT); working = true; syncBar(); panel(); const id = shown, B = $('#busy'); B.textContent = first; B.hidden = false; await new Promise(r => setTimeout(r, 40)); let say = '';
  try { say = await fn(t => { if (id === shown) B.textContent = t; }, () => id !== shown) || ''; } catch (e) { if (id === shown) { console.error(e); say = /fetch|network|load|import|model/i.test(e.message || '') ? 'Chưa tải được bộ tìm người. Hãy kiểm tra mạng rồi thử lại.' : 'Chưa làm được với ảnh này. Hãy thử lại.'; } }
  working = false; if (id === shown) { B.hidden = true; if (pk.L) pickDraw(); draw(); } if (say && id === shown) toast(say); panel(); syncBar(); pickFree(90000);
}
const pickPeople = () => pickJob('Đang tìm người phía sau…', async (step, gone) => {
  pickOff(); if (PHONE) Detect.free(); const load = setTimeout(() => step('Đang tải bộ tìm người, lần đầu hơi lâu…'), 2500);
  let r; try { r = await Pick.people(full, seenFaces(), (a, b) => { clearTimeout(load); step(b ? `Đang khoanh người ${a}/${b}…` : 'Đang tìm người phía sau…'); }, gone); } finally { clearTimeout(load); }
  if (gone()) { Pick.free(r.items); return; } const n = r.items.filter(o => !o.keep).length;
  if (!r.items.length || !n) { Pick.free(r.items); pk.tap = true; return r.items.length ? 'Không thấy ai ở phía sau. Nếu còn sót, hãy chạm vào người đó.' : 'Không tìm thấy người trong ảnh. Hãy chạm vào chỗ muốn xoá.'; }
  pk.seen = { b:base, L:r.boxes }; for (const o of r.items) o.main = o.keep; pk.L = r.items; pk.tap = true; return r.more ? `Ảnh đông quá nên chọn trước ${n} người. Xoá xong hãy bấm tìm lần nữa.` : ''; });
function pickTap(q) {
  const i = pickHit(q); if (i >= 0) { const o = pk.L[i]; if (o.tap) { Pick.free([o]); pk.L.splice(i, 1); if (!pk.L.length) pickOff(); } else o.keep = !o.keep; if (pk.L) pickDraw(); panel(); return; }
  if (q[0] < 0 || q[1] < 0 || q[0] > 1 || q[1] > 1) return; const p = srcPoint(q, warpOf(S, src.width, src.height));
  return pickJob('Đang khoanh…', async (step, gone) => { const load = setTimeout(() => step('Đang tải bộ khoanh vật, lần đầu hơi lâu…'), 2500); let o; try { o = await Pick.at(full, clamp(p[0]/src.width, 0, 1), clamp(p[1]/src.height, 0, 1), gone); } finally { clearTimeout(load); }
    if (gone()) { if (o && o.c) Pick.free([o]); return; } if (!o) return 'Chưa khoanh được chỗ này. Hãy chạm vào giữa vật, hoặc dùng Quét tay.'; if (o.big) return 'Chỗ vừa chạm là cả một mảng nền lớn. Hãy phóng to rồi chạm đúng vào vật.'; (pk.L = pk.L || []).push(o); });
}
/* chỗ không được chép sang: người giữ lại, người khác đang chờ xoá, và mọi người mà app đã tách được */
function pickAvoid(now, rest, kx, ky) {
  const c = Shape.mk(src.width, src.height), x = c.getContext('2d', { willReadFrequently:true });
  if (det.info.people && det.mask) { const s = det.mask.canvas, t = Shape.mk(s.width, s.height), y = t.getContext('2d'); y.drawImage(s, 0, 0); const I = y.getImageData(0, 0, t.width, t.height); for (let i = 0; i < I.data.length; i += 4) I.data[i+3] = I.data[i+1] > 128 ? 255 : 0; y.putImageData(I, 0, 0); x.drawImage(t, 0, 0, c.width, c.height); t.width = 0; x.globalCompositeOperation = 'destination-out'; for (const o of now) Pick.draw(x, o, kx, ky, Math.max(6, o.S*kx*.03)); x.globalCompositeOperation = 'source-over'; }
  // ai không nằm trong mặt nạ (người nhỏ ở xa) thì chặn theo khung, trừ chính người đang xoá
  const W = c.width, H = c.height, t = Shape.mk(W, H), y = t.getContext('2d'); for (const b of pk.seen && pk.seen.b === base ? pk.seen.L : []) if (!now.some(o => Lite.iou(o.box, b) > .35 || Lite.over(o.box, b) > b.w*b.h*.75)) y.fillRect(b.x*W-2, b.y*H-2, b.w*W+4, b.h*H+4); x.drawImage(t, 0, 0); t.width = 0;
  for (const o of rest) Pick.draw(x, o, kx, ky, 3, !o.keep); return c;
}
/* món nằm trên người đang giữ (huy hiệu trên áo, túi xách) thì lấp bằng chính người đó */
function pickOn(o, kx, ky) { if (!o.tap || !det.info.people || !det.mask) return false; const n = 128, c = Shape.mk(n, n), x = c.getContext('2d', { willReadFrequently:true }), s = det.mask.canvas, a = s.width/full.width, b = s.height/full.height; x.drawImage(o.c, 0, 0, n, n); const A = x.getImageData(0, 0, n, n).data; x.clearRect(0, 0, n, n); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.drawImage(s, o.X*a, o.Y*b, o.S*a, o.S*b, 0, 0, n, n); const B = x.getImageData(0, 0, n, n).data; c.width = 0; let p = 0, q = 0; for (let i = 0; i < A.length; i += 4) if (A[i+3] > 127) { p++; if (B[i+1] > 128) q++; } return q > p*.5; }
const pickErase = () => { const go = (pk.L || []).filter(o => !o.keep); if (!go.length) return; return pickJob('Đang xoá…', async (step, gone) => {
  const L = pk.L, keep = L.filter(o => o.keep), F = src.width/full.width, H = src.height/full.height, on = go.filter(o => pickOn(o, F, H)), jobs = [...on.map(o => [o]), ...Pick.groups(go.filter(o => !on.includes(o)))], was = patches; let left = go.slice(), bad = []; $('#mark').hidden = true; pk.L = null; // đang xoá thì cất hình khoanh
  if (on.length < go.length && !(pk.seen && pk.seen.b === base)) try { pk.seen = { b:base, L:await Pick.others(full, gone) }; } catch (e) { if (gone()) { Pick.free(L); return; } console.warn(e); }
  try { for (let i = 0; i < jobs.length; i++) { const J = jobs[i], own = on.includes(J[0]); if (jobs.length > 1) step(`Đang xoá ${i+1}/${jobs.length}…`);
    const m = Shape.mk(src.width, src.height), x = m.getContext('2d', { willReadFrequently:true }); for (const o of J) Pick.draw(x, o, F, H, Math.max(2.5, o.S*F*.008), true); if (!own) { x.globalCompositeOperation = 'destination-out'; for (const o of keep) Pick.draw(x, o, F, H); }
    left = left.filter(o => !J.includes(o)); const no = own ? null : pickAvoid(J, [...keep, ...left], F, H);
    try { const p = await Erase.run(full, m, own ? det.mask.canvas : null, undefined, { avoid:no, level:!own, mark:det.mask && det.mask.canvas }); if (gone()) break; if (p) { patches = [...patches, p]; compose(); } } catch (e) { if (gone()) break; if (e.message !== 'erase-big') throw e; bad.push(...J); } finally { m.width = 0; if (no) no.width = 0; }
    draw(); await new Promise(r => setTimeout(r, 0)); } }
  finally { if (gone()) Pick.free(L); else { if (patches !== was) { working = false; commit(); working = true; } Pick.free(L.filter(o => !bad.includes(o))); if (bad.length) pk.L = bad; else { const m = $('#mark'); m.classList.remove('real'); m.width = m.height = 1; } } }
  if (gone()) return; return bad.length ? 'Còn chỗ lớn quá nên không đủ nền để lấp. Hãy dùng Quét tay, quét từng phần nhỏ.' : `Đã xoá ${go.every(o => !o.tap) ? go.length+' người' : go.length+' chỗ'}. Chỗ nào chưa ưng thì Quét tay lên đó.`; }); };
function erasePanel(strip, bar, hint, sizer) {
  const L = pk.L, go = L ? L.filter(o => !o.keep) : [], who = L && L.some(o => !o.tap);
  hint(working ? 'Xin chờ chút…' : L ? (who ? 'Chỗ màu hồng sẽ bị xoá. Chạm vào từng người để giữ hoặc xoá, app sót ai thì chạm thêm.' : 'Chỗ màu hồng sẽ bị xoá. Chạm thêm vật khác, hoặc chạm lại để bỏ chọn.') : pk.tap ? 'Chạm vào vật muốn xoá, app tự khoanh hết vật đó.' : 'Quét kín vật muốn xoá rồi thả tay. Phóng to ảnh để xoá chỗ nhỏ.');
  const add = (n, icon, on, fn) => { const b = btn('item', n, icon); b.setAttribute('aria-pressed', on); b.disabled = working; b.onclick = fn; strip.append(b); };
  add('Người phía sau', 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M17 7l4.500 4.500M21.500 7L17 11.500', !!who, pickPeople);
  add('Chạm vật', 'M9 11.500V5a1.500 1.500 0 0 1 3 0v5.500l5 1.200a2.500 2.500 0 0 1 1.900 2.900L18 20H10.500L6 14.500a1.500 1.500 0 0 1 2.200-2zM5 7a5.500 5.500 0 0 1 11 0', pk.tap && !who, () => { pickOff(); pk.tap = true; $('#cursor').hidden = true; panel(); });
  add('Quét tay', 'M4 20c3 0 5-1 5-3.500a2.500 2.500 0 0 1 5 0C14 19 10 20 4 20zM13 13.500L20 4', !pk.tap && !L, () => { pickOff(); pk.tap = false; panel(); });
  if (!pk.tap && !L) { strip.append(el('i', 'sep')); sizer('erase', .12); }
  if (L && !working) { const b = btn('primary', go.length ? `Xoá ${go.length} ${go.every(o => !o.tap) ? 'người' : 'chỗ'}` : 'Chưa chọn ai'); b.id = 'pickGo'; b.disabled = !go.length; b.onclick = pickErase; bar.append(b);
    if (who) { const all = btn('opt', go.length ? 'Giữ hết' : 'Chọn hết'), was = go.length; all.onclick = () => { for (const o of L) if (!o.tap) o.keep = was ? true : o.main; pickDraw(); panel(); }; if (was || L.some(o => !o.tap && !o.main)) bar.append(all); } const no = btn('opt', 'Thôi'); no.onclick = () => { pickOff(); panel(); }; bar.append(no); }
}
async function runErase(mask) {
  working = true; syncBar(); panel(); const id = shown; $('#busy').textContent = 'Đang xoá…'; $('#busy').hidden = false; await new Promise(r => setTimeout(r, 40));
  try { const p = await Erase.run(full, mask, det.info.people ? det.mask.canvas : null); if (id === shown && p) { patches = [...patches, p]; compose(); working = false; commit(); } }
  catch (e) { console.error(e); if (id === shown) toast(e.message === 'erase-big' ? 'Vùng quét quá lớn nên không đủ nền để lấp. Hãy quét từng phần nhỏ hơn.' : 'Chưa xoá được chỗ này. Hãy thử lại.'); }
  working = false; mask.width = 0; if (id === shown) { $('#mark').hidden = true; $('#busy').hidden = true; draw(); } panel(); syncBar();
}
/* ---------- làm nét chính bức ảnh (js/hd.js) ----------
   Kết quả là một ảnh gốc mới (base) như khi cắt ảnh, nên mọi chỉnh sửa, khuôn mặt và mặt nạ giữ nguyên chỗ, lưu ra đúng như đang xem.
   base.hd nhớ ảnh trước khi làm nét để đổi mức và so sánh; hdRes là bản nét nhất, đổi mức chỉ cần pha lại */
const HD_LV = [['Nhẹ', .45], ['Vừa', .75], ['Mạnh', 1]], HD_MAX = PHONE ? 8e6 : 16e6; let hdRes = null, hdStop = null;
const hdLive = () => { const h = base && base.hd; return h && h.now === patches && h.from.full0.width > 1 && h.patches.every(p => p.c.width) ? h : null; };
const hdFree = () => { const r = hdRes; hdRes = null; if (r && ![...history, entry, entry0, { base }].some(H => H && H.base && H.base.full0 === r.c)) r.c.width = 0; };
const srcWas = () => { let b = base; while (b.hd && b.hd.from.src0.width > 1) b = b.hd.from; return b.src0; }; // ảnh để so trước và sau
async function sharpenUp(amt) {
  if (!src || busy || opening || working || saving || modal()) return; if (!window.HD) { toast('Chưa tải được phần làm nét. Hãy tải lại trang.'); return; }
  if (pend || live) commit(); setBefore(false); const h = hdLive(), id = shown, from = h ? h.from : base, P = h ? h.patches : patches, B = $('#busy'), now0 = history[hpos]; if (h ? h.amt === amt : !amt) return; const rep = !!(h ? h.was : S.hd); // đã làm nét một lần rồi: giữ nguyên cỡ và làm rất nhẹ, kẻo vết giả dồn lại
  // đổi mức ngay sau khi làm nét thì thay luôn bước đó: chỉ một lần hoàn tác
  const swap = h && hpos > 0 && now0.base === base && history[hpos-1].base === from && history[hpos-1].patches === P && now0 !== entry && now0 !== entry0;
  // rest: nghỉ một lượt cho màn hình vẽ; true là ảnh khác đã mở, bỏ hết
  const rest = () => new Promise(q => setTimeout(q)).then(() => id !== shown), end = () => { busy = false; if (swap) hpos--; commit(); panel(); draw(); };
  const put = (b, ps) => { base = b; det = b.det; patches = ps; compose(); };
  if (!amt) { if (h.was) S.hd = h.was; else delete S.hd; put(from, P); thumbs(); end(); return; }
  let halt = false, tmp = null, r = hdRes, wait; const stop = hdStop || (hdStop = btn('primary', 'Dừng')); if (!stop.id) { stop.id = 'hdStop'; stage.append(stop); } stop.hidden = true; stop.onclick = () => { halt = true; stop.hidden = true; };
  busy = true; B.textContent = 'Đang làm nét ảnh…'; B.hidden = false; panel(); syncBar(); await new Promise(r => setTimeout(r, 40));
  try {
    let im = from.full0; if (id === shown && P.length) { tmp = Shape.mk(im.width, im.height); const x = tmp.getContext('2d', { willReadFrequently:true }); x.drawImage(im, 0, 0); for (const p of P) x.drawImage(p.c, p.x, p.y); im = tmp; }
    if (id === shown && !(r && r.from === from && r.patches === P && r.c.width > 1)) { hdFree(); r = null; wait = setTimeout(() => { if (id === shown) stop.hidden = false; }, 600); const M = engine.maxTex;
      const o = { again:rep, side:Math.min(M, M > 8192 ? M/1.65 : M), skin:skinMap(), stop:() => halt || id !== shown, step:v => { if (id === shown && !opening) B.textContent = `Đang làm nét ảnh… ${Math.floor(v*9.5)*10}%`; } };
      try { r = await HD.run(im, { ...o, max:rep ? 0 : HD_MAX }); } catch (e) { console.warn(e); if (id === shown) r = await HD.run(im, { ...o, max:0 }); } // thiếu bộ nhớ: làm nét ở đúng cỡ đang có
      if (r) { Object.assign(r, { from, patches:P }); if (id === shown) hdRes = r; else r.c.width = 0; } }
    clearTimeout(wait); if (id !== shown) return; stop.hidden = true; if (!r || halt) { toast('Đã dừng, ảnh giữ nguyên.'); return; }
    if (amt === 'auto') amt = rep ? .45 : r.best; const note = r.smear > 2.5 ? 'Ảnh có vẻ bị rung tay nên chỉ nét thêm được một ít.' : r.blur > 3.2 ? 'Ảnh nhoè nhiều nên chỉ nét thêm được một phần.' : '';
    let f = r.c; if (amt < 1) { f = Shape.mk(r.c.width, r.c.height); const x = f.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, f.width, f.height); x.globalAlpha = amt; x.drawImage(r.c, 0, 0); x.globalAlpha = 1; }
    // phần đã xoá nằm sẵn trong ảnh mới, chỉ giữ lại dấu chỗ nào nay là nền
    const now = h ? h.now : P.filter(p => p.bg && p.hole).map(p => { const c = Shape.mk(p.hole.width, p.hole.height); c.getContext('2d', { willReadFrequently:true }).drawImage(p.hole, 0, 0); return { x:0, y:0, c:Shape.mk(1, 1), bg:true, hole:c }; });
    const nd = !h && det.hands && det.hands.some((_, i) => handGone(i)) ? { ...det, hands:det.hands.filter((_, i) => !handGone(i)), handPick:-1 } : det;
    const nb = { full0:f, src0:toCanvas(f, PREVIEW), big:base.big, det:nd, hd:{ from, patches:P, now, amt, note, was:h ? h.was : S.hd } };
    if (await rest() || !await preMask(nb, now, rest)) { nb.src0.width = 0; if (f !== r.c) f.width = 0; if (!h) for (const p of now) p.hole.width = 0; return; }
    S.hd = amt; put(nb, now); if (await rest()) return; thumbs(); if (await rest()) return; end();
    if (PHONE && f.width*f.height > 9e6) hdFree(); if (r.amt < .3) toast('Ảnh này vốn đã nét nên app chỉ chỉnh rất ít.');
  } catch (e) { console.error(e); if (id === shown) toast('Máy này chưa làm nét được ảnh. Bạn thử thanh Làm nét trong mục Chỉnh thêm nhé.'); }
  finally { clearTimeout(wait); stop.hidden = true; if (tmp) tmp.width = 0; if (id === shown) { busy = false; B.hidden = !opening; panel(); syncBar(); draw(); } }
}
function hdPanel(pill, bar, hint) {
  const h = hdLive(); if (h) pill('Tắt', () => false, () => sharpenUp(0)); for (const [n, v] of HD_LV) pill(n, () => !!h && h.amt === v, () => sharpenUp(v));
  if (h) { const a = h.from.full0, k = full.width/a.width; hint(h.note ? h.note : k > 1.05 ? `Ảnh đã nét hơn và to hơn: từ ${a.width} x ${a.height} lên ${full.width} x ${full.height} điểm ảnh.` : 'Ảnh đã được làm nét. Bấm con mắt để so với ảnh gốc.'); return; }
  hint(S.hd ? 'Ảnh này đã làm nét rồi, bấm thêm lần nữa chỉ nét thêm chút ít.' : 'Làm rõ mắt, tóc, vải và chữ ngay trên ảnh. Ảnh nhỏ được tăng thêm điểm ảnh.');
  const b = btn('primary big', 'Làm nét ảnh'); b.onclick = () => sharpenUp('auto'); bar.append(b);
}
/* ghép các mảnh vá lên ảnh gốc; giữ lại bản ghép gần nhất để hoàn tác rồi làm lại cho nhanh */
const freeComp = () => { if (comp) comp.full.width = comp.src.width = 0; comp = null; };
function compose() {
  const { full0, src0 } = base, add = comp && comp.b === base && !saving && patches.length > comp.p.length && comp.p.every((p, i) => p === patches[i]) ? patches.slice(comp.p.length) : null;
  // thêm mảnh mới lên bản ghép đang có: chỉ vẽ lại chỗ vừa đổi
  if (add) { const x = comp.full.getContext('2d'); for (const p of add) { x.drawImage(p.c, p.x, p.y); patchSrc(comp, p); } comp.p = patches; if (det.mask && src === comp.src && !add.some(p => p.bg && p.hole)) { engine.setSource(src, src.width, src.height, blurOf(src.width, src.height)); engine.setField(field); if (S.faces.some(f => f.noseLift)) { Shape.seeNose(src, det.faces, skinMap()); lastCt = ''; } return; } }
  if (!patches.length) { full = full0; src = src0; if (PHONE) freeComp(); }
  else { if (!comp || comp.p !== patches || comp.b !== base) { freeComp(); const c = Shape.mk(full0.width, full0.height), x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(full0, 0, 0); for (const p of patches) x.drawImage(p.c, p.x, p.y); comp = { b:base, p:patches, full:c, src:toCanvas(c, PREVIEW) }; }
    full = comp.full; src = comp.src; }
  healSeg(); const holes = patches.filter(p => p.bg && p.hole); if (base.mask && base.mask.canvas !== det.seg) base.mask = null; det.mask = holes.length ? maskOf(cutSeg(holes), src) : base.mask || (base.mask = maskOf(det.seg, src0));
  ghosts(holes); handMask(); prepare(); engine.setField(field);
}
/* mặt nạ người của ảnh đang mở còn ôm khuôn mặt không. Bị xoá trắng thì lấy lại từ bản sao, không được nữa thì tự khoanh theo mốc mặt, cùng lắm thì bỏ khoá nền: thà nền hơi cong còn hơn kéo thanh mà mặt đứng im */
function healSeg() {
  if (!det.info.people || !det.faces.length) return false; if (Detect.sees(det.seg, det.faces)) { if (det.necked || base.worn) return false; det.necked = true; try { if (Detect.mendNeck(base.src0, det)) { Detect.keep(det); return true; } } catch (e) { console.warn(e); } return false; } const s = det.spare; let c = null;
  try { if (s && s.seg) { c = Detect.redo(s.seg); if (Detect.sees(c, det.faces)) { det.seg = c; det.hair = s.hair ? Detect.redo(s.hair) : null; det.healed = 'H'; return true; } } } catch (e) { console.warn(e); }
  try { c = Detect.guess(base.src0, det.faces, det.poses); } catch (e) { console.warn(e); c = null; }
  if (c && Detect.sees(c, det.faces)) { det.seg = c; det.hair = null; det.info.weak = true; det.healed = 'D'; try { if (Detect.mendEdge(base.src0, det)) Detect.keep(det); } catch (e) { console.warn(e); } } else { det.info.people = false; det.healed = 'N'; } return true;
}
/* gọi lúc sắp kéo thanh và lúc quay lại app: có hỏng thì dựng lại cả mặt nạ lẫn khoảng cách tới người */
function healMask() {
  if (!src || !S || busy || opening || !det.mask || !det.info.people) return; const F = seenFaces(), m = det.mask; if (!F.length || (Detect.sees(det.seg, det.faces) && Detect.sees(m.canvas, F) && (!m.dist || Detect.sees(m.dist, F)))) return;
  if (m.n > 1) { det.info.people = false; det.healed = 'N'; } const n = (m.n || 0)+1; base.mask = base.pre = null; compose(); if (det.mask) det.mask.n = n; settle(); draw(); // dựng lại hai lần vẫn hỏng thì bỏ khoá nền
}
function patchSrc({ full:f, src:s }, p) {
  const kx = s.width/f.width, ky = s.height/f.height, x0 = Math.max(0, Math.floor(p.x*kx)-2), y0 = Math.max(0, Math.floor(p.y*ky)-2), x1 = Math.min(s.width, Math.ceil((p.x+p.c.width)*kx)+2), y1 = Math.min(s.height, Math.ceil((p.y+p.c.height)*ky)+2); if (x1 <= x0 || y1 <= y0) return;
  const X = Math.max(0, Math.floor(x0/kx)-6), Y = Math.max(0, Math.floor(y0/ky)-6), t = Shape.mk(Math.min(f.width, Math.ceil(x1/kx)+6)-X, Math.min(f.height, Math.ceil(y1/ky)+6)-Y), x = s.getContext('2d'); t.getContext('2d').drawImage(f, -X, -Y);
  x.save(); x.beginPath(); x.rect(x0, y0, x1-x0, y1-y0); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(t, X*kx, Y*ky, t.width*kx, t.height*ky); x.restore(); t.width = 0;
}
/* khuôn mặt, dáng người nằm trong phần đã xoá thì thôi không vẽ hay nắn lên đó nữa */
function ghosts(holes) {
  const I = holes.map(p => p.hole.getContext('2d').getImageData(0, 0, p.hole.width, p.hole.height)), hit = q => I.some(m => { const x = q[0]*m.width|0, y = q[1]*m.height|0; return x >= 0 && y >= 0 && x < m.width && y < m.height && m.data[(y*m.width+x)*4] > 40; }), all = (o, L) => L.filter(i => hit(o[i])).length > L.length*.7;
  det.gone = det.faces.map(f => all(f, [1, 10, 50, 152, 280])); det.goneP = det.poses.map(p => all(p, [0, 11, 12])); if (det.gone[facePick]) facePick = -1;
}
const seenFaces = () => det.faces.filter((_, i) => !det.gone[i]), look = L => L.map((s, i) => det.gone[i] ? {} : s);
/* người đã xoá thì bỏ luôn khỏi mặt nạ, nếu không nền mờ sẽ chừa lại bóng của họ */
function cutSeg(holes, D = det) {
  const w = D.seg.width, h = D.seg.height, c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(D.seg, 0, 0); const im = x.getImageData(0, 0, w, h), d = im.data;
  for (const p of holes) { const t = Shape.mk(w, h), y = t.getContext('2d', { willReadFrequently:true }); y.drawImage(p.hole, 0, 0, w, h); const q = y.getImageData(0, 0, w, h).data; for (let i = 0; i < d.length; i += 4) if (q[i] > 40) d[i] = d[i+1] = d[i+2] = 0; }
  x.putImageData(im, 0, 0); return c;
}
/* đặt vùng nét bằng cách chạm lên ảnh */
const subName = () => { const T = TABS.find(t => t.id === tab); return T && T.subs ? T.subs[sub[tab] || 0][0] : ''; };
const placing = () => subName() === 'Vùng nét' && S.g.bgRegion > 0 && !swapped();
const swapped = () => S.g.bgNew > 0 && !!det.info.people;
function place(q) { S.g.bgX = clamp(q[0], 0, 1); S.g.bgY = clamp(toSrcY(q[1]), 0, 1); draw(); }

/* ---------- lịch sử ---------- */
/* mỗi bước giữ base (ảnh gốc của bước đó, đổi khi cắt xoay), nét nắn và mảnh vá theo tham chiếu */
const modal = () => modals > 0 || !!document.querySelector('[aria-modal=true]');
function commit() {
  setBefore(false); live = pend = false; if (engine && engine.fast) draw(); const s = JSON.stringify(S), h = history[hpos];
  if (h && h.s === s && h.field === field && h.patches === patches && h.base === base) { syncBar(); return; }
  const gone = history.splice(hpos+1); if (gone.includes(entry0)) entry0 = entry; history.push({ s, field, patches, base });
  while (history.length > STEPS || (history.length > 2 && weight() > BUDGET)) gone.push(history.shift());
  hpos = history.length-1; purge(gone); hideShare(); syncBar(); keepSoon();
}
const weight = () => { const L = new Set(); for (const H of history) { L.add(H.base.full0); H.patches.forEach(p => L.add(p.c)); const q = photos.get(photoOf(H.s)); if (q) L.add(q); } let n = 0; for (const c of L) n += c.width*c.height; return n; };
/* ảnh nền riêng: trạng thái chỉ ghi số, ảnh nằm ở đây; bước nào còn nhắc tới số đó thì còn giữ */
const photos = new Map(), photoOf = s => +(/"bgPhoto":(\d+)/.exec(s) || [])[1]; let photoN = 0;
/* trả bộ nhớ canvas của các bước không còn dùng */
function purge(gone) {
  const use = new Set(); for (const H of [...history, entry, entry0, { base, patches }, { base:origin, patches:[] }]) if (H) { use.add(H.base); H.patches.forEach(p => use.add(p)); }
  const ph = new Set([...history, entry, entry0].map(H => H && photoOf(H.s))); if (S) ph.add(S.g.bgPhoto); for (const [k, c] of photos) if (!ph.has(k)) { c.width = 0; photos.delete(k); }
  for (const H of gone) { for (const p of H.patches) if (!use.has(p)) { p.c.width = 0; if (p.hole) p.hole.width = 0; } const b = H.base; if (b && !use.has(b)) { if (!hdRes || hdRes.c !== b.full0) b.full0.width = 0; b.src0.width = 0; } }
}
function restore(H) {
  pickOff();  S = JSON.parse(H.s); field = H.field; live = pend = false; const nb = H.base !== base; if (!nb && H.patches === patches) { engine.setField(field); return; }
  base = H.base; det = base.det; patches = H.patches; compose(); if (nb) { facePick = -1; thumbs(); }
}
function go(d) {
  if (busy || opening || working || stroke || modal()) return; if (pend) commit();
  // đang kéo dở thì lần hoàn tác đầu chỉ bỏ phần đang kéo
  if (live) { if (d < 0) { restore(history[hpos]); panel(); draw(); syncBar(); } return; }
  const n = hpos+d; if (n < 0 || n >= history.length) return;
  setBefore(false); hpos = n; if (entry) entry = history.indexOf(entry0) > n ? history[n] : entry0; hideShare(); restore(history[n]); panel(); draw(); syncBar(); keepSoon();
}
function syncBar() { cutShow(); const on = !!src && !busy && !opening && !working; $('#undo').disabled = !on || hpos <= 0; $('#redo').disabled = !on || hpos >= history.length-1; for (const i of ['#eye','#save','#reset']) $(i).disabled = !on || (saving && i === '#save'); cmp.disabled = !on; const q = $('#find'); if (q) q.disabled = !on; }

/* ---------- Làm đẹp nhanh ---------- */
function autoTargets() {
  const { skinRef:c, mean, rough } = det.info, L = .299*c[0]+.587*c[1]+.114*c[2], red = c[0]-c[1], has = det.faces.length > 0, g = {}, faces = [];
  g.bright = clamp((.5-mean)*.7, -.12, .24); g.vib = .1; g.clarity = .06;
  if (has) {
    g.white = clamp(.24+(.72-L)*.8, .1, .46); g.pink = clamp(.5-(red-.08)*1.7, .16, .5); g.warm = clamp((.16-(c[1]-c[2]))*.5, -.12, .06);
    g.smooth = clamp(.36+(rough-.02)*7, .34, .68); g.texture = .18; g.even = .35; g.wrinkle = .3; g.dark = .35; g.teeth = .35; g.eyeBright = .3;
  }
  for (const f of det.faces) { const { fw, fh } = Shape.frame(f, src.width, src.height); const wide = fh ? fw/fh : .8;
    // chỉ thon nhẹ khi mặt thật sự rộng; mặt cân đối hoặc gầy thì giữ nguyên
    faces.push({ slim:clamp((wide-.86)*1.2, 0, .12), jaw:clamp((wide-.9)*.8, 0, .06), eyeSize:.16, noseWing:-.1, smile:.08, lipTint:.28, blush:clamp(.16-(red-.2)*1.6, .04, .16) });
    // có nọng thì gọn vừa phải, không thấy nọng thì để nguyên
    let n = 0; try { n = det.mask ? Shape.doubleChin(f, det.faces, src.width, src.height, { img:det.mask.img, seg:skinMap(), hair:det.hair }) : 0; } catch (e) { console.warn(e); } if (n > .25) faces.at(-1).dchin = Math.round((.3+.35*n)*100)/100; } // môi, má hồng nhẹ như son dưỡng có màu
  const p = det.poses[0];
  if (p) {
    g.neck = .03;
    if (p[23][2] > .45 && p[24][2] > .45 && Math.max(p[23][1], p[24][1]) < 1.05) { g.weight = 0; g.waist = -.06; g.belly = -.06; }
    const tilt = Math.abs(p[11][1]-p[12][1])*src.height/(Math.abs(p[11][0]-p[12][0])*src.width+1); if (tilt < .18) g.shoulderLv = .5;
    const hy = (p[23][1]+p[24][1])/2, ky = (p[25][1]+p[26][1])/2, ay = (p[27][1]+p[28][1])/2, top = p[0][1]-(((p[11][1]+p[12][1])/2)-p[0][1])*.6;
    // chỉ kéo chân khi thấy đủ chân và đang đứng
    if (p[27][2] > .5 && p[28][2] > .5 && ay < 1.02 && ky > hy && ay > ky && (ay-hy)*src.height > Math.abs(p[23][0]-p[27][0])*src.width*1.5) {
      const r = (ay-hy)/(ay-top); g.legLen = clamp((.56-r)*4, .08, .42); }
  }
  return { g, faces };
}
/* son và má hồng người dùng tự chọn thì "Tính lại" cũng không đụng tới; phần do app đặt thì trả về 0 để tính lại */
const ROSY = ['lipTint', 'blush'], autoLips = () => { const t = S.auto; if (t) t.faces.forEach((o, i) => { for (const k of ROSY) if (k in o && !(t.keep || {})[i+'_'+k] && S.faces[i][k] === Math.round(o[k]*t.amt*100)/100) S.faces[i][k] = 0; }); };
/* thanh nào người dùng đã tự kéo thì "Mức làm đẹp" không ghi đè nữa, đến khi bấm tính lại */
function applyAuto(amt, force) {
  const t = S.auto || autoTargets(), prev = t.amt, keep = t.keep || (t.keep = {});
  const put = (o, k, x, id) => { if (!force || ROSY.includes(k)) { const was = prev == null ? 0 : Math.round(x*prev*100)/100; if ((o[k] || 0) !== was) keep[id] = 1; if (keep[id]) return; } o[k] = Math.round(x*amt*100)/100; };
  for (const k in t.g) put(S.g, k, t.g[k], k);
  t.faces.forEach((o, i) => { for (const k in o) put(S.faces[i], k, o[k], i+'_'+k); });
  t.amt = amt; S.auto = t;
}

/* ---------- bảng công cụ ----------
   Từ trên xuống: tuỳ chọn (khoá nền, chọn mặt, ghi chú), thanh kéo, dải nút, hàng mục với nút bỏ và nút xong */
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const btn = (cls, label, icon) => { const b = el('button', cls); b.type = 'button'; if (icon) b.innerHTML = svg(icon); if (label) b.append(el('span', '', label)); return b; };
function slider(d, get, set, onEnd) {
  const row = el('div', 'row'), two = !!d.lo, num = el('output'), inp = el('input'); let drag = false, keying = false; if (d.nm) row.append(el('span', 'nm', d.label));
  inp.type = 'range'; inp.setAttribute('aria-label', d.label); inp.min = d.min ?? (two ? -100 : 0); inp.max = 100; inp.step = 1; row.classList.toggle('two', two);
  let mix = !!d.mix; // mỗi mặt một mức, tới khi kéo thanh này
  const show = () => { const v = +inp.value, a = +inp.min, p = (v-a)/(100-a)*100, z = two ? 50 : 0; num.textContent = mix ? 'khác nhau' : v > 0 && two ? '+'+v : v; num.classList.toggle('mix', mix); if (mix) inp.setAttribute('aria-valuetext', 'mỗi mặt một mức'); else inp.removeAttribute('aria-valuetext'); inp.style.setProperty('--a', Math.min(p, z)+'%'); inp.style.setProperty('--b', Math.max(p, z)+'%'); };
  inp.value = Math.round(get()*100); show();
  // giữ phím mũi tên chỉ tính là một bước, ghi lại khi nhả phím
  let bare = false; // trước khi kéo thanh này chưa có gì: kéo rồi về 0 thì bỏ hẳn, không thành một bước hoàn tác rỗng
  const end = () => { if (bare && +inp.value === 0 && S.g[d.k] === 0) delete S.g[d.k]; bare = false; if (!d.free) { commit(); unstick(d.k); } onEnd && onEnd(); };
  inp.onpointerdown = () => { healMask(); drag = true; keying = false; bare = d.scope === 'g' && !(d.k in S.g) && !GDEF[d.k] && !DEFAULTS[d.k]; }; inp.onkeydown = e => { drag = false; keying = /^(Arrow|Page|Home|End)/.test(e.key); };
  inp.onkeyup = () => { keying = false; if (pend) end(); }; inp.onblur = () => { keying = false; if (pend) commit(); };
  inp.oninput = () => { if (drag && two && Math.abs(inp.value) < 3) inp.value = 0; mix = false; show(); if (before) setBefore(false); if (!d.free) live = true; set(inp.value/100); draw(); mark(d); };
  inp.onchange = () => { if (keying && !d.free) pend = true; else end(); };
  inp.ontouchend = inp.ontouchcancel = () => setTimeout(() => { if (live && !pend) commit(); }); // kéo rồi trả về mức cũ thì không có change
  inp.ondblclick = () => { inp.value = Math.round((d.def ?? DEFAULTS[d.k] ?? GDEF[d.k] ?? 0)*100); inp.oninput(); inp.onchange(); };
  row.append(inp, num); return row;
}
/* ô chọn màu: iPhone báo change ngay từng lần chạm khi bảng màu còn mở, dựng lại bảng lúc đó sẽ làm bảng màu đóng mất */
const picked = i => {
  if (!IOS) { i.onchange = () => { commit(); panel(); }; return; } let t;
  i.onchange = () => { clearTimeout(t); t = setTimeout(() => { if (live) commit(); }, 400); $('#panel').querySelectorAll('.sw,.kind').forEach(b => b.setAttribute('aria-pressed', b.on ? b.on() : false)); };
  i.onblur = () => setTimeout(() => { if (i.isConnected) { if (live) commit(); panel(); } });
};
/* chấm nhỏ dưới nút: thanh này đang có chỉnh */
const every = fn => { const p = facePick; facePick = -1; try { return fn(); } finally { facePick = p; } };
function changed(d) {
  if (d.free) return false; if (d.scope === 'h') return handOn(S); if (d.get && !d.all) return Math.abs(d.get()-(d.def ?? 0)) > .004;
  const off = (v, z) => { const o = z ? 0 : DEFAULTS[d.k] ?? GDEF[d.k] ?? 0; return Math.abs((v ?? o)-o) > .004; };
  return d.scope === 'f' ? S.faces.some((f, i) => !det.gone[i] && (d.all || facePick < 0 || facePick === i) && ['', 'L', 'R'].some(z => off(f[d.k+z], z))) : off(S.g[d.k]);
}
const dotOn = (b, on) => { b.classList.toggle('mod', on); if (on) b.setAttribute('aria-description', 'đã chỉnh'); else b.removeAttribute('aria-description'); };
function mark(d) { const b = $(`#panel .item[data-k="${d.k}"]`); b && dotOn(b, changed(d)); }
const SIDED = new Set([...Shape.EK, 'natural']), SIDES = { '':'Tổng thể', L:'Bên trái', R:'Bên phải' };

let held = null; // chỗ chọn bằng bàn phím trước khi bảng bị khoá
function panel() {
  cutShow(); const P = $('#panel'), T = TABS.find(t => t.id === tab), old = P.querySelector('.strip'), key = tab+'/'+(sub[tab] || 0)+(tab === 'preset' ? group : ''), left = old && P.dataset.key === key ? old.scrollLeft : -1, oldSubs = P.querySelector('.subs'), sl = oldSubs && P.dataset.tab === tab ? oldSubs.scrollLeft : 0;
  // nhớ nút đang chọn bằng bàn phím theo từng hàng, vì số nút của mỗi hàng hay đổi
  const F = document.activeElement, box = F && P.contains(F) && F.closest('.opts,.bar,.strip,.subs,.foot'); let cls = box && box.classList[0], ix = box ? [...box.querySelectorAll('button,input,.curve b')].indexOf(F) : -1, fk = F && F.dataset.k;
  if (busy || opening) { if (cls) held = { key, cls, ix, fk }; } else { if (held && !cls && held.key === key && (!F || F === document.body)) ({ cls, ix, fk } = held); held = null; }
  P.textContent = ''; P.dataset.tab = tab; P.dataset.key = key; P.hidden = !T || !src; $('#tabs').hidden = !!T || !src; stage.classList.toggle('brushing', tab === 'brush' || !!rub()); if (!srcEl.hidden !== (rub() === 'clone' && !!clone.q)) layout();
  $('#tabs').querySelectorAll('button').forEach(b => b.disabled = busy || !!opening); P.inert = busy || !!opening;
  if (!T || !src) return;
  const opts = el('div', 'opts'), bar = el('div', 'bar'), strip = el('div', 'strip'), foot = el('div', 'foot'), hint = t => opts.append(el('p', 'hint', t));
  let subs = [], pickSub = i => { sub[tab] = i; panel(); layout(); }, si = sub[tab] || 0;
  const list = []; // các thanh kéo của mục này
  const item = (d, name = d.label) => { list.push(d); const b = btn('item', name, d.icon || ICON[d.k] || ICON.autoAmt); b.dataset.k = d.k; b.setAttribute('aria-pressed', false); dotOn(b, changed(d)); b.onclick = () => { cur[key] = d.k; panel(); }; strip.append(b); };
  const kind = (name, on, go, look) => { const b = btn('item kind', name, null); const i = el('i', 'look'); if (look) i.style.background = look; b.prepend(i); b.on = on; b.setAttribute('aria-pressed', on()); b.onclick = go; strip.append(b); return i; };
  const pill = (name, on, go) => { const b = btn('pill', name); b.on = on; b.setAttribute('aria-pressed', on()); b.onclick = go; strip.append(b); };
  const sizer = (k, m) => item({ k:'b_size', label:'Cỡ cọ', free:true, min:3, get:() => rubSize[k]/m, set:v => { rubSize[k] = v*m; layout(); } });
  const shape = () => [S.g.bgShape > 0, S.g.bgRegion > 0].join(), shape0 = shape();

  if (T.id === 'auto') autoPanel(item, strip, bar, hint);
  else if (T.id === 'preset' && group === MINE) { subs = GROUPS; si = subs.indexOf(group); pickSub = pickGroup; recPanel(strip, bar, hint); }
  else if (T.id === 'preset') { subs = GROUPS; si = subs.indexOf(group); pickSub = pickGroup; presetPanel(strip, list, hint); }
  else if (T.id === 'brush') brushPanel(item, strip, hint);
  else if (T.id === 'erase') { subs = T.subs.map(x => x[0]);
    if (si === 1) { const pk = !clone.q || clone.pick; hint(pk ? 'Chạm vào chỗ đẹp muốn chép.' : 'Quét lên chỗ cần che. Vòng có chấm đỏ là chỗ đang chép.');
      const b = btn('item', 'Chọn chỗ chép', 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2.500V7M12 17v4.500M2.500 12H7M17 12h4.500'); b.setAttribute('aria-pressed', pk); b.onclick = () => { clone.pick = !!clone.q && !clone.pick; panel(); }; strip.append(b);
      sizer('clone', .16); item({ k:'c_soft', label:'Mềm mép', free:true, get:() => clone.soft, set:v => clone.soft = v }); }
    else erasePanel(strip, bar, hint, sizer); }
  else {
    subs = T.subs.map(x => x[0]); const [name, all] = T.subs[si] || T.subs[0];
    if (name === 'Mũi') seenFaces().forEach((f, i) => setTimeout(() => Shape.glassesOf(f), 250+i*60)); // tìm kính sẵn để lần kéo đầu khỏi khựng
    if (T.id === 'makeup') seenFaces().forEach((f, i) => ['brow', 'iris', 'lid'].forEach((k, n) => setTimeout(() => { if (src && det.faces.includes(f)) Shape.eyeSeen(f, neckFrom(), k); }, 150+(i*3+n)*60))); // đọc sẵn mày, mắt, mí (mỗi lượt một thứ) để lần chạm đầu không khựng
    const lost = det.failed ? lostText() : '', person = seenFaces().length || det.info.people, sorry = t => { hint(t); retry(bar); };
    const miss = lost || (T.face && !seenFaces().length ? 'Không tìm thấy khuôn mặt trong ảnh. Thử ảnh rõ mặt hơn hoặc dùng Nắn tay.' : T.id === 'skin' && !person ? 'Không tìm thấy người trong ảnh nên phần Da chưa có tác dụng. Thử Điều chỉnh hoặc Bộ lọc.' : '');
    if (miss && (T.face || (T.id === 'skin' && name !== 'Mụn' && name !== 'Nhăn'))) sorry(miss);
    else if (T.id === 'hair' && !det.hair) sorry(miss || 'Không tìm thấy tóc trong ảnh. Thử ảnh thấy rõ mái tóc hơn.');
    else if ((name === 'Đổi nền' || name === 'Nền ảnh') && !det.info.people) sorry(miss || 'Không tìm thấy người trong ảnh nên chưa đổi được nền.');
    else {
      let lock = null; if (T.lock && det.info.people) { const on = (S.g.lockBg ?? 1) > 0, b = btn('opt', 'Khoá nền', 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6 1 0 2 .2 2.800.6M14.500 17h6v4.500h-6zM16 17v-1.500a1.500 1.500 0 0 1 3 0V17'); lock = b; b.setAttribute('aria-pressed', on); b.title = 'Giữ khung cảnh phía sau đứng yên khi nắn mặt và dáng'; b.onclick = () => { S.g.lockBg = on ? 0 : 1; setBefore(false); commit(); panel(); draw(); toast(on ? 'Đã tắt khoá nền: khung cảnh sát người sẽ co giãn theo.' : 'Đã khoá nền: khung cảnh phía sau giữ nguyên khi nắn.'); }; }
      if ((T.face || T.id === 'skin') && seenFaces().length > 1 && all.some(d => d.scope === 'f')) for (let i = -1; i < det.faces.length; i++) if (!det.gone[i]) { const b = btn('opt', i < 0 ? 'Mọi mặt' : 'Mặt '+(i+1)); b.dataset.face = i; b.setAttribute('aria-pressed', facePick === i); b.title = 'Đếm từ trái sang phải'; b.onclick = () => { facePick = i; panel(); ringOn(i); }; opts.append(b); }
      if (lock) opts.append(lock); else if (T.lock && !lost && seenFaces().length && name !== 'Chiều cao') hint('App chưa tách được người khỏi nền, nên khung cảnh có thể cong theo khi nắn. Kéo nhẹ tay sẽ đẹp hơn.');
      if (T.id === 'body' && lost && name !== 'Chiều cao') sorry(lost); else if (T.id === 'body' && !det.poses.length) hint(name === 'Chiều cao' ? 'Không thấy rõ dáng người, hãy tự chọn vùng chân trên ảnh.' : 'Không thấy rõ dáng người. Dùng Nắn tay để chỉnh eo, vai, tay, chân.');
      if (T.id === 'bg') { if (name === 'Vùng nét' && swapped()) hint('Đang đổi nền nên phần giữ nét luôn theo người.'); else if (placing()) hint('Chạm hoặc kéo trên ảnh để đặt vùng nét.'); else if (!det.info.people && !S.g.bgRegion) hint('Không tách được người khỏi nền, app giữ nét một vùng giữa ảnh. Vào Vùng nét để đổi chỗ.'); }
      if (det.info.people && det.info.weak && (name === 'Đổi nền' || name === 'Nền ảnh' || (name === 'Làm mờ' && !S.g.bgRegion))) hint('App chưa tách rõ người trong ảnh này, viền có thể bị thiếu.'+(det.info.why ? ` (mã ${det.info.why})` : ''));
      for (const d of all) {
        if ((d.scope === 'f' && !det.faces.length) || (d.scope === 'p' && !det.poses.length) || (d.scope === 'h' && det.failed) || ((d.k === 'wrinkle' || d.k === 'dark' || d.k === 'eyeBright') && !det.faces.length) || (d.k === 'bgHl' && !S.g.bgShape) || (d.k === 'bgEdge' && !S.g.bgNew) || (d.k === 'mkAmt' && !setOf(S.faces[pick0()]))) continue;
        const put = o => () => { Object.assign(S.g, o); setBefore(false); commit(); panel(); draw(); }, own = (now, fn) => { const i = el('input', 'pick'); i.type = 'color'; i.value = now; i.setAttribute('aria-label', 'Chọn màu khác'); i.oninput = () => { setBefore(false); live = true; fn(i.value); draw(); }; picked(i); strip.append(i); };
        if (d.spots) { hint(working ? 'Đang xoá…' : !seenFaces().length ? 'Không tìm thấy khuôn mặt, hãy chạm từng nốt để xoá.' : 'Chạm vào từng nốt để xoá. Phóng to ảnh cho dễ trúng.'); const b = btn('item', 'Tự xoá mụn', ICON.autoAmt); b.disabled = working || !seenFaces().length; b.onclick = autoSpots; strip.append(b); sizer('spot', .06); continue; }
        if (d.lines) { if (window.Lines) Lines.warm(); hint(line.back ? 'Chạm hoặc quét để trả lại da như cũ.' : line.wipe ? 'Quét kín cả đường nọng hay nếp sâu, kể cả phần da sẫm hai bên. App thay bằng da trơn.' : 'Chạm hoặc quét lên nếp nhăn. Chạm lại để mờ thêm.');
          for (const [v, z, n] of [[false, false, 'Mờ nhăn'], [false, true, 'Xoá hẳn'], [true, null, 'Trả lại']]) { const b = btn('pill', n); b.setAttribute('aria-pressed', line.back === v && (v || line.wipe === z)); b.onclick = () => { line.back = v; if (!v) line.wipe = z; panel(); }; strip.append(b); }
          strip.append(el('i', 'sep')); item({ k:'l_size', label:'Cỡ cọ', free:true, min:3, icon:ICON.b_size, def:.055/.16, get:() => rubSize.line/.16, set:v => { rubSize.line = v*.16; sizeRing(); } }); if (!line.back) item(line.wipe ? { k:'l_hard', label:'Độ mạnh', free:true, min:5, icon:ICON.wrinkle, def:1, get:() => line.hard, set:v => line.hard = v } : { k:'l_amt', label:'Độ mờ', free:true, min:5, icon:ICON.wrinkle, def:.6, get:() => line.amt, set:v => line.amt = v }); continue; }
        if (d.curve) { curvePanel(pill, opts, strip, bar); continue; }
        if (d.hsl) { hslPanel(opts, strip, item); continue; }
        if (d.ids) { idSizes(pill, bar, hint, opts); continue; }
        if (d.sheet) { idSheet(bar, hint); continue; }
        if (d.idtest) { idTest(bar, hint, opts); continue; }
        if (d.idao) { idWear(strip, bar, hint); continue; }
        if (d.idbg) { if (idCrowd()) hint(idCrowd()); const n = S.g.bgNew || 0; kind('Giữ nền', () => !(S.g.bgNew > 0), put({ bgNew:0 }), '#2a2a2e'); for (const [t, c] of window.Backdrop ? Backdrop.COLORS : [['Trắng', '#ffffff'], ['Xanh', '#3d8bd4']]) kind(t, () => S.g.bgNew === 1 && S.g.bgC === c, put({ bgNew:1, bgC:c }), c);
          own(S.g.bgC || '#ffffff', c => { S.g.bgNew = 1; S.g.bgC = c; }); scenes(kind); if (n) strip.append(el('i', 'sep')); continue; }
        if (d.contour) { CONTOUR.forEach(([n, o]) => pill(n, () => { const f = S.faces[pick0()]; return Object.keys(o).every(k => (f[k] || 0) === o[k]); }, () => { for (const k in o) setV('f', k, o[k]); setBefore(false); commit(); panel(); draw(); })); strip.append(el('i', 'sep')); continue; }
        if (d.hairs) { const on = () => S.g.hair > 0 ? S.g.hairColor : ''; kind('Tắt', () => !on(), put({ hair:0 }), '#2a2a2e');
          for (const [n, c] of HAIR) kind(n, () => on() === c, () => { cur[key] = 'hair'; put({ hairColor:c, hair:S.g.hair > 0 ? S.g.hair : .8 })(); }, strand(c));
          own(S.g.hairColor || HAIR[0][1], c => { S.g.hairColor = c; HAIR0(); }); strip.append(el('i', 'sep')); continue; }
        if (d.backs) { const n = () => S.g.bgNew || 0; kind('Tắt', () => !n(), put({ bgNew:0 }), '#2a2a2e');
          kind('Ảnh của bạn', () => n() === 6, () => backFile.click(), S.g.bgPhoto && n() === 6 ? photoLook(S.g.bgPhoto) : `${icoUrl} center/56% no-repeat,#2a2a2e`);
          for (const [t, c] of BACKS) kind(t, () => n() === 1 && S.g.bgC === c, put({ bgNew:1, bgC:c }), c);
          own(S.g.bgC || '#ffffff', c => { S.g.bgNew = 1; S.g.bgC = c; });
          GRADS.forEach((t, i) => { const [a, b, k] = Engine.GRAD[i]; kind(t, () => n() === i+2, put({ bgNew:i+2 }), k === 3 ? `radial-gradient(circle at 50% 42%,${a},${b} 85%)` : `linear-gradient(${a},${b})`); }); scenes(kind, true); strip.append(el('i', 'sep')); continue; }
        if (d.colors) { const now = S.faces[pick0()][d.colors] || d.list[0], amt = d.colors === 'lipColor' ? 'lipTint' : 'blush', pick = c => { setV('f', d.colors, c); ensure(amt, .5); };
          for (const c of d.list) { const b = btn('sw'); b.style.setProperty('--c', c); b.setAttribute('aria-label', 'Màu '+(COLORS[c] || c)); b.setAttribute('aria-pressed', c === now); b.onclick = () => { pick(c); cur[key] = amt; commit(); panel(); draw(); }; strip.append(b); }
          const i = el('input', 'pick'); i.type = 'color'; i.value = now; i.setAttribute('aria-label', 'Chọn màu khác'); i.oninput = () => { setBefore(false); live = true; pick(i.value); draw(); }; picked(i); strip.append(i, el('i', 'sep')); }
        else if (d.sets) { const f = () => S.faces[pick0()], go = id => () => { S.faces.forEach((o, i) => { if (facePick < 0 || facePick === i) wear(o, id, setOf(o) && o.mkAmt > .04 ? o.mkAmt : DEFAULTS.mkAmt); }); setBefore(false); commit(); panel(); draw(); };
          kind('Tắt', () => !SETA.some(k => f()[k]), go(''), '#2a2a2e'); for (const q of SETS) kind(q[1], () => f().mkSet === q[0], go(q[0]), facePic(q[2])); if (setOf(f())) strip.append(el('i', 'sep')); }
        else if (d.tones) { const v0 = () => getV({ k:d.amt, scope:'f' }), now = () => S.faces[pick0()][d.choice] || d.list[0][0], go = fn => () => { fn(); cur[key] = d.amt; setBefore(false); commit(); panel(); draw(); };
          kind('Tắt', () => !v0(), go(() => setV('f', d.amt, 0)), '#2a2a2e'); for (const [v, n] of d.list) kind(n, () => v0() > 0 && now() === v, go(() => { if (d.amt === 'shade') glitter(v); setV('f', d.choice, v); ensure(d.amt, .5); }), (d.amt === 'lens' ? irisPic : d.amt === 'shade' ? shadePic : browPic)(d.tones[v])); strip.append(el('i', 'sep')); }
        else if (d.choice) { const now = S.faces[pick0()][d.choice] || d.list[0][0], amt = d.choice === 'lidStyle' ? 'lid' : 'lash';
          for (const [v, n] of d.list) pill(n, () => v === now && getV({ k:amt, scope:'f' }) > 0, () => { setV('f', d.choice, v); ensure(amt, .6); commit(); panel(); draw(); }); strip.append(el('i', 'sep')); }
        else if (d.hd) hdPanel(pill, bar, hint);
        else if (d.size) { for (const [v, n] of SIZES) pill(n, () => v === saveSize, () => { saveSize = v; panel(); }); hint(sizeText()); }
        else if (d.kinds) { const K = { SHARP, FLASH, BLUR, LIGHT, SCENE, REGION }[d.kinds], on = () => K.findIndex(f => 'bgShape' in f[1] ? sameBg(f[1]) : 'scKind' in f[1] ? (S.g.scAmt > 0 ? S.g.scKind || 0 : 0) === f[1].scKind : Object.keys(f[1]).every(k => (S.g[k] ?? GDEF[k] ?? 0) === f[1][k]));
          K.forEach((f, i) => { const go = () => { Object.assign(S.g, f[1]); if (d.kinds === 'REGION' && i) needBlur(); setBefore(false); commit(); panel(); draw(); };
            const is = () => i === on(); if (LOOK[d.kinds]) kind(f[0], is, go, LOOK[d.kinds][i]); else pill(f[0], is, go); });
          strip.append(el('i', 'sep')); }
        else if (d.zone) { const b = btn('item', showZone ? 'Ẩn vùng chân' : 'Vùng chân', 'M3 8h18M3 16h18M12 2v4M10 4.500L12 6l2-1.500M12 22v-4M10 19.500l2-1.500 2 1.500'); b.setAttribute('aria-pressed', showZone); b.onclick = () => { showZone = !showZone; panel(); layout(); }; strip.append(b); }
        else item(d);
      }
    }
  }
  let d = list.find(x => x.k === cur[key]) || list[0]; if (d && d.scope === 'h' && (cur[key] !== d.k || !handPanel(opts, bar, hint))) { const b = cur[key] === d.k && strip.querySelector(`.item[data-k="${d.k}"]`); b && b.setAttribute('aria-pressed', true); d = null; } // chỉ tải bộ nhận diện bàn tay khi chính nút này được bấm
  if (d && d.scope === 'g' && seenFaces().length > 1 && (T.face ? facePick >= 0 : T.id === 'skin' || T.id === 'hair')) hint('Thanh này áp dụng cho mọi người trong ảnh.');
  if (d && d.k === 'balance' && seenFaces().length) { const L = det.faces.filter((_, i) => !det.gone[i] && (facePick < 0 || facePick === i)), n = Math.min(...L.map(f => Shape.facing(f, src.width, src.height))); if (n < .6) hint(L.length > 1 ? 'Mặt nào quay nghiêng thì thanh này chỉ có tác dụng nhẹ hoặc tắt.' : n < .05 ? 'Mặt đang quay nghiêng nên thanh này không có tác dụng.' : 'Mặt hơi quay nghiêng nên thanh này chỉ có tác dụng nhẹ.'); }
  // thanh phụ chỉ có tác dụng khi thanh chính đã kéo, răng chỉ thấy khi miệng hé: nói rõ để khỏi kéo mà không thấy gì
  if (d && MAIN[d.k] && !getV({ k:MAIN[d.k][0], scope:d.scope })) hint(`Kéo ${MAIN[d.k][1]} trước thì thanh này mới có tác dụng.`);
  if (d && T.id === 'makeup' && /^(lens|browFill)$/.test(d.k)) { const lens = d.k === 'lens', L = det.faces.filter((_, i) => !det.gone[i] && (facePick < 0 || facePick === i)), from = neckFrom(); if (L.length && L.every(f => Shape.eyeSeen(f, from, lens ? 'iris' : 'brow') < (lens ? .05 : .3))) hint(lens ? 'Mắt nhắm, nhỏ quá hoặc bị che nên chưa đeo kính áp tròng được.' : 'Tóc hoặc vật khác đang che mày nên app chừa lại chỗ đó.'); }
  if (d && /^(shade|glit|aegyo)$/.test(d.k)) { const L = det.faces.filter((_, i) => !det.gone[i] && (facePick < 0 || facePick === i)), from = neckFrom(); if (L.length && L.every(f => Shape.eyeSeen(f, from, 'lid') < .2)) hint('Mắt nhỏ quá hoặc bị tóc, kính che nên thanh này chưa có tác dụng.'); }
  if (d && (d.k === 'teeth' || d.k === 'teethTone') && seenFaces().length && seenFaces().every(f => { const { P, fw } = Shape.frame(f, src.width, src.height); return Math.hypot(P[13][0]-P[14][0], P[13][1]-P[14][1]) <= fw*.012; })) hint('Miệng đang khép nên thanh này chưa có tác dụng.');
  if (d) { const z = SIDED.has(d.k) && T.id === 'face' ? side : '', e = z ? { ...d, k:d.k+z } : d;
    const b = strip.querySelector(`.item[data-k="${d.k}"]`); b && b.setAttribute('aria-pressed', true);
    // kéo xong thì nút kiểu sáng đúng kiểu đang dùng; tên thanh hiện cạnh thanh khi nút của nó có thể nằm ngoài màn hình
    const styled = !!strip.querySelector('.pill,.kind,.sw,.preset'), hues = !!opts.querySelector('.hue'), done = () => { if (shape() !== shape0) return panel(); for (const b of [...opts.children, ...strip.children]) { if (b.on) b.setAttribute('aria-pressed', b.on()); if (b.dot) dotOn(b, b.dot()); } };
    const mix = mixed(d, e.k); if (mix && T.id === 'auto') opts.textContent = ''; if (mix) hint(d.scope === 'h' ? 'Mỗi tay đang một mức khác nhau. Kéo thanh này sẽ đặt lại cho tất cả.' : 'Mỗi mặt đang một mức khác nhau. Kéo thanh này sẽ đặt lại cho tất cả.');
    bar.append(slider({ ...d, nm:styled, def:z ? 0 : d.def, mix }, d.get || (() => getV(e)), d.set || (v => setV(e.scope, e.k, v)), mix ? panel : (styled || hues) && !d.free ? done : null));
    if (SIDED.has(d.k) && T.id === 'face') { const q = btn('side', SIDES[side]); q.title = 'Đổi giữa cả hai bên, bên trái và bên phải (tính theo ảnh)'; q.onclick = () => { side = { '':'L', L:'R', R:'' }[side]; panel(); }; q.classList.toggle('on', !!side); bar.append(q); } }
  if (T.id === 'preset' && group !== MINE && Presets.mood.is(S.preset)) { const b = btn('ico star keep', '', 'M7 4h10v16l-5-4-5 4z'); b.setAttribute('aria-label', 'Lưu màu này'); b.title = 'Đặt tên và giữ trong Công thức của tôi'; b.onclick = () => { pickGroup(GROUPS.indexOf(MINE)); $('#panel .strip .item').click(); }; bar.append(b); }
  else if (T.id === 'preset' && group !== MINE && S.preset !== 'none') { const on = loc.fav.includes(S.preset), b = btn('ico star', '', STAR); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', 'Yêu thích'); b.title = on ? 'Bỏ khỏi Yêu thích' : 'Thêm vào Yêu thích'; b.onclick = () => { loc.fav = on ? loc.fav.filter(x => x !== S.preset) : [S.preset, ...loc.fav]; keepLoc(); panel(); if (!on) toast('Đã thêm vào nhóm Yêu thích.'); }; bar.append(b); }
  // nút bỏ / nút xong
  const x = btn('ico no', '', 'M5 5l14 14M19 5L5 19'), y = btn('ico yes', '', 'M4 12.500l5.500 6L20 6'), S0 = el('div', 'subs');
  x.setAttribute('aria-label', 'Bỏ các chỉnh ở mục này'); x.title = 'Bỏ các chỉnh ở mục này'; y.setAttribute('aria-label', 'Xong'); y.title = 'Xong';
  x.onclick = () => close(false); y.onclick = () => close(true); x.disabled = y.disabled = working || busy || !!opening;
  if (subs.length > 1) { S0.setAttribute('role', 'tablist'); strip.setAttribute('role', 'tabpanel'); strip.setAttribute('aria-label', subs[si]);
    S0.onkeydown = e => { const d = { ArrowLeft:-1, ArrowRight:1 }[e.key]; if (!d) return; e.preventDefault(); pickSub((si+d+subs.length)%subs.length); const b = $('#panel .subs [aria-selected=true]'); b && b.focus({ preventScroll:true }); };
    subs.forEach((n, i) => { const b = btn('', n); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === si); b.onclick = () => pickSub(i); S0.append(b); }); } else S0.append(el('b', '', T.name));
  foot.append(x, S0, y);
  // ghi chú đi cùng các nút hay nhiều ghi chú một lúc thì nằm hàng riêng, kẻo bị đẩy ra ngoài màn hình
  const notes = el('div', 'notes'); const H = opts.querySelectorAll('.hint'), more = !!opts.querySelector('button'); if (more || H.length > 1) notes.append(...H);
  P.append(...(more || !notes.children.length ? [opts] : []), notes, bar, strip, foot);
  if (left >= 0) strip.scrollLeft = left; else { const on = strip.querySelector('[aria-pressed=true]'); if (on && on.offsetLeft > strip.clientWidth*.8) strip.scrollLeft = on.offsetLeft-strip.clientWidth/2+on.offsetWidth/2; }
  S0.scrollLeft = sl; const a = S0.querySelector('[aria-selected=true]'); if (a) { const l = a.offsetLeft; if (l < S0.scrollLeft+20 || l+a.offsetWidth > S0.scrollLeft+S0.clientWidth-20) S0.scrollLeft = l-S0.clientWidth/2+a.offsetWidth/2; }
  if (cls) { const L = P.querySelectorAll(`.${cls} button,.${cls} input,.${cls} .curve b`), b = (fk && P.querySelector(`.item[data-k="${fk}"]`)) || L[Math.min(ix, L.length-1)]; b && b.focus({ preventScroll:true }); }
}
/* mở bằng bàn phím hoặc trình đọc màn hình thì đưa chỗ chọn vào bảng vừa mở */
function openTab(id, keys) { if (busy || opening || (working && pk.L)) return; pickOff(); if (pend || live) commit(); tab = id; naming = draft = null; wiping = false; knot = -1; entry = entry0 = history[hpos]; entrySize = saveSize; side = ''; clone.q = null; clone.pick = false; visit++; view.k = 1; view.x = view.y = 0; panel(); layout();
  const b = keys && ($('#panel .strip [aria-pressed=true]') || $('#panel .bar button') || $('#panel .strip button')); b && b.focus({ preventScroll:true }); }
/* nắn hình có thể kéo phần đã Che mờ ra ngoài ô che: nhắc xem lại, mỗi trạng thái một lần */
let warned = null;
function hideMoved() {
  const now = history[hpos]; if (!entry || !now || now === warned || !/^(auto|face|body|brush)$/.test(tab) || (now.s === entry.s && now.field === entry.field) || !(S.layers || []).some(i => i.t === 'hide')) return false;
  warned = now; return true;
}
/* nút X trả ảnh về lúc vừa mở mục này (vẫn hoàn tác được), nút tích thì giữ lại */
function close(keep) {
  if (working || busy || opening) return; dropStroke(); if (pend || live) commit(); const now = history[hpos]; setBefore(false);
  if (!keep && tab === 'sharpen') saveSize = entrySize;
  if (!keep && entry && now && (now.s !== entry.s || now.field !== entry.field || now.patches !== entry.patches || now.base !== entry.base)) { restore(entry); commit(); }
  if (keep && hideMoved()) toast('Ảnh vừa được nắn. Hãy xem lại chỗ Che mờ còn kín không.');
  pickOff(); if (tab === 'erase') pickFree(); const id = tab; tab = ''; entry = entry0 = null; hdFree(); showZone = false; view.k = 1; view.x = view.y = 0; $('#cursor').hidden = true; panel(); layout(); draw(); const b = $(`#tabs [data-id=${id}]`); b && b.focus({ preventScroll:true });
}
const dot = (a, b) => `radial-gradient(circle at 30% 35%,${a} 0 16%,transparent 17%),radial-gradient(circle at 68% 60%,${a} 0 20%,transparent 21%),radial-gradient(circle at 72% 22%,${a} 0 10%,transparent 11%),${b}`;
const shp = p => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='#ffc46b' d='${p}'/></svg>`)}") center/64% no-repeat,#3a2d24`;
/* nút màu tóc: vệt sáng tối như lọn tóc */
const strand = c => `repeating-linear-gradient(100deg,#0003 0 2px,#fff2 3px 5px,#0000 6px 9px),linear-gradient(#fff3,#0000 45%,#0004),${c}`;
/* hình nhỏ của các kiểu trang điểm: mày, mống mắt, khuôn mặt thu gọn */
const svgUrl = (w, t) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${w}'>${t}</svg>`)}") center/cover`, SKIN0 = '#f2cfba';
const browPic = c => svgUrl(48, `<path fill='${SKIN0}' d='M0 0h48v48H0z'/><path fill='${c}' d='M6 29c5-8 14-13 23-13 6 0 10 3 14 8-5-3-9-4-14-3-8 1-14 4-20 10-2 1-4 0-3-2z'/>`);
const irisPic = ([a, b, c]) => svgUrl(48, `<path fill='#f4efec' d='M0 0h48v48H0z'/><circle cx='24' cy='24' r='18' fill='${c}'/><circle cx='24' cy='24' r='15.500' fill='${a}'/><circle cx='24' cy='24' r='10' fill='${b}'/><circle cx='24' cy='24' r='6.500' fill='#17100e'/><circle cx='29' cy='18' r='2.600' fill='#fff'/>`);
const shadePic = ([a, b, g]) => svgUrl(48, `<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${a}' stop-opacity='0'/><stop offset='.45' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><path fill='${SKIN0}' d='M0 0h48v48H0z'/><path fill='url(#g)' d='M4 30C9 12 18 6 27 7c9 1 14 9 18 19-4 6-11 10-21 10-9 0-16-2-20-6z'/>${g ? [[17,20],[24,15],[31,19],[27,25],[20,27],[35,25]].map(([x, y]) => `<circle cx='${x}' cy='${y}' r='1.200' fill='#fff' opacity='.9'/>`).join('') : ''}<path fill='none' stroke='#2a1a16' stroke-width='2.600' stroke-linecap='round' d='M4 30c6 9 33 10 41-4M10 35.500l-2.500 3.500M18 38.500l-1 4M27 38.500l1 4M36 35.500l2.500 3.500'/>`);
const facePic = o => { const lens = (Shape.LENS_TONE[o.lensTone] || ['#4a2e20'])[0], b = Shape.BROW_TONE[o.browTone], two = f => f(14)+f(34), w = 2+1.6*o.browFill; return svgUrl(48, `<path fill='${SKIN0}' d='M0 0h48v48H0z'/>${two(x => `<ellipse cx='${x < 24 ? 9 : 39}' cy='29' rx='8' ry='5' fill='${o.blushColor}' opacity='${.3+.5*o.blush}'/><path fill='none' stroke='${b}' stroke-width='${w}' stroke-linecap='round' d='M${x-6} ${x < 24 ? 12.5 : 11}q6-3.500 12 ${x < 24 ? -1.5 : 1.5}'/>${o.shade ? `<path fill='${Shape.SHADOW_TONE[o.shadeTone][1]}' opacity='${.25+.5*o.shade}' d='M${x-8} 20.500q1.500-7.500 8-7.500t8 7.500z'/>` : ''}<path fill='#fff' d='M${x-6.500} 20q6.500-6 13 0-6.500 5-13 0z'/>${o.aegyo > .4 ? `<path fill='none' stroke='#fff' stroke-width='1.600' stroke-linecap='round' opacity='.75' d='M${x-4.500} 24.200q4.500 2.400 9 0'/>` : ''}<circle cx='${x}' cy='19.700' r='3.100' fill='${lens}'/><circle cx='${x}' cy='19.700' r='1.300' fill='#17100e'/><path fill='none' stroke='#2a1a16' stroke-width='${1+1.6*(o.liner || 0)}' stroke-linecap='round' d='M${x-6.500} 20q6.500-6 13 0'/>`)}<path fill='none' stroke='#d9a78f' stroke-width='1.200' stroke-linecap='round' d='M21.500 30.500q2.500 1.600 5 0'/><path fill='${o.lipColor}' d='M15.500 38.500q5-3.800 8.500-2 3.500-1.800 8.500 2-8.500 8-17 0z'/>`); };
const icoUrl = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#fff' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'><path d='M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M12 8v.01'/></svg>")}")`;
const looks = {}, photoLook = id => { const p = photos.get(id); if (!p) return '#2a2a2e'; if (looks.id !== id) { const c = Shape.mk(96, 96), r = Math.min(p.width, p.height); c.getContext('2d').drawImage(p, (p.width-r)/2, (p.height-r)/2, r, r, 0, 0, 96, 96); looks.id = id; looks.url = c.toDataURL('image/jpeg', .8); } return `url(${looks.url}) center/cover`; };
/* chọn ảnh nền riêng từ máy */
const backFile = el('input'); backFile.type = 'file'; backFile.accept = 'image/*,.heic,.heif'; backFile.hidden = true; backFile.id = 'backFile'; document.body.append(backFile);
// iOS 16 chưa đọc được HEIC: chỉ xin ảnh thường để máy tự đổi sang JPG
if (/iP(hone|ad|od).* OS 16_/.test(navigator.userAgent)) $('#file').accept = backFile.accept = 'image/*';
backFile.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) setBack(f); };
/* phông vẽ sẵn (js/backdrop.js): dựng đúng khung ảnh rồi dùng như ảnh nền của người dùng. made: phông nào đã dựng cho ảnh nào thì dùng lại */
/* ảnh nhỏ trên nút: mỗi lượt vẽ một cái để mở mục không khựng, vẽ rồi thì giữ */
const tiles = {}, tileQ = []; let tileT = 0;
function tile(i, key, make) { const put = (e, u) => { e.style.background = `url(${u}) center/cover`; }; if (tiles[key]) { put(i, tiles[key]); return; } i.style.background = '#2a2a2e'; tileQ.push([i, key, make]);
  const go = () => { tileT = 0; let q; while ((q = tileQ.shift())) { if (!q[0].isConnected) continue; if (!tiles[q[1]]) try { const c = q[2](); tiles[q[1]] = c.toDataURL('image/jpeg', .88); c.width = 0; } catch (e) { console.warn(e); continue; } put(q[0], tiles[q[1]]); break; } if (tileQ.length) tileT = setTimeout(go, 16); }; if (!tileT) tileT = setTimeout(go, 60); }
const made0 = new Map(), sceneOf = () => S.g.bgNew === 6 && [...made0].find(([, v]) => v === S.g.bgPhoto);
function scenes(kind, mine) {
  if (!mine) kind('Ảnh của bạn', () => S.g.bgNew === 6 && !sceneOf(), () => backFile.click(), S.g.bgNew === 6 && S.g.bgPhoto && !sceneOf() ? photoLook(S.g.bgPhoto) : `${icoUrl} center/56% no-repeat,#2a2a2e`); if (!window.Backdrop) return;
  for (const q of Backdrop.LIST) tile(kind(q.name, () => { const o = sceneOf(); return !!o && o[0].startsWith(q.id+'|'); }, () => setScene(q.id)), 'p_'+q.id, () => Backdrop.thumb(q.id, 96));
}
function setScene(id) {
  if (!src || busy || opening || working) return; const k = Math.min(1, (PHONE ? 2048 : 4096)/Math.max(full.width, full.height)), w = Math.round(full.width*k), h = Math.round(full.height*k), key = `${id}|${w}x${h}`; let n = made0.get(key);
  if (!photos.has(n)) try { photos.set(n = ++photoN, Backdrop.draw(id, w, h)); made0.set(key, n); } catch (e) { console.error(e); toast('Chưa dựng được phông này. Hãy thử lại.'); return; }
  S.g.bgNew = 6; S.g.bgPhoto = n; setBefore(false); commit(); draw(); panel();
}
async function setBack(f) {
  if (!src || busy || opening || working) return; const id = shown, B = $('#busy'); let c; working = true; syncBar(); panel(); B.textContent = 'Đang đọc ảnh nền…'; B.hidden = false;
  try { const b = await decode(f); c = toCanvas(b, PHONE ? 2048 : 4096); drop(b); } catch (e) { console.error(e); toast(e.message === 'heic-net' ? 'Chưa tải được bộ đọc ảnh iPhone. Kiểm tra mạng rồi thử lại.' : 'Không đọc được tệp này. App nhận ảnh HEIC, JPG, PNG và WebP.'); }
  if (id !== shown) { if (c) c.width = 0; working = false; if (!busy && !opening) B.hidden = true; panel(); syncBar(); return; }
  working = false; B.hidden = true; if (c) { photos.set(++photoN, c); S.g.bgNew = 6; S.g.bgPhoto = photoN; setBefore(false); commit(); draw(); } panel(); syncBar();
}
/* ---------- lấy màu ảnh mẫu ----------
   Ảnh mẫu chỉ đọc thành một bản nhỏ, so màu xong bỏ ngay; giữ lại duy nhất mã công thức nhỏ (js/presets.js), dùng như một bộ lọc */
const LIKE = 'Lấy màu ảnh mẫu', likeFile = backFile.cloneNode(); likeFile.id = 'likeFile'; document.body.append(likeFile); let mood = ''; // mood: màu lấy gần nhất, còn đó để đổi qua lại với bộ lọc khác
likeFile.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) takeMood(f); };
async function takeMood(f) {
  if (!src || busy || opening || working || modal()) return; if (pend || live) commit(); const id = shown, B = $('#busy'); let c, D, r, err; working = true; syncBar(); panel(); B.textContent = 'Đang đọc ảnh mẫu…'; B.hidden = false;
  try {
    const b = await decode(f, null, 4e5); c = toCanvas(b, 512); drop(b); await new Promise(q => setTimeout(q, 30));
    if (id === shown) { if (Detect.loaded) try { D = await Detect.run(c); } catch (e) { console.warn(e); } if (id === shown) r = Presets.sample(tiny(c, D), tiny(src, det)); }
  } catch (e) { console.error(e); err = e; } finally { for (const q of [c, D && D.seg, D && D.hair]) if (q) q.width = 0; }
  working = false; if (id !== shown) { if (!busy && !opening) B.hidden = true; panel(); syncBar(); return; } B.hidden = true;
  if (r) { mood = S.preset = r.id; S.presetAmt = 1; setBefore(false); commit(); draw(); } panel(); syncBar();
  toast(err ? err.message === 'heic-net' ? 'Chưa tải được bộ đọc ảnh iPhone. Kiểm tra mạng rồi thử lại.' : 'Chưa đọc được ảnh mẫu này. Bạn thử ảnh khác nhé, ảnh đang chỉnh vẫn giữ nguyên.' : !r ? 'Ảnh mẫu đen trắng hoặc chỉ có một màu nên không lấy màu được. Bạn chọn ảnh khác nhé.' : r.same ? 'Màu hai ảnh đã gần giống nhau nên ảnh đổi rất ít.' : r.one ? 'Ảnh mẫu gần như chỉ có một màu nên app lấy màu nhẹ thôi.' : 'Đã lấy màu ảnh mẫu. Kéo thanh để chỉnh đậm nhạt, bấm dấu trang để lưu lại.');
}
const COLORS = { '#c2445a':'hồng đất', '#b3202f':'đỏ tươi', '#d96a5b':'cam đào', '#e06c8c':'hồng', '#a4474a':'đỏ nâu', '#7d2338':'đỏ mận', '#c97b6b':'nâu hồng', '#ee7f86':'hồng đào', '#f0937a':'cam', '#e56f95':'hồng sen', '#c9707a':'hồng đất' };
const LOOK = {
  SCENE:['#2a2a2e','radial-gradient(circle,#fff8,transparent 70%),#a9a39c','linear-gradient(130deg,#ffdf9a,#7d6a4e 60%,#3f3a35)','linear-gradient(#ff8f6b,#d5617a 55%,#4b3a5c)','radial-gradient(circle at 50% 90%,#ffb765,#3a2415 70%)','linear-gradient(90deg,#ff2f8e,#241a3a 50%,#2f7bff)','repeating-linear-gradient(110deg,#f7e3bd 0 7px,#6f655a 7px 14px)','radial-gradient(circle,#f3e6d2 0 22%,#1c1a1a 62%)'],
  LIGHT:['#2a2a2e',dot('#ffc46bcc','#3a2d24'),'radial-gradient(circle at 30% 35%,#ff6b9dcc 0 16%,transparent 17%),radial-gradient(circle at 68% 60%,#5ec8ffcc 0 20%,transparent 21%),radial-gradient(circle at 72% 22%,#b9ff7acc 0 10%,transparent 11%),#262433',shp('M12 2l8.700 5v10L12 22l-8.700-5V7z'),shp('M12 20.500S3 15 3 8.800A4.800 4.800 0 0 1 12 6a4.800 4.800 0 0 1 9 2.800C21 15 12 20.500 12 20.500z'),shp('M12 2l3 6.700 7.200.8-5.400 4.900 1.500 7.200L12 18l-6.300 3.600 1.500-7.200L1.800 9.500 9 8.700z')] };

function autoPanel(item, strip, bar, hint) {
  if (!S.auto) { const n = seenFaces().length, m = det.poses.filter((_, i) => !det.goneP[i]).length; hint(det.failed ? lostText()+' Giờ chỉ cân được màu ảnh.' : n+m ? `Nhận ra ${n} khuôn mặt, ${m} dáng người.` : 'Không thấy người trong ảnh, app sẽ chỉnh sáng và màu cho đẹp hơn.'); retry(bar); const b = btn('primary big', n+m ? 'Làm đẹp ngay' : 'Chỉnh màu ngay'); b.onclick = () => { applyAuto(1, false); setBefore(false); commit(); panel(); draw(); }; bar.append(b); return; }
  hint('Kéo Mức làm đẹp để tăng giảm tất cả, hoặc chỉnh riêng từng phần.');
  item({ k:'autoAmt', label:'Mức làm đẹp', def:1, get:() => S.auto.amt, set:v => applyAuto(v) });
  const all = TABS.flatMap(x => x.subs || []).flatMap(x => x[1]), NAME = { eyeSize:'Cỡ mắt', lipTint:'Hồng môi', blush:'Hồng má', bright:'Độ sáng ảnh' };
  for (const k of ['smooth','white','pink','lipTint','blush','eyeSize','dchin','slim','waist','belly','legLen','bright']) if (k in S.auto.g || S.auto.faces.some(f => k in f)) { const d = all.find(x => x.k === k); item({ ...d, all:true, label:NAME[k] || d.label, get:() => every(() => getV(d)), set:v => every(() => setV(d.scope, k, v)) }); }
  const b = btn('item', 'Tính lại', 'M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5'); b.onclick = () => { autoLips(); S.auto = null; applyAuto(1, true); setBefore(false); commit(); panel(); draw(); }; strip.append(b);
}
/* ảnh nhỏ của preset chỉ tính khi cuộn tới, rồi giữ lại đến khi mở ảnh khác */
let thumbCache = {};
const want = new Set(); let pumping = false;
const seen = new IntersectionObserver(L => { for (const e of L) e.isIntersecting ? want.add(e.target) : want.delete(e.target); pump(); }, { root:$('#panel'), rootMargin:'0px 300px' });
/* mỗi khung hình tính một ảnh nhỏ để dải bộ lọc cuộn không khựng */
function pump() { if (pumping || !want.size) return; pumping = true; requestAnimationFrame(() => { pumping = false; const c = want.values().next().value; if (!c) return; want.delete(c); seen.unobserve(c); c.getContext('2d').putImageData(Presets.thumb(c.dataset.id, thumbSrc), 0, 0); pump(); }); }
function thumbOf(id, key = id) { let c = thumbCache[key]; if (!c) { c = thumbCache[key] = Shape.mk(thumbSrc.width, thumbSrc.height); c.dataset.id = id; seen.observe(c); } return c; }
let toldFuji = false; const pickGroup = i => { group = GROUPS[i]; naming = null; wiping = false; panel(); if (group === 'Fujifilm' && !toldFuji) { toldFuji = true; toast('Màu mô phỏng cho gần chất phim Fujifilm, không phải bộ màu chính hãng.'); } };
/* bộ lọc yêu thích và vừa dùng: chỉ ghi tên bộ lọc trong máy; máy chặn lưu thì vẫn dùng được tới khi đóng trang */
const FIT = 'Hợp ảnh này', MINE = 'Công thức của tôi', STAR = 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900-5.300-2.900-5.300 2.900 1.100-5.900L3.500 9.700l5.900-.8z', GROUPS = ['Tất cả', FIT, 'Yêu thích', 'Gần đây', MINE, ...Presets.groups.slice(1)], loc = { fav:[], rec:[] };
try { const o = JSON.parse(localStorage.getItem('meitan-loc')) || {}; for (const k in loc) if (Array.isArray(o[k])) loc[k] = [...new Set(o[k])].filter(id => Presets.list.some(p => p.id === id && id !== 'none')); } catch {}
/* xin trình duyệt đừng tự dọn dữ liệu đã lưu, mỗi lần mở trang xin một lần; được hay không cũng im lặng. Firefox trên máy tính sẽ hiện bảng hỏi nên bỏ qua */
let stayed = false; function stay() { if (stayed) return; stayed = true; try { if (!/Firefox\//.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); } catch {} }
const keepLoc = () => { try { localStorage.setItem('meitan-loc', JSON.stringify(loc)); stay(); if (window.Move) Move.touched(); return true; } catch { return false; } };
function used(id) { if (id === 'none' || Presets.mood.is(id) || (group === 'Gần đây' && loc.rec.includes(id))) return; loc.rec = [id, ...loc.rec.filter(x => x !== id)].slice(0, 12); keepLoc(); } // đang xem nhóm này thì không xếp lại, kẻo nút chạy chỗ
/* bộ lọc hợp ảnh đang mở: chỉ tính khi mở nhóm này, nhớ theo từng khung ảnh nên xoá vết, làm nét hay hoàn tác không làm đổi chỗ */
const fits = new WeakMap();
/* bản thu nhỏ để đọc màu, kèm chỗ nào là da khi thấy người. D: kết quả nhận diện, không có thì sure là false */
function tiny(im, D, n = 160) {
  const k = n/Math.max(im.width, im.height), w = Math.max(1, Math.round(im.width*k)), h = Math.max(1, Math.round(im.height*k)), c = Shape.mk(w, h), x = c.getContext('2d', { willReadFrequently:true });
  const read = s => { x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h); return x.getImageData(0, 0, w, h); };
  const pic = read(im), F = D ? D.faces : []; let mask = null;
    if (D && (F.length || D.info.people)) { const d = read(D.seg).data; mask = new Uint8Array(w*h); for (let i = 0; i < mask.length; i++) mask[i] = d[i*4] > 150 ? 1 : 0;
      for (const f of F) { const a = f[50], b = f[280], X = (a[0]+b[0])/2*w, Y = (a[1]+b[1])/2*h, R = Math.max(1, Math.hypot((a[0]-b[0])*w, (a[1]-b[1])*h)*.55); for (let j = Math.max(0, Y-R|0); j <= Math.min(h-1, Y+R); j++) for (let i = Math.max(0, X-R|0); i <= Math.min(w-1, X+R); i++) if (Math.hypot(i-X, j-Y) <= R) mask[j*w+i] = 1; } }
  c.width = 0; return { pic, mask, sure:!!D && !D.failed };
}
function fitting() {
  let b0 = base; while (b0.hd) b0 = b0.hd.from; let r = fits.get(b0.det); if (r) return r;
  try { const { pic, mask } = tiny(base.src0, det, 96), { ids, say } = Presets.suggest(pic, mask, det.faces.length > 0); r = { ids, say }; } catch (e) { console.warn(e); r = { ids:['provia', 'astia', 'japan', 'j_film', 'seoul', 'k_cafe', 'clear', 'portra400'], say:[] }; }
  fits.set(b0.det, r); return r;
}
function presetPanel(strip, list, hint) {
  const fit = group === FIT && fitting(), own = fit ? fit.ids : { 'Yêu thích':loc.fav, 'Gần đây':loc.rec }[group], L = own ? ['none', ...own].map(id => Presets.list.find(p => p.id === id)) : Presets.list.filter(p => p.id === 'none' || group === 'Tất cả' || p.group === group);
  if (fit) hint(fit.say.length ? `Chọn theo ảnh này: ${fit.say.join(', ')}.` : 'Chọn theo màu và ánh sáng của ảnh này.');
  if (own && !own.length) hint(group === 'Gần đây' ? 'Bộ lọc vừa dùng sẽ nằm ở đây.' : 'Chọn một bộ lọc rồi bấm ngôi sao để giữ ở đây.');
  const now = Presets.mood.is(S.preset) ? S.preset : mood; if (now) L.splice(1, 0, Presets.get(now)); // màu lấy từ ảnh mẫu đứng ngay sau Gốc
  { const b = btn('preset like', LIKE, 'M4 5h11M4 5v14h16v-6M4 16l4.500-4.500 4 4 2-2 3 3M20 3l-6 6M14 5.500V9h3.500'); b.title = 'Chọn một ảnh có màu bạn thích. Ảnh mẫu chỉ được đọc trên máy này và không giữ lại.'; b.onclick = () => likeFile.click(); strip.append(b); }
  if (S.preset !== 'none') list.push({ k:'presetAmt', label:'Độ đậm bộ lọc', def:1, get:() => S.presetAmt, set:v => S.presetAmt = v });
  for (const p of L) {
    const b = el('button', loc.fav.includes(p.id) ? 'preset fav' : 'preset'); b.type = 'button'; b.title = p.name;
    b.setAttribute('aria-pressed', S.preset === p.id); b.append(thumbOf(p.id), el('span', '', p.name)); b.onclick = () => { used(p.id); S.preset = p.id; if (p.id !== 'none' && !S.presetAmt) S.presetAmt = 1; setBefore(false); commit(); panel(); draw(); }; strip.append(b); }
  if (group === 'Yêu thích') moveBtn(strip);
}

/* ---------- từng màu và đường cong ---------- */
let hueAt = 0, chan = 'm', knot = -1;
const tuned = () => { setBefore(false); commit(); panel(); draw(); };
function hslPanel(opts, strip, item) {
  HUES.forEach(([n, c], i) => { const b = btn('hue'), K = Engine.HSL[i]; b.style.setProperty('--c', c); b.title = n; b.setAttribute('aria-label', 'Màu '+n.toLowerCase()); b.on = () => hueAt === i; b.dot = () => K.some(k => S.g[k]); b.setAttribute('aria-pressed', b.on()); dotOn(b, b.dot());
    b.onclick = () => { const key = tab+'/'+sub[tab], z = (cur[key] || 'h').slice(-1); hueAt = i; cur[key] = K['hsl'.indexOf(z)]; panel(); }; opts.append(b); });
  const K = Engine.HSL[hueAt]; [['Sắc độ', ICON.hue], ['Độ đậm', ICON.sat], ['Độ sáng', ICON.bright]].forEach(([n, icon], j) => item({ ...s(K[j], `${HUES[hueAt][0]}, ${n.toLowerCase()}`, 'g', 1), icon }, n));
  strip.append(el('i', 'sep')); const wipe = (n, L) => { const b = btn('item', n, REDO); b.onclick = () => { for (const k of L) delete S.g[k]; tuned(); }; strip.append(b); };
  wipe('Đặt lại '+HUES[hueAt][0].toLowerCase(), K); wipe('Đặt lại hết', HSL);
}
/* điểm vừa thêm mà chưa làm ảnh đổi thì chỉ giữ ở đây, không ghi thành một bước */
let draft = null; const drawn = c => draft && draft.S === S && draft.c === c;
const curveOf = c => drawn(c) ? draft.P : (S.g.curve && S.g.curve[c]) || [[0, 0], [1, 1]], bent = c => !!(S.g.curve && S.g.curve[c]);
function setCurve(c, P) { const o = { ...S.g.curve }, flat = P.every(p => Math.abs(p[0]-p[1]) < 5e-4); draft = flat && P.length > 2 ? { S, c, P } : null; if (flat) delete o[c]; else o[c] = P; if (Object.keys(o).length) S.g.curve = o; else delete S.g.curve; }
/* hai đầu chỉ lên xuống, điểm giữa kéo tự do nhưng không vượt qua điểm bên cạnh */
const sameCurve = (P, Q) => { const f = Engine.curveFn(P), g = Engine.curveFn(Q); for (let i = 0; i <= 64; i++) if (Math.abs(f(i/64)-g(i/64)) > .002) return false; return true; };
function curvePanel(pill, opts, strip, bar) {
  strip.classList.add('low');
  for (const [c, n] of CHAN) { pill(n, () => chan === c, () => { chan = c; knot = -1; panel(); }); const b = strip.lastChild; b.dot = () => bent(c); dotOn(b, b.dot()); }
  const act = (n, icon, go) => { const b = btn('opt', n, icon); b.onclick = go; opts.append(b); return b; };
  const cut = keys => { const P = curveOf(chan), at = knot-1; if (knot < 1 || knot >= P.length-1) return; setCurve(chan, P.filter((_, i) => i !== knot)); knot = -1; tuned(); if (keys) { const b = document.querySelectorAll('#panel .curve b')[at]; b && b.focus({ preventScroll:true }); } };
  const del = act('Xoá điểm', BIN, e => cut(!e.detail)), one = act('Đặt lại', REDO, () => { setCurve(chan, [[0, 0], [1, 1]]); knot = -1; tuned(); }), all = act('Đặt lại hết', REDO, () => { delete S.g.curve; draft = null; knot = -1; tuned(); });
  const box = el('div', 'curve'), pad = el('div', 'curve-in'), color = CHAN.find(c => c[0] === chan)[2]; box.style.setProperty('--c', color); box.append(pad); bar.append(box);
  pad.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="grid" d="M25 0v100M50 0v100M75 0v100M0 25h100M0 50h100M0 75h100"/><path class="base" d="M0 100L100 0"/><path class="line"/></svg>'; const line = pad.querySelector('.line'), dots = [], tip = el('span', '', 'Chạm để thêm điểm rồi kéo'); pad.append(tip);
  const show = () => { const P = curveOf(chan), f = Engine.curveFn(P); if (knot >= P.length) knot = -1; let d = ''; for (let i = 0; i <= 100; i++) d += (i ? 'L' : 'M')+i+' '+((1-f(i/100))*100).toFixed(2); line.setAttribute('d', d);
    while (dots.length > P.length) dots.pop().remove(); while (dots.length < P.length) { const b = el('b'); b.tabIndex = 0; b.setAttribute('role', 'slider'); b.setAttribute('aria-orientation', 'vertical'); b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', 100); b.onkeydown = keys; b.onkeyup = b.onblur = () => { if (pend) { commit(); show(); } }; b.onfocus = () => { const i = dots.indexOf(b); if (i !== knot) { knot = i; show(); } }; dots.push(b); pad.append(b); }
    P.forEach((p, i) => { const b = dots[i]; b.style.left = p[0]*100+'%'; b.style.top = (1-p[1])*100+'%'; b.classList.toggle('on', i === knot); b.setAttribute('aria-label', `Điểm ${i+1}`); b.setAttribute('aria-valuenow', Math.round(p[1]*100)); b.setAttribute('aria-valuetext', `vào ${Math.round(p[0]*100)}, ra ${Math.round(p[1]*100)}`); });
    tip.hidden = P.length > 2 || bent(chan); del.disabled = knot < 1 || knot >= P.length-1; one.disabled = !bent(chan) && !drawn(chan); all.disabled = !S.g.curve && !drawn(chan); for (const b of strip.children) if (b.dot) dotOn(b, b.dot()); };
  const move = (x, y) => { const P = curveOf(chan).map(p => [...p]), n = P.length-1, r = v => Math.round(v*1000)/1000; P[knot] = [knot === 0 ? 0 : knot === n ? 1 : r(clamp(x, P[knot-1][0]+.04, P[knot+1][0]-.04)), r(clamp(y, 0, 1))]; if (before) setBefore(false); live = true; setCurve(chan, P); show(); draw(); };
  const keys = e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (pend || live) commit(); return cut(true); } const d = { ArrowLeft:[-.01, 0], ArrowRight:[.01, 0], ArrowUp:[0, .01], ArrowDown:[0, -.01] }[e.key]; if (!d || knot < 0) return; e.preventDefault(); const p = curveOf(chan)[knot]; move(p[0]+d[0], p[1]+d[1]); pend = true; };
  let hold = null; const pos = e => { const r = pad.getBoundingClientRect(); return [(e.clientX-r.left)/r.width, 1-(e.clientY-r.top)/r.height, r]; };
  box.onpointerdown = e => { if (hold || e.button > 0 || busy || opening || working) return; if (pend || live) commit(); const [x, y, r] = pos(e), P = curveOf(chan); let near = 26, i = -1, was = null; e.preventDefault();
    P.forEach((p, j) => { const d = Math.hypot((p[0]-x)*r.width, (p[1]-y)*r.height); if (d < near) { near = d; i = j; } });
    if (i < 0) { if (P.length >= MAXP) { toast('Đã đủ 5 điểm. Kéo điểm đang có, hoặc chọn một điểm rồi bấm Xoá điểm.'); return; } const X = clamp(x, .04, .96); i = P.findIndex(p => p[0] > X); if (X-P[i-1][0] < .04 || P[i][0]-X < .04) return; const Q = P.map(p => [...p]); Q.splice(i, 0, [Math.round(X*1000)/1000, Math.round(Engine.curveFn(P)(X)*1000)/1000]); if (before) setBefore(false); was = { P, g:S.g.curve }; live = true; setCurve(chan, Q); }
    // kéo theo khoảng cách ngón tay đi được, nên chạm lệch một chút điểm không nhảy
    knot = i; const p = curveOf(chan)[i]; hold = { was, id:e.pointerId, dx:p[0]-x, dy:p[1]-y, x:e.clientX, y:e.clientY }; box.setPointerCapture(e.pointerId); show(); draw(); };
  box.onpointermove = e => { if (!hold || e.pointerId !== hold.id || !live && Math.hypot(e.clientX-hold.x, e.clientY-hold.y) < 2) return; if (hold.was && Math.hypot(e.clientX-hold.x, e.clientY-hold.y) < 2) return; hold.was = null; const [x, y] = pos(e); move(x+hold.dx, y+hold.dy); };
  box.onpointerup = box.onpointercancel = box.onlostpointercapture = e => { if (!hold || e.pointerId !== hold.id) return; const w = hold.was; hold = null; if (w && S.g.curve !== w.g) { const Q = curveOf(chan); if (sameCurve(w.P, Q)) { if (w.g) S.g.curve = w.g; else delete S.g.curve; draft = { S, c:chan, P:Q }; } } if (box.isConnected) { if (live) commit(); show(); } };
  show();
}

/* ---------- công thức của tôi ----------
   Chỉ giữ màu, da và trang điểm (không nắn hình, không vùng quét); nằm trong máy, tối đa 20 cái */
const MAXR = 20, partsOf = id => TABS.find(t => t.id === id).subs.flatMap(x => x[1]);
const RG = [...partsOf('color'), ...partsOf('skin')].filter(d => d.scope === 'g').map(d => d.k).concat(HSL), RF = partsOf('makeup').filter(d => d.scope === 'f').map(d => d.k), RC = partsOf('makeup').filter(d => d.colors).map(d => d.colors), RS = partsOf('makeup').filter(d => d.choice), RF2 = new Set(partsOf('makeup').filter(d => d.lo).map(d => d.k)); // RF2: thanh có cả hai chiều
let nameAll = false, naming = null, recAt = '', recs = [], wiping = false; // wiping: chạm công thức để xoá, không áp lên ảnh
/* đọc từ máy thì kiểm tra từng giá trị, tệp lưu hỏng không làm hỏng ảnh */
const num = v => typeof v === 'number' && isFinite(v) ? clamp(v, -1, 1) : null;
/* phần thêm của công thức Toàn bộ: mặt, dáng, tóc, khung cảnh, đèn. Những gì gắn với chỗ trên từng ảnh (xoá vật, mụn, chấm nhăn, nắn tay, chữ, cắt, ảnh nền riêng, từng bàn tay) thì không mang theo */
const XG = [...new Set(TABS.flatMap(t => (t.subs || []).flatMap(q => q[1])).filter(d => d.k && /^[gp]$/.test(d.scope) && !RG.includes(d.k)).map(d => d.k))], XF = partsOf('face').filter(d => d.scope === 'f').flatMap(d => SIDED.has(d.k) ? [d.k, d.k+'L', d.k+'R'] : [d.k]), XI = { bgShape:9, bgColor:1, scKind:SCENE.length-1, bgRegion:2, lockBg:1, bgNew:GRADS.length+1 }, XC = ['hairColor', 'bgC'];
function cleanX(o) {
  const g = {}, f = {}, G = o && o.g || {}, F = o && o.f || {}; for (const k of XG) { const v = num(G[k]); if (v || (v === 0 && k in GDEF)) g[k] = v; }
  for (const k in XI) if (Number.isInteger(G[k]) && G[k] >= 0 && G[k] <= XI[k] && (G[k] || k === 'lockBg')) g[k] = G[k]; for (const k of XC) if (typeof G[k] === 'string' && /^#[0-9a-f]{6}$/i.test(G[k])) g[k] = G[k];
  for (const k of XF) { const v = num(F[k]); if (v) f[k] = v; } return { g, f };
}
const hasX = r => !!r.x && Object.keys(r.x.g).length+Object.keys(r.x.f).length > 0;
function cleanLook(o) {
  const g = {}, f = o.f ? {} : null, G = o.g || {}, F = o.f || {}, ok = Presets.get(o.preset) ? o.preset : 'none';
  for (const k of RG) if (num(G[k])) g[k] = num(G[k]);
  if (G.curve) { const c = {}; for (const [k] of CHAN) { const P = G.curve[k]; if (Array.isArray(P) && P.length >= 2 && P.length <= MAXP && P[0] && P[0][0] === 0 && P.at(-1) && P.at(-1)[0] === 1 && P.every((p, i) => Array.isArray(p) && p.every(v => num(v) != null && v >= 0) && p.length === 2 && (!i || p[0] > P[i-1][0]))) c[k] = P.map(p => p.map(num)); } if (Object.keys(c).length) g.curve = c; }
  if (f) { for (const k of RF) { const v = num(F[k]) != null && (RF2.has(k) ? num(F[k]) : Math.max(0, num(F[k]))); if (v || v === 0 && k in DEFAULTS) f[k] = v; } for (const k of RC) if (typeof F[k] === 'string' && /^#[0-9a-f]{6}$/i.test(F[k])) f[k] = F[k]; for (const d of RS) if (d.list.some(x => x[0] === F[d.choice])) f[d.choice] = F[d.choice]; if (!f.mkSet) delete f.mkAmt; }
  return { preset:ok, amt:ok === 'none' ? 1 : num(o.amt) ?? 1, g, f, ...(o.x ? { x:cleanX(o.x) } : {}) };
}
const readRecs = () => { try { const L = JSON.parse(localStorage.getItem('meitan-rec')); return Array.isArray(L) ? L.filter(r => r && r.id && typeof r.name === 'string').slice(0, MAXR).map(r => ({ id:String(r.id), name:r.name.slice(0, 24), ...cleanLook(r) })) : []; } catch { return null; } };
const keepRecs = () => { try { localStorage.setItem('meitan-rec', JSON.stringify(recs)); stay(); if (window.Move) Move.touched(); return true; } catch { return false; } }; let recSafe = true;
/* Safari có thể xoá dữ liệu của trang sau 7 ngày không mở; app trên màn hình chính thì không, nhưng có kho riêng. Nhắc đúng một lần, ngay sau khi lưu công thức, đến khi áp một công thức hoặc lưu công thức khác */
const TIP = 'meitan-tip', KEEP = 'Lâu không mở, trình duyệt có thể xoá công thức. Để giữ, thêm Meitan vào màn hình chính, hoặc bấm Sao lưu để cất ra tệp.'; let tipOn = '';
function tipOnce() { tipOn = ''; if (!IOS || !recSafe || navigator.standalone || matchMedia('(display-mode:standalone)').matches) return; try { if (!localStorage.getItem(TIP)) { localStorage.setItem(TIP, '1'); tipOn = recAt; } } catch {} }
recs = readRecs() || [];
const lookNow = all => { const f = seenFaces().length ? S.faces[pick0()] : null; return cleanLook({ preset:S.preset, amt:S.presetAmt, g:S.g, f, ...(all ? { x:{ g:S.g, f } } : {}) }); };
const sameLook = (r, n) => { const f = r.f && n.f; if (r.x) { const x = cleanX({ g:S.g, f:S.faces[pick0()] }); if (JSON.stringify(f ? r.x : r.x.g) !== JSON.stringify(f ? x : x.g)) return false; } return JSON.stringify([r.preset, r.amt, r.g, f && r.f]) === JSON.stringify([n.preset, n.amt, n.g, f && n.f]); };
/* only: chỉ áp trang điểm cho một mặt, -1 là mọi mặt */
function putRec(st, r, only) {
  const g = JSON.parse(JSON.stringify(r.g)); for (const k of [...RG, 'curve']) if (k in g) st.g[k] = g[k]; else delete st.g[k];
  st.preset = r.preset; st.presetAmt = r.amt; if (r.f) st.faces.forEach((o, i) => { if (only >= 0 && only !== i) return; for (const k of [...RF, ...RC, ...RS.map(d => d.choice)]) if (k in r.f) o[k] = r.f[k]; else delete o[k]; });
  if (!r.x) return; for (const k of [...XG, ...Object.keys(XI), ...XC]) if (k in r.x.g) st.g[k] = r.x.g[k]; else delete st.g[k]; delete st.g.bgPhoto;
  if (r.f) st.faces.forEach((o, i) => { if (only >= 0 && only !== i) return; for (const k of XF) if (k in r.x.f) o[k] = r.x.f[k]; else delete o[k]; });
}
function useRec(r) { tipOn = '';
  recAt = r.id; naming = null; putRec(S, r, facePick);
  const W = r.x && Object.keys(r.x.f).length ? 'phần mặt và trang điểm' : 'trang điểm'; tuned(); if (r.f && (makesUp(r) || W !== 'trang điểm') && seenFaces().length !== 1) toast(!seenFaces().length ? `Ảnh này không thấy khuôn mặt nên ${W === 'trang điểm' ? 'phần '+W : W} chưa áp được.` : facePick < 0 ? `Đã áp ${W} cho mọi người trong ảnh.` : `Đã áp ${W} cho Mặt ${facePick+1}.`);
}
/* mở hai thẻ cùng lúc: đọc lại danh sách trước khi ghi để không mất công thức của thẻ kia */
const syncRecs = () => { if (recSafe) recs = readRecs() || recs; };
function saveRec() {
  const name = (naming || '').trim().replace(/\s+/g, ' ').slice(0, 24); if (!name) { toast('Hãy đặt tên cho công thức.'); $('#panel .name').focus(); return; }
  syncRecs(); const old = recs.find(r => r.name.toLowerCase() === name.toLowerCase()); if (old ? !confirm(`Đã có công thức "${old.name}". Thay bằng bản mới?`) : recs.length >= MAXR) { if (!old) { toast('Đã đủ 20 công thức. Gõ đúng tên một công thức đã có để thay, hoặc bấm Huỷ rồi Xoá bớt.'); $('#panel .name').focus(); } return; }
  const r = { id:old ? old.id : Date.now().toString(36)+Math.random().toString(36).slice(2, 6), name, ...lookNow(nameAll) }; recs = [r, ...recs.filter(x => x !== old)]; delete thumbCache['rec '+r.id]; recSafe = keepRecs(); naming = null; recAt = r.id; tipOnce(); panel();
  toast(recSafe ? 'Đã lưu công thức. Mở ảnh khác rồi chạm vào để áp dụng.' : 'Máy không cho lưu, công thức chỉ dùng được đến khi đóng trang.');
}
function dropRec(r) {
  if (!confirm(`Xoá công thức "${r.name}"? Ảnh đang chỉnh vẫn giữ nguyên.`)) return; syncRecs(); recs = recs.filter(x => x.id !== r.id); if (recAt === r.id) recAt = ''; if (!recs.length) wiping = false; recSafe = keepRecs(); panel(); toast('Đã xoá công thức.');
}
/* áp cho nhiều ảnh (js/batch.js): mở, nhận diện, vẽ rồi trả bộ nhớ từng ảnh; ảnh đang chỉnh không đổi */
const makesUp = r => !!r.f && RF.some(k => r.f[k] && !(k in DEFAULTS)), SKIN = partsOf('skin').filter(d => d.scope === 'g').map(d => d.k);
async function recMany() {
  if (!src || busy || opening || working || saving || modal()) return; if (pend || live) commit(); setBefore(false); syncRecs(); if (!recs.length) { panel(); return; } modals++;
  try { await Batch.open({ recs, at:recAt, run:recFile, canShare, deliver, ios:IOS, say:toast }); } finally { modals--; }
}
/* từ màn hình đầu: lấy lại ảnh đã làm hàng loạt mà chưa lưu */
async function loAgain(id) { if (src || busy || opening || modal()) return; modals++; try { await Batch.open({ recs:[], again:id, canShare, deliver, ios:IOS, say:toast }); } finally { modals--; } showDraft(); }
/* ảnh vừa làm hàng loạt cũng vào Ảnh đã chỉnh: có bước gốc và bước đã áp nên mở lại hoàn tác được. Không cất được thì ảnh vẫn làm xong bình thường, trả về câu báo */
async function shelveMade(file, d, s0, s1, pic, big) {
  try { const base = { k:null, big, faces:d.faces.map(f => [f[1][0], f[1][1]]), hands:null }, step = s => ({ s, field:null, base, patches:[], photo:null }), at = Date.now();
    const m = { id:uid(), name:(file.name || 'anh').replace(/\.[^.]+$/, ''), s:s1, field:null, big, thumb:pic.toDataURL('image/jpeg', .8), at, faces:base.faces, hands:null, base:null, photo:null, patches:[], past:{ first:true, at:1, steps:[step(s0), step(s1)] } };
    await Promise.race([Draft.gallery.add(m, file), new Promise((_, no) => setTimeout(no, 8000, new Error('slow')))]); return ''; }
  catch (e) { console.warn('Chưa cất được vào Ảnh đã chỉnh', e); return e.message === 'full' || e.name === 'QuotaExceededError' ? 'Máy sắp hết chỗ nên ảnh này chưa vào Ảnh đã chỉnh.' : ''; } finally { pic.width = 0; }
}
async function recFile(file, r, stopped) {
  let f, s0, d; const trash = [];
  try {
    const bmp = await decode(file); if (stopped()) { drop(bmp); return null; }
    const z = fitIn(bmp.width, bmp.height); f = bmp.big && z > .999 ? bmp : toCanvas(bmp, Math.max(bmp.width, bmp.height)*z); if (f !== bmp) drop(bmp); s0 = toCanvas(f, PREVIEW); trash.push(f, s0);
    let t; try { await Promise.race([Detect.load(), new Promise((_, no) => { t = setTimeout(no, 60000, new Error('slow')); })]); d = await Detect.run(s0); } catch (e) { console.warn(e); d = { faces:[], poses:[], failed:true, ...Detect.analyse(s0, [], null) }; } finally { clearTimeout(t); }
    trash.push(d.seg, d.hair); if (stopped()) return null;
    d.own = s0; d.mask = { canvas:d.seg, img:s0, hair:d.hair }; Shape.seeNose(s0, d.faces, d.info.people ? d.seg : null); d.gone = d.faces.map(() => false); d.goneP = d.poses.map(() => false); let err, was0, made0;
    for (const k of [1, 1, .8, .6]) { let q = null; const was = [S, full, det, field]; // vẽ xong trong một lượt nên mượn tạm các biến của ảnh đang chỉnh
      try { try { full = f; det = d; field = null; S = fresh(); was0 = JSON.stringify(S); putRec(S, r, -1); made0 = JSON.stringify(S); q = shoot(k, true); } finally { [S, full, det, field] = was; }
        const blob = await new Promise(ok => q.c.toBlob(ok, 'image/jpeg', .95)); if (!blob || bad(q.E)) throw new Error('toBlob');
        const n = 104, m = Math.min(q.c.width, q.c.height), thumb = Shape.mk(n, n), x = thumb.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(q.c, (q.c.width-m)/2, (q.c.height-m)/2, m, m, 0, 0, n, n);
        const big = document.createElement('canvas'); big.width = big.height = 320; { const y = big.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(q.c, (q.c.width-m)/2, (q.c.height-m)/2, m, m, 0, 0, 320, 320); }
        const kept = made0 === was0 ? '' : await shelveMade(file, d, was0, made0, big, bmp.big || null); const need = hasX(r) ? 'phần mặt, dáng, trang điểm' : makesUp(r) ? 'trang điểm' : SKIN.some(k => r.g[k]) ? 'phần da' : '', note = [need && d.failed ? `Chưa tải được bộ nhận diện nên chưa có ${need}.` : makesUp(r) && !d.faces.length ? 'Không thấy khuôn mặt nên chưa có trang điểm.' : '', k < 1 ? 'Máy thiếu bộ nhớ nên ảnh nhỏ hơn gốc.' : '', kept].filter(Boolean).join(' ');
        return { blob, thumb, note }; }
      catch (e) { console.warn(e); err = e; } finally { if (q) q.E.dispose(); }
      await new Promise(ok => setTimeout(ok, 400)); if (stopped()) return null; }
    throw new Error('memory', { cause:err });
  } finally { for (const c of trash) if (c) c.width = 0; }
}
/* sao lưu, chuyển máy (js/move.js). Dữ liệu nhận về là của người lạ: chỉ lấy đúng các mục đã biết, mọi giá trị qua cleanLook, mã công thức tự tạo mới.
   Chỉ gộp thêm: công thức giống hệt thì bỏ qua, trùng tên mà khác nội dung thì thêm số ở cuối */
const lookKey = r => JSON.stringify([r.preset, r.amt, r.g, r.f, r.x]), noLook = r => !hasX(r) && r.preset === 'none' && !Object.keys(r.g).length && !(r.f && RF.some(k => r.f[k] && !(k in DEFAULTS)));
function takeIn(o) {
  let had = 0, odd = 0, twin = 0; const known = id => id !== 'none' && Presets.list.some(p => p.id === id), out = [], add = [];
  let old = []; try { old = JSON.parse(localStorage.getItem('meitan-loc')).fav.filter(known); } catch {} // thẻ khác có thể vừa gắn sao
  const fav = new Set([...loc.fav, ...old]), f0 = fav.size; for (const id of new Set(o.fav.slice(0, 500))) if (!known(id)) odd++; else if (fav.has(id)) had++; else fav.add(id);
  syncRecs(); const looks = new Set(recs.map(lookKey)), names = new Set(recs.map(r => r.name.toLowerCase()));
  for (const x of o.recs.slice(0, 500)) {
    if (!x || typeof x !== 'object' || typeof x.name !== 'string' || !Presets.get(x.preset)) { odd++; continue; }
    const r = cleanLook(x), k = lookKey(r), base = x.name.slice(0, 200).replace(/(?:(?!\u200d)[\p{C}\s])+/gu, ' ').trim().slice(0, 24).replace(/[\ud800-\udbff\u200d]+$/, '').trim() || 'Công thức'; if (noLook(r)) { odd++; continue; } if (looks.has(k)) { had++; continue; }
    if (recs.length+add.length >= MAXR) { out.push(base); continue; }
    let name = base; for (let n = 2; names.has(name.toLowerCase()); n++) { const t = ` (${n})`; name = base.slice(0, 24-t.length).trimEnd()+t; } if (name !== base) twin++;
    looks.add(k); names.add(name.toLowerCase()); add.push({ id:Date.now().toString(36)+Math.random().toString(36).slice(2, 8), name, ...r });
  }
  const nf = fav.size-f0, n = add.length; let safe = true; if (fav.size > loc.fav.length) { loc.fav = [...fav]; safe = keepLoc(); } if (n) { recs = [...recs, ...add]; recSafe = keepRecs(); safe = safe && recSafe; } if (src) panel();
  return [nf+n ? `Đã thêm ${[nf && nf+' bộ lọc yêu thích', n && n+' công thức'].filter(Boolean).join(' và ')}.` : had && !out.length && !odd ? 'Máy đã có sẵn mọi thứ trong đó.' : 'Chưa thêm được gì mới.', twin ? `${twin} công thức trùng tên nên được thêm số ở cuối.` : '', had && (nf+n || out.length || odd) ? `${had} mục máy đã có sẵn nên bỏ qua.` : '',
    out.length ? `Máy chỉ giữ tối đa ${MAXR} công thức nên còn ${out.length} cái chưa thêm: ${out.slice(0, 3).join(', ')}${out.length > 3 ? '…' : ''}. Xoá bớt rồi nhận lại nhé.` : '', odd ? `${odd} mục app không đọc được nên bỏ qua.` : '', safe ? '' : 'Máy không cho lưu nên chỉ dùng được đến khi đóng trang.'].filter(Boolean).join(' ');
}
async function moveOpen() {
  if (busy || opening || working || saving || modal()) return; if (src) { if (pend || live) commit(); setBefore(false); } syncRecs(); modals++;
  try { await Move.open(); } finally { modals--; } const b = src ? $('#panel .mv-go') : $('#bk0'); if (b) b.focus({ preventScroll:true });
}
/* nhắc sao lưu: nút ở màn hình đầu và đầu nhóm Công thức của tôi, chỉ hiện khi có thay đổi chưa cất */
let bkWas = null; function bkShow() { const on = Move.due; $('#bkNow').hidden = !on; if (on === bkWas) return; bkWas = on; if (src && tab === 'preset' && group === MINE && naming == null && !wiping && !live && !modal()) panel(); }
if (window.Move) addEventListener('load', () => { $('#bk0').hidden = false; $('#bk0').onclick = moveOpen; $('#bkNow').onclick = () => Move.now();
  Move.start({ data:() => { syncRecs(); return { fav:loc.fav, recs:recs.map(({ id, ...r }) => r) }; }, take:takeIn, canShare, deliver, touch:TOUCH, changed:bkShow, say:toast }).catch(e => console.warn(e)); });
function moveBtn(strip) { if (!window.Move) return; const b = btn('item mv-go', 'Sao lưu, chuyển máy', 'M7 4h10M7 4l3-3M7 4l3 3M17 20H7M17 20l-3-3M17 20l-3 3M4 12h16'); b.disabled = group === MINE && (naming != null || wiping); b.onclick = moveOpen; strip.append(b); }
function recPanel(strip, bar, hint) {
  const now = lookNow(), full = recs.length >= MAXR, add = btn('item', 'Lưu bản này', 'M12 5v14M5 12h14'); add.disabled = naming != null || wiping;
  const who = wiping || seenFaces().length < 2 ? '' : naming != null || !recs.length ? ` Mặt và trang điểm lấy theo Mặt ${pick0()+1}.` : facePick >= 0 ? ` Mặt và trang điểm chỉ áp cho Mặt ${facePick+1}.` : ' Mặt và trang điểm sẽ áp cho mọi người trong ảnh.';
  hint(tipOn && tipOn === recAt && !wiping && naming == null ? KEEP : (wiping ? 'Chạm công thức muốn xoá. Ảnh đang chỉnh vẫn giữ nguyên.' : full && naming != null ? 'Đã đủ 20 công thức. Gõ tên một công thức đã có để thay.' : full ? 'Đã đủ 20 công thức. Bấm Xoá bớt để có chỗ, hoặc lưu trùng tên để thay.' : naming != null && nameAll ? 'Lưu mọi thanh đang dùng, kể cả mặt, dáng và khung cảnh. Phần làm bằng tay như xoá vật, xoá mụn thì không theo.' : recs.length ? 'Chạm để áp công thức lên ảnh này.' : 'Lưu bản này: bộ lọc, màu, da, trang điểm. Lưu toàn bộ: thêm cả mặt, dáng, khung cảnh.')+who);
  const begin = all => { if (noLook(all ? lookNow(true) : now)) { toast(all ? 'Ảnh chưa chỉnh gì nên chưa có gì để lưu.' : hasX(lookNow(true)) ? 'Ảnh mới chỉnh mặt, dáng hay khung cảnh. Bấm Lưu toàn bộ để lưu cả phần đó.' : 'Ảnh chưa chỉnh màu, da hay trang điểm nên chưa có gì để lưu.'); return; }
    const t = all ? 'Toàn bộ ' : 'Công thức '; let n = 1; while (recs.some(r => r.name === t+n)) n++; nameAll = all; naming = full ? '' : t+n; panel(); const i = $('#panel .name'); i.focus(); i.select(); };
  const whole = btn('item', 'Lưu toàn bộ', 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M12 8.500v7M8.500 12h7'); whole.disabled = add.disabled; add.onclick = () => begin(false); whole.onclick = () => begin(true); strip.append(add, whole);
  if (window.Move && Move.due && naming == null && !wiping) { const b = btn('item bk-now', 'Sao lưu ngay', 'M12 15V4M8 8l4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4'); b.onclick = () => Move.now(); strip.append(b); }
  if (recs.length) { const b = btn('item', wiping ? 'Xong' : 'Xoá bớt', wiping ? 'M4 12.500l5.500 6L20 6' : BIN); b.setAttribute('aria-pressed', wiping); b.disabled = naming != null; b.onclick = () => { wiping = !wiping; panel(); }; strip.append(b); }
  if (recs.length) { const b = btn('item', 'Áp cho nhiều ảnh', 'M8 4h12v12H8zM4 8v12h12M8 13l3.500-3.500L15 13l2-2 3 3'); b.disabled = naming != null || wiping; b.onclick = recMany; strip.append(b); }
  for (const r of recs) { const b = el('button', 'preset'); b.type = 'button'; b.title = r.name; if (wiping) b.setAttribute('aria-label', `Xoá ${r.name}`); else b.setAttribute('aria-pressed', sameLook(r, now)); b.append(thumbOf(r.preset, 'rec '+r.id), el('span', '', r.name)); b.onclick = () => wiping ? dropRec(r) : useRec(r); strip.append(b); }
  moveBtn(strip);
  if (naming != null) { const i = el('input', 'name'), ok = btn('primary', 'Lưu'), no = btn('', 'Huỷ'); i.type = 'text'; i.maxLength = 24; i.value = naming; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.setAttribute('aria-label', 'Tên công thức'); i.oninput = () => { naming = i.value; };
    no.onclick = () => { naming = null; panel(); }; ok.onclick = saveRec; i.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); saveRec(); } else if (e.key === 'Escape') { e.stopPropagation(); no.onclick(); } }; bar.append(i, ok, no); return; }
  const r = recs.find(x => x.id === recAt); if (r && !wiping) { const b = btn('big', `Xoá "${r.name}"`); b.onclick = () => dropRec(r); bar.append(b); }
}
function brushPanel(item, strip, hint) {
  hint(TOUCH ? 'Quét trực tiếp lên ảnh để nắn. Chụm hai ngón để phóng to.' : 'Quét trực tiếp lên ảnh để nắn. Lăn chuột để phóng to.');
  for (const [v, n] of [['push','Đẩy'],['grow','Phồng'],['shrink','Thu nhỏ'],['undo','Trả lại']]) { const b = btn('pill', n); b.setAttribute('aria-pressed', brush.mode === v); b.onclick = () => { brush.mode = v; panel(); }; strip.append(b); }
  strip.append(el('i', 'sep'));
  item({ k:'b_size', label:'Cỡ cọ', free:true, min:4, def:.3, get:() => brush.size/.4, set:v => brush.size = v*.4 });
  item({ k:'b_power', label:'Lực cọ', free:true, min:4, def:.5, get:() => brush.power, set:v => brush.power = v });
  if (field) { const b = btn('item', 'Xoá hết nét nắn', 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13'); b.onclick = () => { field = null; engine.setField(null); commit(); panel(); draw(); }; strip.append(b); }
}
// chuột lăn dọc trên dải nút thì cuộn ngang
for (const n of ['#panel', '#tabs']) $(n).addEventListener('wheel', e => { const t = n === '#tabs' ? $(n) : e.target.closest('.strip,.subs,.opts'); if (!t || Math.abs(e.deltaX) > Math.abs(e.deltaY) || t.scrollWidth <= t.clientWidth) return; e.preventDefault(); t.scrollLeft += e.deltaY; }, { passive:false });

/* ---------- ảnh thẻ ----------
   Mỗi cỡ đều cắt lại từ ảnh lúc vừa mở mục (entry); S.id nhớ cỡ, khung và lần mở (v) để Chỉnh khung mở đúng chỗ */
let visit = 0; const idNote = 'Cỡ đầu theo mức thường gặp. Bạn cần xem lại quy định của nơi nhận ảnh.';
/* kéo cao hay kéo chân sau khi cắt làm khung sai tỉ lệ; tính từ trạng thái vì khung ảnh có thể chưa vẽ lại */
const idOff = z => Math.abs(full.width/Shape.stretch(S.g, S.zones, full.height).yo[5]/(z.w/z.h)-1) > .01, ID_OFF = 'Ảnh đã bị kéo dài nên sai cỡ. Hãy chọn lại cỡ';
/* người được cắt: S.id.who, đếm trên ảnh lúc vừa mở mục (chưa cắt). Chưa cắt lần nào thì theo mặt đang chọn, không có thì mặt lớn nhất */
const idFaces = () => { const D = entry.base.det; return D.faces.map((f, i) => i).filter(i => !(D.gone && D.gone[i])); };
function idWho() {
  const L = idFaces(), D = entry.base.det, { width:w, height:h } = entry.base.full0; if (!L.length) return -1;
  if (S.id && S.id.v === visit && L.includes(S.id.who)) return S.id.who; if (entry.base === base && L.includes(facePick)) return facePick;
  return L.reduce((a, b) => Shape.frame(D.faces[b], w, h).fw > Shape.frame(D.faces[a], w, h).fw ? b : a);
}
const faceMid = (i, w, h) => { const P = entry.base.det.faces[i]; return [(P[234][0]+P[454][0])/2*w, (P[10][1]+P[152][1])/2*h]; };
/* vai rộng chừng hai lần mặt: người khác có phần thân hay đầu chạm vào khung thì nhắc */
const idNear = (box, who, w, h) => !!box && idFaces().some(i => { if (i === who) return false; const { fw, fh } = Shape.frame(entry.base.det.faces[i], w, h), [x, y] = faceMid(i, w, h); return Math.abs(x-box.cx) < box.w/2+fw*1.05 && y-fh*.75 < box.cy+box.h/2; });
/* đã xoá một mảng lớn sau khi cắt thì thôi nhắc; xoá vài nốt mụn thì vẫn nhắc */
const idCrowd = () => S.id && S.id.near && !patches.some(p => !p.wr && p.c.width > full.width*.1 && p.c.height > full.height*.1) ? 'Trong khung có thể còn người bên cạnh. Dùng Xoá vật để bỏ, hoặc chọn ảnh chụp một mình.' : '';
function idSizes(pill, bar, hint, opts) {
  if (!window.IdPhoto || !window.Crop) { hint('Chưa tải được phần ảnh thẻ. Hãy tải lại trang.'); return; } const was = S.id && IdPhoto.sizeOf(S.id.size), off = was && idOff(was), now = was && !off && was.id;
  hint(off ? ID_OFF+'.' : now ? idCrowd() || idWarn() || idNote : seenFaces().length ? 'Chọn cỡ, app tự cắt theo khuôn mặt. Bạn cần xem lại quy định của nơi nhận ảnh.' : 'Không tìm thấy khuôn mặt. Chọn cỡ rồi bấm Chỉnh khung để tự đặt.');
  const L = idFaces(), who = idWho(); if (L.length > 1) L.forEach(i => { const b = btn('opt', 'Mặt '+(i+1)), raw = entry.base === base; if (raw) b.dataset.face = i; b.setAttribute('aria-pressed', i === who); b.title = 'Đếm từ trái sang phải'; b.onclick = () => { if (now) { if (i !== who) idCrop(IdPhoto.sizeOf(now), false, i); } else if (raw) { facePick = i; panel(); ringOn(i); } }; opts.append(b); });
  for (const z of IdPhoto.SIZES) pill(z.name, () => now === z.id, () => idCrop(z));
  if (!now && !off && seenFaces().length) for (const [t, c] of ID_BACK) { const a = btn('primary', `Tạo 3x4 ${t}`); a.onclick = () => idAuto(c); bar.append(a); }
  else { const b = btn('big', 'Chỉnh khung'); b.disabled = !now; b.onclick = () => idCrop(IdPhoto.sizeOf(now), true); bar.append(b); if (now) { const p = btn('primary', 'Xếp tờ in'); p.onclick = () => makeSheet(IdPhoto.sizeOf(now)); bar.append(p); } }
}
/* một chạm: cắt 3x4 theo mặt cho thẳng đầu, thay nền, cân sáng nhẹ. Không đụng tới nét mặt. Xong thì đổi cỡ, đổi nền hay xếp tờ in đều được */
const ID_BACK = [['nền trắng', '#ffffff'], ['nền xanh', '#3d8bd4']];
async function idAuto(c) {
  if (!src || busy || opening || working || saving || modal() || !entry) return; const id = shown, n = visit; await idCrop(IdPhoto.sizeOf('3x4')); if (id !== shown || n !== visit || !S.id || busy) return;
  const has = !!det.info.people, b = clamp((.5-det.info.mean)*.7, 0, .2); if (has) { S.g.bgNew = 1; S.g.bgC = c; delete S.g.bgPhoto; } if (b > .03 && !S.g.bright) S.g.bright = Math.round(b*100)/100;
  commit(); panel(); draw(); toast(has ? 'Xong ảnh 3x4. Đổi cỡ hoặc bấm Xếp tờ in đều được.' : 'Đã cắt 3x4. App chưa tách được người nên giữ nền cũ.');
}
function idSheet(bar, hint) {
  const z = window.IdPhoto && S.id && IdPhoto.sizeOf(S.id.size); if (!z) { hint('Hãy chọn cỡ ở mục Cỡ ảnh trước.'); return; } if (idOff(z)) { hint(ID_OFF+' ở mục Cỡ ảnh.'); return; }
  const { nx, ny } = IdPhoto.plan(z); hint(`${nx*ny} ảnh ${z.name} trên giấy 10x15 cm, có đường cắt. In đúng cỡ gốc, đừng chọn thu phóng.`); const b = btn('primary big', 'Xếp tờ in 10x15 cm'); b.onclick = () => makeSheet(z); bar.append(b);
}
/* sau khi cắt: cân vai cho ngang, rồi mặc áo nếu có chọn. Trả ảnh mới hoặc giữ nguyên r */
async function idDress(r, w0, h0, o) {
  const c = r.canvas, t = toCanvas(c, PREVIEW), d = det.failed ? null : mapDet(r.map, w0, h0, c.width, c.height, t); t.width = 0; if (!d || !d.faces.length) return o.ao ? 'Áo chỉ ghép được khi thấy rõ khuôn mặt.' : '';
  const who = d.faces.reduce((a, f, i) => Math.abs(f[1][0]-.5) < Math.abs(d.faces[a][1][0]-.5) ? i : a, 0); let q = { image:c, face:d.faces[who], pose:d.poses.find(p => Math.abs(p[0][0]-d.faces[who][1][0]) < .12) || null, seg:d.info.people ? d.seg : null, hair:d.hair || null }, note = '';
  const swap = n => { if (q.image !== n.canvas) q.image.width = 0; q = { ...q, image:n.canvas, seg:n.seg || q.seg, hair:n.hair || q.hair, face:n.face || q.face, pose:n.pose || q.pose }; };
  try { if (o.lv && window.IdCheck && q.seg) { const n = IdCheck.level(q); if (n) { swap(n); o.deg = n.deg; r.alt = { seg:q.seg, hair:q.hair, pose:q.pose }; } } } catch (e) { console.warn(e); }
  if (o.ao && window.Outfit) { if (!q.seg) note = 'App chưa tách được người nên chưa ghép được áo.'; else try { const n = await Outfit.compose({ ...q, id:o.ao, tune:o.aoT }); if (n) swap(n); else note = 'Mặt quay nhiều quá nên chưa ghép được áo. Hãy chọn ảnh nhìn thẳng.'; } catch (e) { console.error(e); note = 'Chưa ghép được áo. Hãy thử lại.'; } if (note) o.ao = ''; }
  if (o.ao) { r.seg = q.seg; r.hair = q.hair; } r.canvas = q.image; return note;
}
/* more: đổi áo hay cân vai thì giữ nguyên khung đang có */
async function idCrop(z, adjust, to, more) {
  if (!src || busy || opening || working || saving || modals || !entry) return; if (pend || live) commit(); setBefore(false);
  const id = shown, now = S, H = history[hpos], fp = facePick, keep = {}; let who = to ?? idWho(); for (const k of ['bgNew', 'bgC', 'bgEdge', 'bgPhoto']) keep[k] = now.g[k];
  const own = now.id && now.id.v === visit, o = { lv:own ? now.id.lv !== false : true, ao:own && now.id.ao || '', aoT:own && now.id.aoT || null, ...more }; let note = ''; const undo = () => { const i = history.indexOf(H); if (i >= 0) hpos = i; restore(H); facePick = fp; panel(); draw(); syncBar(); }; let r, box;
  try {
    if (H !== entry) restore(entry); const w0 = full.width, h0 = full.height;
    if (adjust) { modals++; try { r = await Crop.open({ image:full, ratio:z.w/z.h, rect:now.id && now.id.v === visit ? now.id.box : null, title:'Chỉnh khung '+z.name, lock:true }); } finally { modals--; } if (id !== shown) return; if (!r) return undo(); box = IdPhoto.rectOf(r.map, r.canvas.width, r.canvas.height);
      if (box) { const far = i => { const [x, y] = faceMid(i, w0, h0); return Math.hypot(x-box.cx, y-box.cy); }; who = idFaces().reduce((a, b) => a < 0 || far(b) < far(a) ? b : a, -1); } }
    else if (more && own && now.id.box) { box = now.id.box; r = IdPhoto.cut(full, box); }
    else { box = IdPhoto.rect(who < 0 ? null : det.faces[who], w0, h0, det.info.people ? det.mask.canvas : null, z); r = IdPhoto.cut(full, box); }
    if (r.canvas !== full && r.map.a*r.map.d-r.map.b*r.map.c > 0) { if (o.ao || o.lv) { const B = $('#busy'); busy = true; B.textContent = o.ao ? 'Đang mặc áo…' : 'Đang cân vai…'; B.hidden = false; panel(); syncBar(); await new Promise(q => setTimeout(q, 40)); } note = await idDress(r, w0, h0, o); if (id !== shown) { r.canvas.width = 0; return; } busy = false; }
    await applyCrop(r, w0, h0, id, () => { delete S.g.height; delete S.g.legLen; for (const k in keep) if (keep[k] == null) delete S.g[k]; else S.g[k] = keep[k]; S.id = { size:z.id, box, v:visit, who, near:idNear(box, who, w0, h0), lv:o.lv, ao:o.ao, aoT:o.aoT };
      let i = history.indexOf(entry0); if (more && i >= 0) for (let j = history.indexOf(H); j > i; j--) { const q = JSON.parse(history[j].s).id; if (q && q.v === visit && !q.ao) { i = j; break; } } // thử nhiều áo: hoàn tác thì về ảnh thẻ chưa mặc áo
      if (PHONE && i >= 0 && now.id && now.id.v === visit) hpos = i; }); // máy ít bộ nhớ: cỡ mới thay cỡ vừa thử, để còn chỗ cho các bước trước đó
    if (id === shown && note) toast(note); else if (id === shown && box && box.tight) toast('Ảnh chụp sát quá nên đầu sẽ to hơn mức thường gặp.');
  } catch (e) { console.error(e); if (id !== shown) return; busy = false; $('#busy').hidden = true; undo(); toast('Chưa cắt được ảnh. Hãy thử lại.'); }
}
/* ---------- kiểm tra ảnh thẻ (js/idcheck.js) ----------
   Đo trên ảnh đang thấy, sửa gì thì đo lại. Mức so sánh là mức thường gặp, không phải quy định */
let idSeen = { at:null, L:null }, idT = 0;
function idScan() {
  const H = history[hpos], z = window.IdPhoto && S.id && IdPhoto.sizeOf(S.id.size); if (!window.IdCheck || !z || !H || det.failed) return null; if (idSeen.at === H) return idSeen.L; clearTimeout(idT);
  idT = setTimeout(() => { if (history[hpos] !== H || tab !== 'idphoto') return; if (busy || working || live || stroke || before) { idScan(); return; } let L = [];
    try { const c = toCanvas(cv, 900), i = det.faces.reduce((a, f, j) => det.gone[j] ? a : a < 0 || Math.abs(f[1][0]-.5) < Math.abs(det.faces[a][1][0]-.5) ? j : a, -1), f = det.faces[i] || null;
      L = IdCheck.check({ image:c, face:f, pose:f && det.poses.find(p => Math.abs(p[0][0]-f[1][0]) < .12) || null, seg:skinMap(), hair:det.hair || null, size:z, box:S.id.box, W:full.width, H:full.height, people:!!det.info.people, back:S.g.bgNew > 0 }) || []; if (c !== cv) c.width = 0; if (S.g.bgNew === 1) L = L.filter(q => q.act !== 'back'); if (S.id.near && idCrowd()) L.unshift({ k:'near', level:'warn', text:'Có thể còn người bên cạnh trong khung', fix:'Dùng Xoá vật để bỏ, hoặc chọn ảnh chụp một mình.', act:'' }); }
    catch (e) { console.warn(e); L = null; }
    idSeen = { at:H, L }; if (!live && !stroke) panel(); }, 250); return undefined;
}
const idWarn = () => { const L = idScan(); return L && L.length ? `${L[0].text.replace(/\.$/, '')}.${L.length > 1 ? ` Còn ${L.length-1} chỗ nữa nên sửa.` : ''} Xem mục Kiểm tra.` : ''; };
const ID_ACT = { frame:['Chỉnh khung', () => idCrop(IdPhoto.sizeOf(S.id.size), true)], back:['Đổi nền', () => { sub.idphoto = 2; panel(); }], light:['Cân sáng', () => { const b = clamp((.5-det.info.mean)*.7, -.2, .25); S.g.bright = Math.round(((S.g.bright || 0)+(Math.abs(b) < .05 ? .08 : b))*100)/100; setBefore(false); commit(); panel(); draw(); }], level:['Cân vai', () => idCrop(IdPhoto.sizeOf(S.id.size), false, undefined, { lv:true })] };
function idTest(bar, hint) {
  const z = window.IdPhoto && S.id && IdPhoto.sizeOf(S.id.size); if (!z) { hint('Chọn cỡ ở mục Cỡ ảnh trước, app sẽ xem ảnh đạt chưa.'); return; } const L = idScan(); if (L === undefined) { hint('Đang xem ảnh…'); return; } if (!L) { hint('Chưa kiểm tra được ảnh này.'); return; }
  const box = el('ul', 'idl'); if (!L.length) box.append(el('li', 'ok', 'Chưa thấy chỗ nào cần sửa.')); for (const q of L) { const li = el('li', q.level), t = el('div'); t.append(el('b', '', q.text), el('span', '', q.fix)); li.append(t); const a = ID_ACT[q.act]; if (a && !(q.act === 'level' && S.id.v !== visit)) { const b = btn('', a[0]); b.onclick = a[1]; li.append(b); } box.append(li); }
  box.append(el('li', 'say', 'So với mức thường gặp. Bạn xem thêm quy định của nơi nhận ảnh.')); bar.append(box);
}
/* ---------- áo (js/outfit.js) ---------- */
function idWear(strip, bar, hint) {
  if (!window.Outfit) { hint('Chưa tải được phần ghép áo. Hãy tải lại trang.'); return; } const z = window.IdPhoto && S.id && IdPhoto.sizeOf(S.id.size); if (!z) { hint('Hãy chọn cỡ ở mục Cỡ ảnh trước, rồi chọn áo.'); return; }
  if (!seenFaces().length || !det.info.people) { hint('Chưa thấy rõ người trong ảnh nên chưa ghép được áo.'); return; } const own = S.id.v === visit, now = own && S.id.ao || '', put = o => idCrop(z, false, undefined, o);
  const add = (id, name, on, go) => { const b = btn('item kind', name), i = el('i', 'look'); if (id) tile(i, 'a_'+id, () => Outfit.thumb(id, 112)); else i.style.background = '#2a2a2e'; b.prepend(i); b.setAttribute('aria-pressed', on); b.onclick = go; strip.append(b); };
  add('', 'Áo của bạn', !now, () => { if (now) put({ ao:'', aoT:null }); }); for (const q of Outfit.LIST) add(q.id, q.name, now === q.id, () => { if (now !== q.id) put({ ao:q.id, aoT:now ? S.id.aoT : null }); });
  if (!now) { hint('Chọn áo, app tự mặc theo cổ và vai.'); return; } const t = { dx:0, dy:0, k:1, ...(S.id.aoT || {}) }; hint('Chưa khớp thì chỉnh thêm ở hàng nút dưới.');
  for (const [n, say, o] of [['↑', 'Áo lên', { dy:t.dy-.03 }], ['↓', 'Áo xuống', { dy:t.dy+.03 }], ['←', 'Áo sang trái', { dx:t.dx-.03 }], ['→', 'Áo sang phải', { dx:t.dx+.03 }], ['−', 'Áo nhỏ lại', { k:t.k-.04 }], ['+', 'Áo to ra', { k:t.k+.04 }]]) { const b = btn('nho', n), v = { ...t, ...o }; b.title = say; b.setAttribute('aria-label', say); b.disabled = Math.abs(v.dx) > .35 || Math.abs(v.dy) > .35 || v.k < .75 || v.k > 1.35; b.onclick = () => put({ aoT:v }); bar.append(b); }
}
async function makeSheet(z) {
  if (!src || busy || opening || working || saving || modal()) return; if (pend || live) commit(); setBefore(false); const id = shown, B = $('#busy'); let blob, n, c;
  working = true; syncBar(); panel(); B.textContent = 'Đang xếp tờ in…'; B.hidden = false; await new Promise(r => setTimeout(r, 40));
  if (id !== shown) { working = false; panel(); syncBar(); return; }
  try { const p = await current(), o = IdPhoto.sheet(p, z); p.width = 0; c = o.canvas; n = o.n; const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .95)); if (!b) throw new Error('toBlob'); blob = await IdPhoto.dpi(b); }
  catch (e) { console.error(e); if (id === shown) toast('Chưa xếp được tờ in. Hãy thử lại.'); }
  working = false; if (id === shown) B.hidden = true; panel(); syncBar(); if (!blob || id !== shown || modal()) return;
  const size = { w:c.width, h:c.height, cut:false }, f = new File([blob], `${fileName}-to-in-${z.id}.jpg`, { type:'image/jpeg' }); c.width = 0; f.at = kept; // lưu tờ in không tính là đã lưu ảnh
  IdPhoto.show(f, `${n} ảnh ${z.name}, giấy 10x15 cm, 300 dpi. In đúng cỡ gốc rồi cắt theo đường kẻ.`, () => { made = size; if (canShare(f)) share(f); else download(f); }, !IOS && canShare(f) ? () => { made = size; download(f); } : null);
}

/* ---------- so sánh hai nửa ----------
   Nửa trái là ảnh gốc, đè lên khung ảnh; vạch chia tính theo khung nhìn nên phóng to vẫn kéo được.
   Chỉ nút tròn bắt chạm (id, at: ngón đang giữ nút); chạm lên vạch thì vào ảnh bên dưới */
const split = { on:false, x:.5, key:null, id:null, at:null };
function splitDraw() {
  sp.hidden = cutEl.hidden = !split.on || before; if (sp.hidden) return; const key = [base, cv.width, cv.height]; if (split.key && split.key.every((v, i) => v === key[i])) return;
  split.key = key; sp.width = cv.width; sp.height = cv.height; const x = sp.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, sp.width, sp.height); x.imageSmoothingQuality = 'high'; { const c = srcWas(); x.drawImage(c, 0, 0, cv.width, cv.width*c.height/c.width); }
}
function splitPlace(X, w, W) { if (!split.on) return; const x = clamp(split.x*W, Math.max(0, X), Math.min(W, X+w)); sp.style.clipPath = `inset(0 ${Math.max(0, w-(x-X))}px 0 0)`; cutEl.style.left = x+'px'; cutEl.setAttribute('aria-valuenow', Math.round(x/W*100)); }
function setSplit(v) { split.on = v; split.id = null; split.x = .5; split.key = null; cmp.setAttribute('aria-pressed', v); if (!v) { sp.hidden = cutEl.hidden = true; sp.width = sp.height = 1; } else if (src) { setBefore(false); splitDraw(); layout(); } }
cmp.onclick = () => setSplit(!split.on);
cutEl.onpointerdown = e => { if (e.button > 0 || pts.size || split.id != null) return; e.stopPropagation(); cutEl.setPointerCapture(e.pointerId); split.id = e.pointerId; split.at = [e.clientX, e.clientY]; };
cutEl.onpointermove = e => { if (e.pointerId !== split.id) return; split.at = [e.clientX, e.clientY]; const r = stage.getBoundingClientRect(); split.x = clamp((e.clientX-r.left)/r.width, 0, 1); layout(); };
cutEl.onpointerup = cutEl.onpointercancel = cutEl.onlostpointercapture = e => { if (e.pointerId === split.id) split.id = null; };
cutEl.onkeydown = e => { const d = { ArrowLeft:-.03, ArrowRight:.03 }[e.key]; if (!d) return; e.preventDefault(); split.x = clamp(split.x+d, 0, 1); layout(); };

/* ---------- con mắt trước / sau ---------- */
function setBefore(v) { if (before === v) return; before = v; if (pk.L) $('#mark').hidden = v; if (patches.length || base.hd) engine.setSource(v ? srcWas() : src, src.width, src.height, blurOf(src.width, src.height)); showBadge(); draw(); }
const showBadge = () => { $('#eye').setAttribute('aria-pressed', before); $('#badge').hidden = !before; };
$('#eye').onclick = () => setBefore(!before);

/* ---------- mở ảnh ---------- */
function toCanvas(bmp, max, grow = 1) { const k = Math.min(grow, max/Math.max(bmp.width, bmp.height)), c = Shape.mk(bmp.width*k, bmp.height*k), x = c.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); return c; }
const blurOf = (w, h) => { let m = 0; for (const f of det.faces) m = Math.max(m, Shape.frame(f, w, h).fw); return m ? m*.028 : Math.max(w, h)*.007; };
/* HEIC/HEIF (iPhone): Chrome và Edge không tự đọc được nên giải mã bằng libheif, chỉ tải khi cần */
const HEIC = 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/heic-to.min.js';
let heicLib;
const looksHeic = async f => { const b = new Uint8Array(await f.slice(0, 12).arrayBuffer()), t = String.fromCharCode(...b); return t.slice(4, 8) === 'ftyp' && !/avi[fs]/.test(t.slice(8)); };
const drop = b => { if (b) b.close ? b.close() : b.width = 0; };
/* ảnh quá lớn trên điện thoại: thu nhỏ ngay khi đọc, không giữ cả bản lớn trong bộ nhớ */
async function shrink(file, lim = MAX_IN) {
  const u = URL.createObjectURL(file), i = new Image();
  try { await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const W = i.naturalWidth, H = i.naturalHeight; if (!(W*H > lim)) return null; const c = toCanvas(i, Math.max(W, H)*Math.sqrt(lim/(W*H))); c.big = [W, H]; return c; }
  catch { return null; } finally { URL.revokeObjectURL(u); }
}
async function decode(file, onHeic, lim) { // lim: chỉ cần bản nhỏ chừng này điểm ảnh
  if (PHONE || lim) { const c = await shrink(file, lim); if (c) return c; }
  try { return await createImageBitmap(file, { imageOrientation:'from-image' }); }
  catch (e) {
    if (!await looksHeic(file)) throw e;
    onHeic && onHeic(); let lib;
    try { lib = await (heicLib = heicLib || import(HEIC)); } catch { heicLib = null; throw new Error('heic-net'); }
    let b = await lib.heicTo({ blob:file, type:'bitmap' }); const W = b.width, H = b.height;
    if ((PHONE || lim) && W*H > (lim || MAX_IN)) { const c = toCanvas(b, Math.max(W, H)*Math.sqrt((lim || MAX_IN)/(W*H))); c.big = [W, H]; drop(b); b = c; } // thu nhỏ trước khi đổi màu
    return await fromP3(file, b);
  }
}
/* ảnh iPhone dùng dải màu Display P3, bộ giải mã trả về số thô nên phải đổi sang sRGB, nếu không ảnh bị nhạt */
async function fromP3(file, bmp) {
  try {
    const t = new TextDecoder('latin1').decode(await file.slice(0, 262144).arrayBuffer()).replace(/\0/g, '');
    if (!/Display P3/.test(t) && !/colrnclx\x0c/.test(t)) return bmp;
    const c = Shape.mk(bmp.width, bmp.height), x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(bmp, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height); x.putImageData(new ImageData(d.data, c.width, c.height, { colorSpace:'display-p3' }), 0, 0);
    c.big = bmp.big; drop(bmp); return c;
  } catch (e) { console.warn(e); return bmp; }
}
/* chừa chỗ cho phần chân kéo dài và giới hạn bộ nhớ đồ hoạ */
const fitIn = (W, H) => { const M = engine.maxTex; return Math.min(1, M/W, (M > 8192 ? M/1.65 : M)/H, Math.sqrt(MAX_IN/(W*H))); };
async function open(file, again) { // again: đang mở lại bản dở, chưa xoá bản đã giữ
  if (!file || parked) return; const id = ++loadId, B = $('#busy'); let bmp, err;
  opening++; if (!working) { B.textContent = 'Đang mở ảnh…'; B.hidden = false; } panel(); syncBar();
  try { bmp = await decode(file, () => { if (id === loadId) { $('#busy').textContent = 'Đang đọc ảnh iPhone…'; $('#busy').hidden = false; } }); } catch (e) { console.error(e); err = e; }
  opening--; panel(); syncBar();
  if (id < shown) { drop(bmp); if (!busy && !opening && !working) B.hidden = true; return; }
  B.textContent = opening ? 'Đang mở ảnh…' : working && err ? 'Đang xoá…' : doing; B.hidden = !busy && !opening && !(working && err);
  if (err) { toast(err.message === 'heic-net' ? 'Chưa tải được bộ đọc ảnh iPhone. Kiểm tra mạng rồi thử lại.' : 'Không đọc được tệp này. App nhận ảnh HEIC, JPG, PNG và WebP.'); return; }
  cut = !again && !cutNot; $('#toast').hidden = true; fileName = (file.name || 'anh').replace(/\.[^.]+$/, '');
  // vừa tải lại trang thì máy có thể chưa trả xong bộ xử lý ảnh của trang cũ: đợi rồi thử lại vài lần
  for (let i = 0; !engine; i++) try { engine = new Engine(cv); } catch (e) { if (!resuming || i > 7) { console.error(e); if (!opening && !busy) B.hidden = true; toast(e.message); return; } B.textContent = 'Đang mở lại ảnh của bạn…'; B.hidden = false; await new Promise(r => setTimeout(r, 300+i*200)); if (id < shown || id !== loadId) { drop(bmp); return; } }
  const W0 = bmp.width, H0 = bmp.height, big = bmp.big || [W0, H0], k = fitIn(W0, H0); keepNew(file, again);
  hdFree(); dropStroke0(); const gone = [...history]; if (base) gone.push({ base, patches }, { base:origin, patches:[] }); history = []; hpos = -1; entry = entry0 = base = origin = null; patches = []; purge(gone); freeComp(); hideShare();
  const f = bmp.big && k > .999 ? bmp : toCanvas(bmp, Math.max(W0, H0)*k); base = origin = { full0:f, src0:toCanvas(f, PREVIEW), big:f.width < big[0]-1 ? big : null }; if (f !== bmp) drop(bmp);
  if (base.big) toast(`Ảnh ${big[0]} x ${big[1]} rất lớn nên app chỉnh và lưu ở cỡ ${f.width} x ${f.height}.`);
  setSplit(false); tab = ''; shown = id; Shape.wallStop(); edgeIn = edgeWas = null; lateN = neckT = 0; busy = true; tries = 0; skip.hidden = true; doing = B.textContent = DETECT; field = null; live = pend = false; saveSize = 0; before = false; showBadge(); view.k = 1; view.x = view.y = 0; facePick = -1; showZone = false;
  det = base.det = { faces:[], poses:[], ...Detect.analyse(base.src0, [], null) }; S = fresh(); compose(); $('#empty').hidden = true; cv.hidden = false; $('#busy').hidden = false; paint(); panel(); syncBar();
  await new Promise(r => setTimeout(r, 60));
  const d = await detect(src, id); if (id !== shown) return;
  det = base.det = d; base.mask = null; busy = false; S = fresh(); compose(); thumbs(); commit(); if (!opening) B.hidden = true; else if (B.textContent === DETECT) B.textContent = 'Đang mở ảnh…'; panel(); syncBar(); paint(); warm(id); arm(); if (d.failed && Detect.pending) late();
}
const dropStroke0 = () => { pickOff(); if (stroke && stroke.mask) freeStroke(stroke); stroke = null; $('#mark').hidden = true; };
/* mô hình tải lâu: sau 4 giây cho bỏ qua để chỉnh màu trước, sau 1 phút thì tự bỏ qua */
const DETECT = 'Đang nhận diện…', skip = btn('primary', 'Chỉnh màu trước'); skip.id = 'skip'; skip.hidden = true; stage.append(skip); let doing = DETECT;
const loadText = () => { const { n, all, full } = Detect.step, mb = v => Math.round(v/1e6); return full ? 'Đang mở bộ nhận diện…' : `${Detect.ever ? 'Đang tải' : 'Lần đầu tải'} bộ nhận diện: ${mb(n)}/${mb(all)} MB`; };
async function models(id) {
  if (Detect.loaded) return; let t1, t2; const B = $('#busy'), t0 = Date.now(), say = t => { doing = t; if (id === shown && !opening && B.textContent !== t) B.textContent = t; };
  // số chạy đều nên trình đọc màn hình chỉ đọc câu đầu
  const t3 = setInterval(() => { if (id !== shown || Date.now()-t0 < 1200) return; const on = doing !== DETECT; say(loadText()); if (on) B.setAttribute('aria-live', 'off'); }, 400);
  const stop = new Promise((_, no) => { const off = () => no(new Error('skip')); t2 = setTimeout(off, 60000);
    t1 = setTimeout(() => { if (id !== shown) return; skip.onclick = off; skip.hidden = false; }, 4000); });
  try { await Promise.race([Detect.load(), stop]); } finally { clearTimeout(t1); clearTimeout(t2); clearInterval(t3); B.removeAttribute('aria-live'); if (id === shown) { skip.hidden = true; say(DETECT); } }
}
let lostSaid = ''; const lostText = () => lostSaid = Detect.pending ? loadText().replace(/…$/, '')+'. Xong app tự bật phần này.' : Detect.loaded && busy ? 'Đang nhận diện khuôn mặt…' : 'Chưa tải được bộ nhận diện. Kiểm tra mạng rồi bấm Thử lại.';
/* số trong ghi chú của mục đang mở chạy theo, không dựng lại bảng */
const lostTick = () => { const was = lostSaid; if (!was || !Detect.pending || lostText() === was) return; for (const p of $('#panel').querySelectorAll('.hint')) if (p.textContent.startsWith(was)) p.textContent = lostSaid+p.textContent.slice(was.length); };
const CUT = 'Mạng bị ngắt nên chưa tải xong bộ nhận diện. Có mạng lại thì app tự tải tiếp, hoặc bạn vào mục Mặt bấm Thử lại.';
const retry = bar => { if (!det.failed || Detect.pending || (Detect.loaded && busy)) return; const b = btn('big', 'Thử lại'); b.onclick = () => { tries = 0; again(); }; bar.append(b); };
/* mô hình về muộn: chờ lúc người dùng rảnh tay rồi nhận diện, giữ nguyên các chỉnh sửa */
let lateOn = false, tries = 0; // tries: số lần đã tự tải lại; mạng chớp hay đổi Wi-Fi sang 4G thì máy không báo có mạng lại
const soon = () => { if (tries < 3) setTimeout(() => { if (navigator.onLine && !Detect.pending) relate(); }, 5000*3**tries++); };
function late() {
  if (lateOn) return; lateOn = true; const t = setInterval(lostTick, 1000);
  const go = () => { if (!src || !(busy || base.det.failed)) lateOn = false; else if (busy || opening || working || saving || modal() || stroke || pts.size || live || pend) setTimeout(go, 700); else { lateOn = false; again(); } };
  Detect.load().then(go, () => { lateOn = false; if (src && det.failed) { if (!live && !stroke) panel(); if (!tries && !modal()) toast(CUT); soon(); } }).finally(() => clearInterval(t));
}
async function again() {
  if (!src || busy || opening || working || saving || modal() || stroke || !base.det.failed) return; if (pend || live) commit(); setBefore(false);
  const id = shown, nb = base; busy = true; $('#busy').textContent = DETECT; $('#busy').hidden = false; panel(); syncBar(); await new Promise(r => setTimeout(r, 60));
  // ảnh đã làm nét là cùng một bức với bản trước đó: nhận diện một lần, ghi cho cả nhóm để Tắt, hoàn tác, Về ảnh gốc vẫn biết mặt
  const root = b => { while (b.hd && b.hd.from.src0.width > 1) b = b.hd.from; return b; }, r0 = root(nb), kin = new Set([nb]); for (let b = nb; b !== r0;) kin.add(b = b.hd.from); for (const H of [...history, entry, entry0, { base:origin }]) if (H && H.base.det.failed && root(H.base) === r0) kin.add(H.base);
  const d = await detect(r0.src0, id); if (id !== shown) return; busy = false; if (!opening) $('#busy').hidden = true;
  if (!d.failed) { const z0 = JSON.stringify(defaultZones()), was = nb.det; for (const b of kin) { b.det = d; b.mask = null; } det = d; facePick = -1; const z1 = defaultZones();
    // các bước đã có chưa biết mặt nào: thêm chỗ cho từng mặt để hoàn tác vẫn đúng
    if (was.hands) d.hands = was.hands; const fit = st => { st.faces = d.faces.map((_, i) => st.faces[i] || {}); if (JSON.stringify(st.zones) === z0 && !st.g.height && !st.g.legLen) st.zones = { ...z1 }; return st; };
    S = fit(S); for (const H of new Set([...history, entry, entry0])) if (H && kin.has(H.base)) H.s = JSON.stringify(fit(JSON.parse(H.s)));
    compose(); thumbs(); warm(id); }
  panel(); syncBar(); paint(); if (d.failed && Detect.pending) late();
}
const relate = () => { if (src && det.failed) { late(); if (tab && !busy && !live && !stroke) panel(); } };
addEventListener('online', () => { tries = 0; relate(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine && !Detect.pending) relate(); }); // iPhone ngắt việc tải khi app nằm nền: quay lại thì tải tiếp
async function detect(im, id) { try { await models(id); return id === shown ? await Detect.run(im) : null; } catch (e) { if (id !== shown) return null; if (e.message === 'skip') toast('Bạn chỉnh màu trước nhé. Tải xong, app tự bật phần mặt, da và dáng.'); else { console.error(e); toast(Detect.step.n ? CUT : 'Chưa tải được bộ nhận diện khuôn mặt. Kiểm tra mạng rồi vào mục Mặt bấm Thử lại.'); soon(); } return { faces:[], poses:[], failed:true, ...Detect.analyse(im, [], null) }; } }
/* tính sẵn vùng viền và da dưới cằm từng khuôn mặt lúc rảnh, mỗi lượt một đoạn ngắn: lần kéo đầu tiên không khựng mà trong lúc tính cũng không đứng máy */
function warm(id) { const B = base; const pre = () => { if (id !== shown) return; if (live) setTimeout(pre, 800); else engine.warm(['retouchX','bgpre','bokeh','bgmix']); }; setTimeout(pre, 500); idle(id); }
let idling = null; const moved = () => S && S.faces.some(f => Object.values(f).some(v => typeof v === 'number' && v)); Shape.wallDone = () => { if (src && moved()) draw(); }; // nền sau cổ vừa xong ở luồng phụ: đang chỉnh thì vẽ lại ngay
function idle(id) { const B = base, D = B && B.det; if (!D || idling === D) return; idling = D; const end = () => { if (idling === D) idling = null; };
  // có luồng phụ: giao ngay phần viền, da dưới cằm của mọi mặt, viền xong thì giao tiếp phần nền; không có thì làm từng đoạn tại chỗ, nền làm sau cùng
  const N = D.faces.length, none = () => !N || det !== D || !det.info.people; let n = 0, m = 0;
  const go = () => { if (id !== shown || B !== base || B.det !== D) return end(); const off = stroke || busy || working || saving, ms = live || keep.down ? 6 : 24; let rest = 4;
    if (!off) { const from = neckFrom(), rim = i => Shape.prime(D.faces, i, src.width, src.height, from, ms, true), neck = i => !!Shape.neckFill(D.faces[i], D.faces, from, ms);
      if (Shape.wallHere && n < N) { if (Shape.prime(D.faces, n, src.width, src.height, from, ms)) n++; }
      else { const edge = Shape.wallHere || !D.faces.map((_, i) => rim(i)).includes(false); if (!Shape.wallHere && m < N) neck(m++); // mỗi lượt cắt sẵn một mặt
        const r = !edge ? false : none() || wallOf(ms); if (r && (Shape.wallHere || (m >= N && !D.faces.map((_, i) => neck(i)).includes(false)))) { end(); if (N && moved()) draw(); return; } if (r !== null && m >= N) rest = 30; } } setTimeout(go, off ? 250 : rest); }; setTimeout(go, Shape.wallHere ? 300 : 30); }
/* mở ảnh mới từ nút, kéo thả hoặc dán: ảnh đang chỉnh được cất vào Ảnh đã chỉnh, cất không được mới hỏi */
const LOSING = 'Mở ảnh khác? App chưa giữ được các chỉnh sửa trên ảnh này nên sẽ mất.';
async function openNew(f) { if (!f || modal() || parked) return; if (src && !await stash() && (unsaved() || working || live) && !confirm(LOSING)) return; return open(f); }

/* ---------- bản đang làm dở (js/draft.js) ----------
   Điện thoại hay đóng trang khi chuyển app. Ảnh và bước đang chỉnh được giữ trong máy: ghi sau mỗi lần chỉnh một chút, chỉnh liên tục thì cũng không quá vài giây, và khi rời trang.
   Ghi từ history[hpos] nên không đụng tới phần đang kéo; màn Trang trí đang mở thì ghi kèm các lớp đang có. Lỗi thì thử lại sau, máy hết chỗ thì nhắc một lần */
const keep = { id:'', file:null, at:null, saved:false, bad:0, retry:0, told:false, seq:0, first:0, on:false, more:false, t:0, down:false, thumb:'', had:false }, blobOf = new WeakMap(), keyOf = new WeakMap(), uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2, 8);
const KEEP_MAX = 4000, KEEP_AGAIN = 40000; // chờ lâu nhất khi chỉnh liên tục; nghỉ giữa các lần thử lại
for (const n of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(n, () => { keep.down = n === 'pointerdown'; }, { capture:true, passive:true });
const keepIn = ms => { clearTimeout(keep.t); keep.t = setTimeout(keepNow, ms); };
/* ảnh đã nén sẵn thì ghi nhanh, còn phải nén thì đợi ngừng tay lâu hơn */
const keepSoon = ms => { const now = Date.now(); if (!keep.first) keep.first = now; keepIn(ms ?? Math.max(0, Math.min(history[hpos] && picsOf(history[hpos]).some(([c]) => !blobOf.has(c)) ? 1500 : 300, keep.first+KEEP_MAX-now))); };
const shelve = id => Draft.archive(id).catch(e => console.warn(e)).then(() => { if (id !== keep.id) Draft.free(id); galShow(); }); // ảnh đã chỉnh thì cất sang mục Ảnh đã chỉnh, không xoá
const dropDraft = id => !id ? Promise.resolve() : Draft.clear(id).catch(e => console.warn(e)).then(() => { if (id !== keep.id) Draft.free(id); });
/* ảnh khác vừa mở: bản đang giữ là của ảnh cũ nên cất đi. id: đang mở lại đúng bản này */
function keepNew(file, id) {
  const old = id ? [] : [...new Set([keep.id, seenDraft])]; if (id && keep.id && keep.id !== id) old.push(keep.id); clearTimeout(keep.t); keep.seq++;
  Object.assign(keep, { id:id || uid(), file, at:null, bad:0, retry:0, told:false, first:0, thumb:'', had:!!id }); Draft.hold(keep.id); for (const q of old) if (q) shelve(q); if (!id) { seenDraft = ''; $('#draft').hidden = true; }
}
/* exact: canvas nào khớp từng điểm ảnh với tệp đã nén. sure: cần khớp (lúc cập nhật app), nên nén lại bằng PNG */
const exact = new WeakSet();
async function encoded(c, type, sure) { if (blobOf.has(c) && (!sure || exact.has(c))) return; if (sure) type = 'image/png'; const b = await new Promise(ok => c.toBlob(ok, type, 1)); if (!b) throw new Error('toBlob'); blobOf.set(c, b); keyOf.set(c, uid()); if (type === 'image/png') exact.add(c); }
function keepThumb() { if (before && keep.thumb) return keep.thumb; const n = 320, m = Math.min(cv.width, cv.height), c = Shape.mk(n, n), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; for (const s of dc.hidden ? [cv] : [cv, dc]) x.drawImage(s, (cv.width-m)/2, (cv.height-m)/2, m, m, 0, 0, n, n); return keep.thumb = c.toDataURL('image/jpeg', .8); }
/* nét nắn tay khá nặng mà bước nào cũng có thể trỏ tới: để thành tệp riêng, ghi một lần */
const nets = new WeakMap(), netOf = f => { if (!nets.has(f)) { nets.set(f, new Blob([f.data])); keyOf.set(f, uid()); } return nets.get(f); }, isNet = f => !!f && f.data instanceof Float32Array;
const netIn = async (f, blobs) => ({ w:f.w, h:f.h, data:new Float32Array(await blobs[f.fk].arrayBuffer()) });
/* các canvas mà bước H cần giữ */
function picsOf(H) { const ph = photos.get(photoOf(H.s)), L = H.base === origin ? [] : [[H.base.full0, 'image/jpeg']]; if (H.base.worn && H.base.det.seg) { L.push([H.base.det.seg, 'image/png']); if (H.base.det.hair) L.push([H.base.det.hair, 'image/png']); } if (ph) L.push([ph, 'image/jpeg']); for (const p of H.patches) { L.push([p.c, 'image/png']); if (p.hole) L.push([p.hole, 'image/png']); } return L; }
/* gói bước H lại để ghi; mọi canvas phải nén xong từ trước */
function pack(H, lay, up, past) {
  const parts = [['file', keep.file]], put = c => { const k = keyOf.get(c); if (!parts.some(p => p[0] === k)) parts.push([k, blobOf.get(c)]); return k; }, one = f => { const M = new Map(); return o => { if (!M.has(o)) M.set(o, f(o)); return M.get(o); }; };
  const fieldIn = f => { if (!isNet(f)) return f; const b = netOf(f), k = keyOf.get(f); if (!parts.some(p => p[0] === k)) parts.push([k, b]); return { fk:k, w:f.w, h:f.h }; };
  // các bước dùng chung ảnh gốc hay mảnh vá thì trỏ vào cùng một mục, mở lại vẫn còn chung
  const baseIn = one(b => ({ k:b === origin ? null : put(b.full0), ...(b.worn && b.det.seg ? { seg:put(b.det.seg), hair:b.det.hair ? put(b.det.hair) : null } : {}), big:b.big, faces:b.det.faces.map(f => [f[1][0], f[1][1]]), hands:b.det.hands, ...(b.hd && b.hd.from === origin && !b.hd.patches.length ? { hd:b.hd.amt } : {}) })), setIn = one(L => L.map(p => ({ x:p.x, y:p.y, bg:p.bg, wr:p.wr, wipe:p.wipe, c:put(p.c), hole:p.hole ? put(p.hole) : null }))), photoIn = q => { const ph = photos.get(photoOf(q)); return ph ? put(ph) : null; }; let s = H.s;
  if (lay) { const q = JSON.parse(s); q.layers = lay.items; if (lay.items.length) q.layZ = knots(); else delete q.layZ; s = JSON.stringify(q); }
  const b = baseIn(H.base), P = past && { first:past.first, at:past.at, steps:past.steps.map((h, i) => ({ s:lay && i === past.at ? s : h.s, field:fieldIn(h.field), base:baseIn(h.base), patches:setIn(h.patches), photo:photoIn(h.s) })) };
  return [{ ...(up || {}), ...(P ? { past:P } : {}), id:keep.id, name:fileName, s, field:fieldIn(H.field), big:b.big, thumb:keepThumb(), at:Date.now(), faces:b.faces, hands:b.hands, ...(b.hd ? { hd:b.hd } : {}), base:b.k, photo:photoIn(H.s), patches:setIn(H.patches) }, parts];
}
/* now: true là đang rời trang, phải gửi ghi ngay; 'all' là sắp mở ảnh khác, ghi luôn không chờ rảnh tay */
async function keepNow(now) {
  const all = now === 'all'; now = now === true; clearTimeout(keep.t); if (parked) return; const H = history[hpos]; if (!src || !H) return; const lay = window.Layers && Layers.current(), at = lay ? lay.at : H, id = keep.id, saved = !lay && H === kept; // lưu hay gửi ảnh xong vẫn giữ bản này, chỉ ghi thêm là đã lưu
  if (!lay && hpos < 1 && !keep.had) { keep.first = 0; if (keep.at || keep.on) { keep.at = null; keep.seq++; await dropDraft(id); } return; }
  if (at === keep.at && saved === keep.saved) { keep.first = 0; return; }
  if (now) { if (!picsOf(H).some(([c]) => !blobOf.has(c))) { try { const w = Draft.writeNow(...pack(H, lay, { saved }, pastOf(2, H))); if (w) { const n = ++keep.seq; w.then(() => kept1(id, n, at, saved), () => { if (id === keep.id) keepIn(1000); }); return; } } catch (e) { console.warn(e); } } }
  else if (!all && (keep.down || live || stroke || busy || working || saving)) return keepIn(keep.first ? 300 : 1000);
  else if (!all && keep.retry > Date.now()) return keepIn(keep.retry-Date.now());
  if (keep.on) { keep.more = true; return; } keep.on = true; const n = ++keep.seq; let miss = null;
  try {
    for (const [c, type] of picsOf(H)) await encoded(c, type);
    const pre = H.base.worn && history[history.indexOf(H)-1]; if (pre && !now) for (const [c, type] of picsOf(pre)) if (c.width) await encoded(c, type); // ảnh thẻ đã mặc áo: giữ cả bước trước để còn về được áo cũ
    if (id === keep.id && n === keep.seq) { if (await Draft.write(...pack(H, lay, { saved }, pastOf(2, H)), () => n !== keep.seq || id !== keep.id)) kept1(id, n, at, saved); }
  } catch (e) { miss = e; }
  keep.on = false; if (miss && id === keep.id && history.includes(H)) keepFail(miss);
  if (keep.more) { keep.more = false; if (document.hidden) keepNow(true); else keepSoon(); } // rời trang rồi thì ghi luôn, hẹn giờ có thể không chạy nữa
}
/* sắp mở ảnh khác: ghi nốt bước cuối để ảnh nằm đủ trong Ảnh đã chỉnh. Trả false nếu chưa giữ được */
async function stash() {
  if (!src || (hpos < 1 && !keep.had && !live && !pend)) return true; if (working || saving || busy || stroke || opening) return false; if (pend || live) commit(); const H = history[hpos], B = $('#busy'); if (keep.at === H) return true;
  opening++; B.textContent = 'Đang cất ảnh đang chỉnh…'; B.hidden = false; panel(); syncBar();
  try { for (let i = 0; i < 200 && keep.on; i++) await new Promise(r => setTimeout(r, 50)); await keepNow('all'); return keep.at === H; } catch (e) { console.warn(e); return false; } finally { opening--; if (!opening && !busy) B.hidden = true; panel(); syncBar(); }
}
/* nút ở màn hình đầu, kèm số ảnh */
async function galShow() { const b = $('#gal0'); if (!b || src) return; let n = 0; try { n = (await Draft.gallery.list()).length; } catch (e) { console.warn(e); } b.hidden = !n; b.textContent = `Ảnh đã chỉnh (${n})`; }
async function galleryOpen() {
  if (!window.Gallery || busy || opening || working || saving || modal()) return; menuOpen(false); if (src) { if (pend || live) commit(); setBefore(false); } let o = null; modals++;
  try { o = await Gallery.open({ list:Draft.gallery.list, drop:Draft.gallery.drop, say:toast }); } finally { modals--; }
  if (!o) { if (!src) { showDraft(); galShow(); } return; } if (src && !await stash() && unsaved() && !confirm(LOSING)) return;
  try { await Draft.gallery.back(o.id); } catch (e) { console.warn(e); } return reopen(o.id, false, true);
}
function kept1(id, n, at, saved) { if (id !== keep.id || n !== keep.seq) return; Object.assign(keep, { at, saved, bad:0, retry:0, first:0 }); stay(); }
/* hỏng một lần thì thử lại ngay ở lần sau, hỏng nữa thì nghỉ một lúc. Chỉ nhắc khi máy hết chỗ, mỗi ảnh một lần */
function keepFail(e) {
  console.warn('Chưa giữ được bản đang làm dở', e); keep.first = 0; if (++keep.bad > 1) keep.retry = Date.now()+KEEP_AGAIN; keepIn(keep.bad > 1 ? KEEP_AGAIN : 1500);
  if (keep.bad > 1 && !keep.told && unsaved() && !document.hidden && !modal() && (e.message === 'full' || e.name === 'QuotaExceededError')) { keep.told = true; toast('Máy sắp hết chỗ nên app chưa giữ được ảnh đang chỉnh. Bạn nhớ bấm Lưu ảnh, rồi vào Ảnh đã chỉnh xoá bớt nhé.'); }
}
const leaving = () => { if (!src || parked) return; if ((pend || live) && !stroke && !busy && !opening && !working && !saving) commit(); keepNow(true); };
document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); else if (src) { healMask(); keepCheck(); } else showDraft(); }); addEventListener('pagehide', leaving); addEventListener('pageshow', e => { if (e.persisted) { if (src) keepCheck(); else showDraft(); } });
/* quay lại trang mà bản đã ghi không còn (thẻ khác hay máy đã xoá) thì ghi lại */
async function keepCheck() { const { id, at } = keep; if (!at) return keepSoon(); try { if (!await Draft.has(id) && id === keep.id && at === keep.at) { keep.at = null; Draft.forget(id); keepSoon(); } } catch (e) { console.warn(e); } }
/* màn hình đầu: mời mở lại. Vừa tải lại trang thì trang cũ có thể chưa kịp trả bản của nó, nên xem lại vài lần */
let seenDraft = '', seenCg = null, seenLo = null, seenSaved = false, seenT = 0, resuming = false;
async function showDraft(n = 0) {
  clearTimeout(seenT); if (src || opening || resuming || $('#draftGo').disabled) return; let L, C, R; try { L = await Draft.list(); C = await Draft.collage.peek().catch(() => null); R = await Draft.batch.list().catch(() => ({})); } catch (e) { console.warn(e); return; } if (src || opening || $('#draftGo').disabled) return;
  seenCg = C && !(L.m && !L.m.saved && L.m.at > C.at) ? C : null; let m = seenCg || L.m; seenLo = R.m && (!m || (!seenCg && m.saved) || R.m.at > m.at) ? R.m : null; if (seenLo) { m = seenLo; seenCg = null; } if ((L.others || R.others) && n < 4) seenT = setTimeout(showDraft, 400*2**n, n+1); seenDraft = m && !seenCg && !seenLo ? m.id : ''; $('#draft').hidden = !m; if (!m) return; // có cả ảnh ghép lẫn ảnh đơn: mời bản mới hơn trước, nhưng ảnh đơn đã lưu rồi thì nhường ảnh ghép chưa lưu. Ảnh làm hàng loạt chưa lưu cũng theo thứ tự này; xong cái này mới mời cái kia
  seenSaved = !seenCg && !!m.saved; $('#draft b').textContent = seenCg ? 'Ảnh ghép đang làm dở' : seenSaved ? 'Ảnh vừa chỉnh gần đây' : 'Bản đang làm dở'; $('#draftNote').textContent = `Chỉ nằm trên máy này, không tải lên mạng. ${seenCg ? 'Ghép ảnh mới thì bản này bị xoá.' : 'Mở ảnh khác thì bản này vẫn nằm trong Ảnh đã chỉnh.'}`; $('#draftGo').textContent = seenCg ? 'Mở lại ảnh ghép' : seenSaved ? 'Mở lại để sửa thêm' : 'Mở lại bản đang làm dở';
  const t = new Date(m.at), z = n => String(n).padStart(2, '0'); $('#draft img').src = m.thumb; $('#draftAt').textContent = `Lúc ${z(t.getHours())}:${z(t.getMinutes())} ngày ${t.getDate()}/${t.getMonth()+1}.`;
  if (seenLo) { const k = m.items.length; $('#draft img').src = m.items[0].thumb; $('#draft b').textContent = `${k} ảnh đã làm, chưa lưu`; $('#draftNote').textContent = (m.miss > 0 ? `Còn ${m.miss} ảnh chưa làm xong. ` : '')+'Chỉ nằm trên máy này, giữ 7 ngày.'; $('#draftGo').textContent = `Lấy lại ${k} ảnh đã làm`; }
}
$('#draftDel').onclick = async () => { const o = seenLo; if (o) { if (!confirm(`Xoá ${o.items.length} ảnh đã làm? Ảnh gốc trong máy vẫn còn.`)) return; $('#draft').hidden = true; await Draft.batch.drop(o.id).catch(e => console.warn(e)); toast('Đã xoá.'); showDraft(); return; } const c = seenCg, s = seenSaved; if (!confirm(s ? 'Xoá bản chỉnh này? Ảnh bạn đã lưu hoặc đã gửi vẫn còn.' : `Xoá ${c ? 'ảnh ghép' : 'bản'} đang làm dở? Ảnh gốc trong máy vẫn còn.`)) return; $('#draft').hidden = true; await (c ? Draft.collage.drop(c.id).catch(e => console.warn(e)) : dropDraft(seenDraft)); seenDraft = ''; toast(s ? 'Đã xoá bản chỉnh.' : `Đã xoá ${c ? 'ảnh ghép' : 'bản'} đang làm dở.`); showDraft(); };
/* phần chỉnh phải có bộ nhận diện mới vẽ được */
const needsDet = st => st.g.bgNew > 0 || st.faces.some(f => Object.values(f).some(Boolean)) || TABS.some(t => /^(face|skin|makeup|hair|body)$/.test(t.id) && t.subs.some(q => q[1].some(o => o.k && st.g[o.k]))) || !!(st.hands && st.hands.length);
$('#draftGo').onclick = () => seenLo ? loAgain(seenLo.id) : seenCg ? collageOpen(true) : reopen(seenDraft);
/* up: vừa cập nhật xong, tự mở lại đúng ảnh, đúng mục đang làm */
async function reopen(from, up, over) { // over: mở từ Ảnh đã chỉnh, thay cho ảnh đang mở
  if ((src && !over) || opening) return; let D = null; const to = uid(); $('#draftGo').disabled = true; try { await Draft.hold(to); D = await Draft.take(from, to); } catch (e) { console.warn(e); } $('#draftGo').disabled = false;
  if (!D) { Draft.free(to); toast('Chưa mở lại được bản này. Hãy chọn lại ảnh.'); if (!src) { showDraft(); galShow(); } return; } if (!over) seenDraft = to; if ((src && !over) || opening) { Draft.free(to); return; }
  const { m, blobs } = D, n = loadId, cv0 = async (k, type) => { const i = await createImageBitmap(blobs[k]), c = Shape.mk(i.width, i.height); c.getContext('2d', { willReadFrequently:true }).drawImage(i, 0, 0); drop(i); blobOf.set(c, blobs[k]); keyOf.set(c, k); exact.add(c); return c; };
  await open(blobs.file, to); if (keep.id !== to) Draft.free(to); if (loadId !== n+1 || shown !== loadId || busy) return;
  const id = shown, B = $('#busy'), ui = up && m.ui; let ok = false; fileName = m.name; busy = true; B.textContent = 'Đang mở lại bản đang làm dở…'; B.hidden = false; panel(); syncBar();
  try {
    // bản dở thường chỉ có bước đang đứng; bản cất lúc cập nhật có thêm các bước khác, mỗi bước có thể có ảnh gốc riêng
    const P = m.past || { first:false, at:0, steps:[{ s:m.s, field:m.field, base:{ k:m.base, big:m.big, faces:m.faces, hands:m.hands, hd:m.hd }, patches:m.patches, photo:m.photo }] }, bases = new Map(), sets = new Map(), pics = new Map(), nums = new Map(), pic = async k => { if (!pics.has(k)) pics.set(k, await cv0(k)); return pics.get(k); };
    const netMap = new Map(), netOnce = async f => { const k = f && f.fk; if (!k) return f || null; if (!netMap.has(k)) { const v = await netIn(f, blobs); netMap.set(k, v); nets.set(v, blobs[k]); keyOf.set(v, k); } return netMap.get(k); };
    for (const h of P.steps) {
      if (!bases.has(h.base)) { const q = h.base; let nb = origin; if (q.k) { const f = await pic(q.k); nb = { full0:f, src0:toCanvas(f, PREVIEW), big:q.big, mask:null }; nb.det = origin.det.failed ? { faces:[], poses:[], failed:true, ...Detect.analyse(nb.src0, [], null) } : await detect(nb.src0, id); if (id !== shown) return; }
        if (q.seg && nb.det.faces.length) { nb.det.seg = await pic(q.seg); if (q.hair) nb.det.hair = await pic(q.hair); nb.det.info.people = true; nb.det.info.weak = false; nb.worn = true; Detect.keep(nb.det); }
        if (Array.isArray(q.hands) && !nb.det.hands) nb.det.hands = q.hands; // bàn tay cất sẵn trong bản dở nên khỏi tải lại mô hình
        // nhận diện lại có thể đổi thứ tự mặt: ghép theo chỗ đứng; chưa nhận diện được thì giữ nguyên, tải xong app tự ghép
        const used = new Set(), ids = nb.det.failed ? null : nb.det.faces.map(f => { let b = -1, d = .08; q.faces.forEach((o, i) => { const e = Math.hypot(o[0]-f[1][0], o[1]-f[1][1]); if (!used.has(i) && e < d) { d = e; b = i; } }); used.add(b); return b; }); bases.set(q, { nb, ids }); }
      if (!sets.has(h.patches)) { const L = []; for (const p of h.patches) L.push({ x:p.x, y:p.y, bg:p.bg, wr:p.wr, wipe:p.wipe, c:await pic(p.c), hole:p.hole ? await pic(p.hole) : null }); sets.set(h.patches, L); }
      { const { nb } = bases.get(h.base); if (h.base.hd && nb !== origin) { nb.hd = nb.hd || { from:origin, patches:[], now:null, amt:h.base.hd }; if (!nb.hd.now && !h.patches.length) nb.hd.now = sets.get(h.patches); } } // còn đổi mức nét và so với ảnh gốc được
      h.net = await netOnce(h.field);
      if (h.photo && !nums.has(h.photo)) { photos.set(++photoN, await pic(h.photo)); nums.set(h.photo, photoN); } if (id !== shown) return;
    }
    const n0 = P.first ? 0 : 1, e0 = ui && ui.entry >= 0 ? P.steps[ui.entry] : null, who = e0 && bases.get(e0.base).ids; // mục Ảnh thẻ đang mở dở: nhớ tiếp khung và người đã chọn
    const fit = h => { const st = JSON.parse(h.s), { ids } = bases.get(h.base); if (!Presets.get(st.preset)) st.preset = 'none';
      if (st.id) { if (!e0 || st.id.v !== ui.visit) st.id.v = -1; else if (who && st.id.who >= 0) { st.id.who = who.indexOf(st.id.who); if (st.id.who < 0) st.id.v = -1; } }
      if (st.g.bgPhoto) { if (h.photo) st.g.bgPhoto = nums.get(h.photo); else { delete st.g.bgPhoto; st.g.bgNew = 0; } } if (ids) reface(st, ids); return JSON.stringify(st); };
    const steps = P.steps.map(h => ({ s:fit(h), field:h.net, patches:sets.get(h.patches), base:bases.get(h.base).nb })), H = steps[P.at], st = JSON.parse(H.s); history = n0 ? [history[0], ...steps] : steps; hpos = n0+P.at;
    base = H.base; det = base.det; patches = H.patches; field = H.field; S = st; facePick = -1;
    compose(); thumbs(); busy = false; commit(); if (m.saved) kept = history[hpos]; ok = true; clearTimeout(keep.t); Object.assign(keep, { at:history[hpos], saved:!!m.saved, first:0 }); toast(det.failed && needsDet(st) ? 'Đã mở lại. Phần chỉnh mặt, da, dáng sẽ hiện khi tải xong bộ nhận diện, bạn khoan lưu nhé.' : up ? 'Đã cập nhật, ảnh của bạn vẫn còn đây.' : m.saved || over ? 'Đã mở lại ảnh, bạn sửa thêm được rồi.' : 'Đã mở lại bản đang làm dở.');
  } catch (e) { console.error(e); if (id !== shown) return; restore(history[hpos]); toast('Chỉ mở lại được ảnh gốc, phần đã chỉnh thì chưa.'); }
  busy = false; seenDraft = ''; $('#draft').hidden = true; B.hidden = true; panel(); syncBar(); settle(); paint(); warm(id);
  if (ok && ui) try { // mục đang mở, chỗ đang phóng to
    if (!(ui.n >= 17)) { if (ui.sub.skin > 0) ui.sub.skin++; for (const i of [2, 1]) { ui.cur['skin/'+(i+1)] = ui.cur['skin/'+i]; delete ui.cur['skin/'+i]; } } // bản 16 chưa có mục Nhăn
    if (!(ui.n >= 30)) { const q = { 1:2, 2:4 }, i = ui.sub.idphoto; if (i > 0) { ui.sub.idphoto = q[i]; const c = ui.cur['idphoto/1']; delete ui.cur['idphoto/1']; if (c) ui.cur['idphoto/2'] = c; } } // bản 30 thêm Kiểm tra và Áo vào Ảnh thẻ
    for (const k in ui.sub) { const T = TABS.find(t => t.id === k); if (T && ui.sub[k] < (T.subs ? T.subs.length : 1)) sub[k] = ui.sub[k]; } Object.assign(cur, ui.cur); if (GROUPS.includes(ui.group)) group = ui.group; saveSize = ui.size || 0;
    // không cất được bước lúc mở mục thì để mục đóng, vì nút X không còn chỗ để trả về
    const e = ui.entry >= 0 && history[ui.entry+(m.past.first ? 0 : 1)]; if (e && TABS.some(t => t.id === ui.tab)) { openTab(ui.tab); visit = ui.visit; entry0 = e; entry = history.indexOf(e) > hpos ? history[hpos] : e; panel(); } else visit = ui.visit; Object.assign(view, ui.view); layout();
  } catch (e) { console.error(e); tab = ''; panel(); layout(); }
}

/* ---------- cập nhật app giữa chừng (js/update.js) ----------
   Trước khi tải lại trang: cất ảnh, bước chỉnh và mục đang mở vào kho, chờ ghi xong hẳn. Mở lại xong thì trang mới tự lấy về */
const UP = 'meitan-up'; let parked = false, letGo = false;
/* lý do chưa cập nhật được lúc này; rỗng là được */
const notNow = () => saving ? 'Đang lưu ảnh. Lưu xong rồi hãy cập nhật nhé.' : document.querySelector('.bt:not(.mv)') ? 'Bạn đóng màn áp cho nhiều ảnh trước, rồi hãy cập nhật nhé.' : modal() ? 'Bạn đóng màn đang mở trước, rồi hãy cập nhật nhé.' : working ? 'App đang xử lý ảnh. Đợi xong rồi hãy cập nhật nhé.' : busy || opening || resuming ? 'Ảnh đang mở. Đợi xong rồi hãy cập nhật nhé.' : naming != null ? 'Bạn lưu hoặc huỷ tên công thức trước, rồi hãy cập nhật nhé.' : '';
/* các bước cất kèm để hoàn tác, làm lại và nút X vẫn dùng tiếp. Bước chỉ dùng ảnh đã có sẵn thì không tốn thêm gì; bước cần thêm ảnh (trước lần cắt thứ hai trở đi) thì có hạn mức.
   Luôn cất bước lúc mở mục (entry0). slim: 1 là máy chật, chỉ cất bước không cần thêm ảnh; 2 là lần ghi thường, chỉ thêm ảnh đã nén sẵn */
const PAST_PX = PHONE ? 8e6 : 40e6, PAST_BASES = 3, PAST_FIELDS = 8;
/* H: bước đang ghi. Trong lúc chờ nén ảnh người dùng có thể đã sửa tiếp, nên không lấy bước đang đứng */
function pastOf(slim, H = history[hpos]) {
  if (!history.includes(H)) return { first:false, at:0, entry:-1, steps:[H] };
  const C = entry0 && !history.includes(entry0) ? [entry0, ...history] : history, at = C.indexOf(H), have = new Set(), bases = new Set([origin]), F = new Set(), use = new Set(); let room = PAST_PX;
  const add = (h, must) => { const L = picsOf(h).map(q => q[0]).filter(c => !have.has(c)), n = L.reduce((a, c) => a+c.width*c.height, 0); if (use.has(h)) return;
    if (!must && ((n && (slim === 2 ? L.some(c => !blobOf.has(c)) || n > room : slim || n > room)) || (!bases.has(h.base) && bases.size > PAST_BASES) || (!F.has(h.field) && F.size >= PAST_FIELDS))) return;
    if (h !== H) room -= n; for (const c of L) have.add(c); bases.add(h.base); F.add(h.field); use.add(h); };
  add(H, true); if (entry0) add(entry0, !slim); for (let i = at-1; i >= 0; i--) add(C[i]); for (let i = at+1; i < C.length; i++) add(C[i]);
  const steps = C.filter(h => use.has(h)); return { first:use.has(C[0]), at:steps.indexOf(H), entry:entry0 ? steps.indexOf(entry0) : -1, steps };
}
/* trả true khi đã cất xong, từ lúc đó không cho sửa nữa; false: máy không giữ được ảnh */
async function park() {
  if (!src) { try { sessionStorage.setItem(UP, '-'); } catch {} parked = busy = $('#empty').inert = $('#toast').hidden = true; $('#busy').textContent = 'Đang cập nhật…'; $('#busy').hidden = false; panel(); syncBar(); return true; } // chờ bản mới có thể mất vài giây: chưa cho mở ảnh kẻo tải lại là mất
  dropStroke(); pts.clear(); if (pend || live) commit(); setBefore(false); menuOpen(false); hideShare();
  const H = history[hpos], id = keep.id, B = $('#busy'); parked = busy = true; clearTimeout(keep.t); const n = ++keep.seq; B.textContent = 'Đang giữ ảnh của bạn…'; B.hidden = false; panel(); syncBar(); let t;
  try {
    const ui = JSON.parse(JSON.stringify({ n:30, tab, sub, cur, group, size:saveSize, visit, view }));
    const store = async sure => { const past = pastOf(!sure); for (const h of past.steps) for (const [c, type] of picsOf(h)) await encoded(c, type, sure); return n === keep.seq && await Draft.write(...pack(H, null, { up:Date.now(), ui:{ ...ui, entry:past.entry }, saved:H === kept }, past), () => n !== keep.seq) && Draft.has(id); };
    const put = store(true).catch(e => { console.warn('Giữ ảnh ở dạng nhẹ hơn', e); for (const h of [...history, H]) for (const [c, type] of picsOf(h)) if (type !== 'image/png') { blobOf.delete(c); exact.delete(c); } return store(); });
    if (!await Promise.race([put, new Promise((_, no) => { t = setTimeout(() => no(new Error('slow')), 25000); })])) throw new Error('draft');
    sessionStorage.setItem(UP, id); Object.assign(keep, { at:H, saved:H === kept, bad:0, retry:0, first:0 }); B.textContent = 'Đang cập nhật…'; return true;
  } catch (e) { console.warn('Chưa cập nhật được', e); unpark(); return false; } finally { clearTimeout(t); }
}
/* không cập nhật nữa: về lại như thường */
function unpark() { try { sessionStorage.removeItem(UP); } catch {} if (!parked) return; keep.seq++; parked = busy = letGo = $('#empty').inert = false; $('#busy').hidden = true; panel(); syncBar(); draw(); keepSoon(); }

/* ---------- cắt xoay, ghép ảnh ---------- */
/* vừa chọn ảnh xong: hàng nút nhỏ ngay dưới ảnh để cắt hoặc chọn tỉ lệ luôn. Mở mục khác, chỉnh gì đó hay bấm X thì ẩn */
const CUTS = ['1:1', '4:5', '3:4', '9:16', '4:3', '16:9', '2:3', '3:2'];
function cutShow() {
  const on = cut && !!src && !tab && !opening && hpos <= 0 && !!window.Crop; if (!on && !cutBar) return;
  if (!cutBar) {
    cutBar = el('div'); cutBar.id = 'cut'; cutBar.hidden = true; cutBar.setAttribute('role', 'group'); cutBar.setAttribute('aria-label', 'Cắt ảnh hoặc chọn tỉ lệ'); const row = el('div', 'cut-row'), x = btn('cut-x', '', 'M6 6l12 12M18 6L6 18');
    const free = btn('cut-free', 'Cắt ảnh', 'M7 2v13a2 2 0 0 0 2 2h13M2 7h13a2 2 0 0 1 2 2v13'); free.onclick = () => cropOpen('free'); row.append(free);
    for (const r of CUTS) { const [a, b] = r.split(':'), m = 15/Math.max(a, b), w = a*m, h = b*m, q = btn('', r, `M${12-w/2} ${12-h/2}h${w}v${h}h${-w}z`); q.setAttribute('aria-label', `Cắt theo tỉ lệ ${r}`); q.onclick = () => cropOpen(r); row.append(q); }
    x.setAttribute('aria-label', 'Ẩn hàng nút cắt'); x.onclick = () => { cut = false; cutShow(); }; cutBar.append(row, x); stage.append(cutBar);
  }
  if (cutBar.hidden === !on) return; cutBar.hidden = !on; if (src) layout();
}
async function cropOpen(ratio) {
  const early = busy && hpos < 0 && cut; // ảnh vừa hiện, còn đang nhận diện: cho cắt luôn, nhận diện xong mới áp
  if (!src || (busy && !early) || opening || working || modals) return; if (!window.Crop) { toast('Chưa tải được phần cắt ảnh. Hãy tải lại trang.'); return; }
  setBefore(false); const id = shown, back = document.activeElement, img = full, w0 = full.width, h0 = full.height; let r; modals++;
  try { r = await window.Crop.open({ image:img, ratio:typeof ratio === 'string' ? ratio : 'free' }); } catch (e) { console.error(e); toast('Chưa cắt được ảnh. Hãy thử lại.'); } finally { modals--; }
  if (id !== shown || !r || !r.canvas || r.canvas === img) return;
  if (early && busy) { toast('Đang nhận diện nốt, xong là app cắt ngay.'); while (id === shown && (busy || opening)) await new Promise(f => setTimeout(f, 80)); if (id !== shown) { r.canvas.width = 0; return; } $('#toast').hidden = true; }
  await applyCrop(r, w0, h0, id, () => { delete S.id; }); if (id === shown && document.activeElement === document.body && back && back.isConnected) back.focus({ preventScroll:true });
}
/* thay ảnh bằng bản đã cắt và mang mọi chỉnh sửa sang; tune sửa trạng thái trước khi ghi lịch sử */
async function applyCrop(r, w0, h0, id, tune) {
  const f = r.canvas, nb = { full0:f, src0:toCanvas(f, PREVIEW), big:base.big };
  busy = true; $('#busy').textContent = 'Đang nhận diện…'; $('#busy').hidden = false; panel(); syncBar(); await new Promise(r => setTimeout(r, 60));
  let d = await detect(nb.src0, id); if (id !== shown) { f.width = nb.src0.width = 0; return; }
  if (d.failed || !d.faces.length) { const m = mapDet(r.map, w0, h0, f.width, f.height, nb.src0); if (m) { d = m; if (r.alt) { d.seg = r.alt.seg; if (r.alt.hair) d.hair = r.alt.hair; if (r.alt.pose) d.poses = [r.alt.pose]; } } } // đã cân vai mà không nhận diện lại được: dùng mặt nạ đã dời theo vai
  if (r.seg && d.faces.length) { d.seg = r.seg; if (r.hair) d.hair = r.hair; d.info.people = true; d.info.weak = false; nb.worn = true; Detect.keep(d); } // ảnh thẻ đã mặc áo: viền áo do app vẽ nên biết chính xác, khỏi đoán lại
  const lay = layersNow(), A = knots(); tune();
  // giữ màu, bộ lọc, chỉnh dáng; chỉnh mặt và nắn tay đi theo ảnh; vị trí vùng nét, vùng chân đặt lại theo khung mới
  handFollow(r.map, w0, h0, f.width, f.height, d); follow(r.map, w0, h0, f.width, f.height, d.faces); nb.det = det = d; base = nb; patches = []; busy = false; facePick = -1;
  delete S.g.bgX; delete S.g.bgY; S.zones = defaultZones();
  if (lay.length) { const B = knots(), M = r.map, w = f.width, h = f.height, H0 = h0*A[1][5], H1 = h*B[1][5]; // chữ, nhãn, nét vẽ: về ảnh cũ, qua phép cắt xoay, sang ảnh mới
    S.layers = Layers.map(lay, [w0, H0], [w, H1], (x, y) => { x *= w0; y = bend(y*A[1][5], A[1], A[0])*h0; return [(M.a*x+M.c*y+M.e)/w, bend((M.b*x+M.d*y+M.f)/h, B[0], B[1])/B[1][5]]; }, Math.sqrt(Math.abs(M.a*M.d-M.b*M.c))*Math.max(w0, H0)/Math.max(w, H1), M); S.layZ = B; }
  compose(); thumbs(); commit(); $('#busy').hidden = !opening; view.k = 1; view.x = view.y = 0; panel(); settle(); paint(); warm(id); if (d.failed && Detect.pending) late();
}
/* nhận diện lại không được (mất mạng, mặt sát mép): dời kết quả cũ theo phép cắt */
function mapDet(M, w0, h0, w, h, im) {
  const D = det, go = p => { const x = p[0]*w0, y = p[1]*h0, q = [...p]; q[0] = (M.a*x+M.c*y+M.e)/w; q[1] = (M.b*x+M.d*y+M.f)/h; return q; }, faces = D.faces.filter((_, i) => !D.gone[i]).map(f => f.map(go)).filter(f => f[1][0] > 0 && f[1][0] < 1 && f[1][1] > 0 && f[1][1] < 1); if (!faces.length) return null;
  const flip = M.a*M.d-M.b*M.c < 0; if (flip) return null; const move = c => { const k = Math.min(1, 256/Math.max(w, h)), t = Shape.mk(w*k, h*k), x = t.getContext('2d', { willReadFrequently:true }); x.fillStyle = '#000'; x.fillRect(0, 0, t.width, t.height); x.setTransform(M.a*k, M.b*k, M.c*k, M.d*k, M.e*k, M.f*k); x.drawImage(c, 0, 0, w0, h0); return t; };
  const seg = D.info.people ? move(det.mask.canvas) : null, o = Detect.analyse(im, faces, seg), hair = D.hair ? Detect.hairOf(im, move(D.hair), o.info, faces) : {}; o.info.people = D.info.people; o.info.weak = D.info.weak; o.info.focus = [o.info.flash[0], Math.min(.6, o.info.flash[1]+.2)]; o.info.ground = 0;
  return { faces, poses:D.poses.filter((_, i) => !D.goneP[i]).map(p => p.map(go)), ...o, ...hair };
}
/* xếp lại chỉnh sửa theo thứ tự mặt mới: ids[i] là số cũ của mặt i, -1 là mặt chưa có */
function reface(st, ids, side = k => k) {
  st.faces = ids.map(i => Object.fromEntries(Object.entries(st.faces[i] || {}).map(([k, v]) => [side(k), v])));
  if (st.auto) { const a = st.auto, keep = {}; for (const k in a.keep) { const m = /^(\d+)_(.+)$/.exec(k); if (!m) keep[k] = 1; else ids.forEach((o, i) => { if (o === +m[1]) keep[i+'_'+m[2]] = 1; }); } a.keep = keep; a.faces = ids.map(i => a.faces[i] || {}); }
}
/* bàn tay đã tìm thấy đi theo phép cắt, khỏi tìm lại. Giữ cả tay nằm ngoài khung: cắt ngang bàn tay thì ngón còn lại vẫn đúng cỡ đã chỉnh */
function handFollow(M, w0, h0, w, h, d) {
  const go = p => { const x = p[0]*w0, y = p[1]*h0; return [(M.a*x+M.c*y+M.e)/w, (M.b*x+M.d*y+M.f)/h]; };
  if (det.hands) { const L = det.hands.filter((_, i) => !handGone(i)).map(H => H.map(go)).sort((a, b) => Hands.center(a)[0]-Hands.center(b)[0]); if (L.length || handOn(S)) d.hands = L; }
  if (S.hands) S.hands = S.hands.map(o => { const [x, y] = go([o.x, o.y]); return { x, y, v:o.v }; });
}
/* mang chỉnh sửa của từng khuôn mặt và nét nắn tay sang khung mới; M đổi điểm ảnh cũ thành điểm ảnh mới */
function follow(M, w0, h0, w, h, faces) {
  const old = det.faces, used = new Set(), flip = M.a*M.d-M.b*M.c < 0;
  const ids = faces.map(f => { const lim = Shape.frame(f, w, h).fw*.5; let b = -1, m = lim; old.forEach((q, i) => { if (used.has(i) || det.gone[i]) return; const x = q[1][0]*w0, y = q[1][1]*h0, e = Math.hypot(M.a*x+M.c*y+M.e-f[1][0]*w, M.b*x+M.d*y+M.f-f[1][1]*h); if (e < m) { m = e; b = i; } }); used.add(b); return b; });
  const side = k => flip && /[a-z][LR]$/.test(k) ? k.slice(0, -1)+(k.endsWith('L') ? 'R' : 'L') : k;
  reface(S, ids, side);
  if (!field) return; const N = M.inverse(), F = field, a = w/h, G = { w:a > 1 ? FIELD : Math.round(FIELD*a), h:a > 1 ? Math.round(FIELD/a) : FIELD }; G.data = new Float32Array(G.w*G.h*2);
  for (let j = 0, o = 0; j < G.h; j++) for (let i = 0; i < G.w; i++, o += 2) { const x = (i+.5)/G.w*w, y = (j+.5)/G.h*h, d = sampleF(F, (N.a*x+N.c*y+N.e)/w0, (N.b*x+N.d*y+N.f)/h0), X = d[0]*w0, Y = d[1]*h0; G.data[o] = (M.a*X+M.c*Y)/w; G.data[o+1] = (M.b*X+M.d*Y)/h; }
  field = G;
}
/* ảnh đang chỉnh để đưa vào ghép ảnh; máy tính giữ cỡ lớn hơn để ghép 4K vẫn nét */
async function current() {
  if (!src || !S || busy) return null; if (handMiss()) { await Promise.race([findHands(true), new Promise(r => setTimeout(r, 8000))]); if (!src || !S || busy) return null; if (handMiss()) toast('Chưa tải được phần Cỡ bàn tay nên ảnh ghép thiếu phần này. Có mạng thì thử ghép lại nhé.'); } try { await ready(shown); } catch { return null; } if (!src || !S || busy) return null; const { yo } = Shape.stretch(S.g, S.zones, full.height), { c, E } = shoot(Math.min(1, (PHONE ? 2048 : 4096)/Math.max(full.width, yo[5])));
  const o = Shape.mk(c.width, c.height), x = o.getContext('2d'), L = layersNow(); try { x.drawImage(c, 0, 0); if (bad(E)) throw new Error('webgl'); } catch (e) { o.width = 0; throw e; } finally { E.dispose(); } if (L.length) Layers.draw(x, o.width, o.height, L); return o;
}
async function collageOpen(again) {
  again = again === true; const no = () => busy || opening || working || modal(); if (no()) return;
  if (!again && window.Draft && Draft.collage) { const c = await Promise.race([Draft.collage.peek().catch(() => null), new Promise(r => setTimeout(r, 800))]); if (no()) return; if (c) again = confirm('Bạn còn ảnh ghép đang làm dở. Mở lại ảnh ghép đó?\n\nBấm Huỷ nếu muốn ghép ảnh mới, khi thêm ảnh thì bản dở bị thay.'); }
  Detect.free(); if (!window.Collage) { toast('Chưa tải được phần ghép ảnh. Hãy tải lại trang.'); return; } if (src) setBefore(false); window.Collage.open({ current:src && !again ? current : null, again, done:showDraft }); }
function prepare() { Shape.seeNose(src, det.faces, skinMap()); engine.setSource(src, src.width, src.height, blurOf(src.width, src.height)); const m = Shape.buildMasks(seenFaces(), src.width, src.height); engine.setMasks(...m, det.mask, det.info); for (const c of m) c.width = 0; engine.setMakeup(empty, empty); engine.setContour(null); lateMk = ''; lastMk = lastCt = ''; lastLut = null; }
function thumbs() { seen.disconnect(); want.clear(); thumbCache = {}; const n = 96, c = Shape.mk(n, n), W = src.width, H = src.height, f = det.faces[0]; let r = Math.min(W, H)/2, cx = W/2, cy = H/2;
  if (f) { const q = Shape.frame(f, W, H); r = Math.min(r, q.fh*.95); cx = clamp((q.P[10][0]+q.P[152][0])/2, r, W-r); cy = clamp((q.P[10][1]+q.P[152][1])/2, r, H-r); }
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, cx-r, cy-r, 2*r, 2*r, 0, 0, n, n); thumbSrc = x.getImageData(0, 0, n, n); }

/* ---------- lưu ảnh ---------- */
function outSize() { const oh = Shape.stretch(S.g, S.zones, full.height).yo[5], want = saveSize ? saveSize/Math.min(full.width, oh) : 1, k = Math.min(want, ((engine && engine.maxTex || 16384)-2)/Math.max(oh, full.width), Math.sqrt(MAX_OUT/(full.width*oh))); return { k, cut:k < want*.999, w:Math.round(full.width*k), h:Math.round(oh*k) }; }
function sizeText() { const { k, cut, w, h } = outSize(); return `Bản lưu ${w} x ${h} điểm ảnh.`+(cut ? ' Đây là cỡ lớn nhất máy này lưu được.' : k > 1.02 ? ' Lớn hơn ảnh gốc, nên bấm Làm nét ảnh trước để viền rõ hơn.' : base.big && k > .99 ? ` Ảnh gốc ${base.big[0]} x ${base.big[1]} đã được thu nhỏ khi mở.` : ''); }
function sizeChips(done) { const w = el('div', 'chips'); for (const [v, n] of SIZES) { const b = btn('pill', n); b.setAttribute('aria-pressed', v === saveSize); b.onclick = () => { saveSize = v; done(); }; w.append(b); } return w; }
function saveMenu() { const m = $('#sizes'); m.textContent = ''; m.append(sizeChips(() => { saveMenu(); if (tab === 'sharpen') panel(); const b = $('#sizes [aria-pressed=true]'); b && b.focus({ preventScroll:true }); }), el('p', 'note', sizeText())); }
/* vẽ bản đầy đủ ra một canvas WebGL riêng; canvas phải có cỡ cuối trước khi tạo WebGL, đổi cỡ sau sẽ bị trình duyệt cắt bớt */
const bad = E => E.err || E.gl.isContextLost() || E.gl.drawingBufferWidth !== E.canvas.width || E.gl.drawingBufferHeight !== E.canvas.height;
function shoot(k, now) { // now: làm cả loạt thì dựng luôn nền sau cổ
  const im = k !== 1 ? toCanvas(full, Math.max(full.width, full.height)*k, k) : full, w = im.width, h = im.height, c = Shape.mk(w, Shape.stretch(S.g, S.zones, h).yo[5]), tmp = im !== full ? [im] : []; let E;
  try {
    E = new Engine(c); E.strict = true; E.lean = PHONE; E.srcMax = Math.max(full.width, full.height); E.setSource(im, w, h, blurOf(w, h)); if (im !== full) im.width = 0; // nạp lên card rồi thì trả bộ nhớ ngay
    const m = Shape.buildMasks(seenFaces(), w, h); tmp.push(...m); E.setMasks(...m, det.mask, det.info); for (const x of m) x.width = 0;
    // chưa trang điểm thì khỏi tạo hai canvas cỡ lớn; điện thoại vẽ trang điểm ở cỡ vừa đủ
    if (S.faces.some(f => MAKEUP.some(k => f[k]))) { const q = PHONE ? Math.min(1, 2600/Math.max(w, h)) : 1, u = Shape.buildMakeup(det.faces, look(S.faces), Math.round(w*q), Math.round(h*q), neckFrom()); tmp.push(...u); E.setMakeup(...u); } else E.setMakeup(empty, empty);
    const ct = Shape.buildContour(det.faces, look(S.faces), w, h); if (ct) { tmp.push(ct); E.setContour(ct); }
    if (field) E.setField(field); if (now && wallDue()) wallOf(); applyTo(E, S, w, h); if (bad(E)) throw new Error('webgl'); return { c, E };
  } catch (e) { E ? E.dispose() : c.width = 0; throw e; } finally { for (const x of tmp) x.width = 0; }
}
let made = null, kept = null; // cỡ thật của tệp vừa tạo; bước đã lưu ra máy
async function render(type, q) {
  // cỡ lưu nhỏ hơn bản xem trước: vẽ ở cỡ xem trước rồi thu lại, để đốm đèn, hạt phim và độ nét giống hệt lúc xem
  const L = layersNow(), { k, w:W, h:H } = outSize(), up = clamp(PREVIEW/(Math.max(full.width, full.height)*k), 1, Math.max(1, 1/k)), id = shown; let err;
  await ready(id); // bấm lưu lúc viền, da dưới cằm còn đang tính thì chờ cho đủ
  if (wallDue()) for (const t = performance.now(); !wallOf(30) && performance.now()-t < 2500;) { await new Promise(r => setTimeout(r)); if (id !== shown) throw new Error('changed'); } // bấm lưu sớm thì dựng nốt nền sau cổ từng đoạn ngắn; máy chậm quá thì lưu đúng như đang thấy trên màn hình
  for (const f of [1, 1, .8, .6]) { let r, c; // card trục trặc thoáng qua thì thử lại đúng cỡ, hết bộ nhớ đồ hoạ thì thử cỡ nhỏ hơn
    try { r = shoot(k*f*up); c = r.c; if (up > 1 || L.length) { c = up > 1 ? Shape.mk(W*f, H*f) : Shape.mk(c.width, c.height); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.c, 0, 0, c.width, c.height);
        if (L.length) { if (bad(r.E)) throw new Error('webgl'); r.E.dispose(); r.E = null; Layers.draw(x, c.width, c.height, L); } } // trả bộ nhớ đồ hoạ trước khi vẽ lớp
      const w = c.width, h = c.height, b = await new Promise(ok => c.toBlob(ok, type, q)); if (!b || (r.E && bad(r.E))) throw new Error('toBlob'); made = { w, h, cut:f < 1 }; return b; }
    catch (e) { console.warn(e); err = e; } finally { if (r) { if (c && c !== r.c) c.width = 0; if (r.E) r.E.dispose(); } }
    await new Promise(ok => setTimeout(ok, 400)); if (id !== shown) throw new Error('changed'); } // ảnh khác đã mở thì không lưu nhầm ảnh đó
  throw err;
}
function download(file) { kept = file.at; keepSoon(0); const a = el('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(`Đã lưu ảnh ${made.w} x ${made.h} vào thư mục tải về.${made.cut ? ' Máy thiếu bộ nhớ nên cỡ nhỏ hơn đã chọn.' : ''}`); }
const canShare = f => { try { return TOUCH && !!navigator.share && !!navigator.canShare && navigator.canShare({ files:[].concat(f) }); } catch { return false; } };
/* điện thoại: bảng chia sẻ của máy có nút lưu thẳng vào Ảnh. Máy vẽ lâu quá thì phải chạm thêm một lần */
let shareBtn = null; const hideShare = () => { if (shareBtn) shareBtn.remove(); shareBtn = null; };
async function deliver(file) {
  if (!canShare(file)) return 'no';
  try { await navigator.share({ files:[].concat(file) }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'abort'; if (e.name === 'NotAllowedError') return 'tap'; console.warn(e); return 'no'; }
}
async function share(file, again) {
  const r = await deliver(file); if (r === 'abort') { toast('Chưa lưu ảnh. Bấm lưu lần nữa để thử lại.'); return; }
  if (r === 'shared') { kept = file.at; keepSoon(0); toast('Đã chuyển ảnh sang mục bạn chọn.'+(made.cut ? ` Máy thiếu bộ nhớ nên ảnh ở cỡ ${made.w} x ${made.h}.` : '')); }
  else if (r === 'no' || again) download(file);
  else { hideShare(); cut = false; cutShow(); $('#toast').hidden = true; shareBtn = btn('primary', 'Lưu vào Ảnh'); shareBtn.id = 'shareBtn'; shareBtn.style.cssText = 'position:absolute;left:50%;bottom:66px;transform:translateX(-50%);z-index:6;min-height:48px;padding:0 24px;box-shadow:0 8px 28px #000a';
    shareBtn.onclick = () => { hideShare(); share(file, true); }; stage.append(shareBtn); }
}
const menuOpen = v => { $('#saveMenu').hidden = !v; $('#save').setAttribute('aria-expanded', v); };
let noHand = null; // bước đã nhắc là thiếu phần bàn tay: bấm lần nữa thì lưu luôn
async function save(type, dl) {
  if (saving || busy || opening || !src) return; if (pend || live) commit(); menuOpen(false); hideShare(); if (hideMoved()) { toast('Ảnh vừa được nắn. Hãy xem lại chỗ Che mờ còn kín không, rồi bấm lưu lần nữa.'); return; }
  if (handMiss() && noHand !== history[hpos]) { noHand = history[hpos]; if (handJob || !det.handErr) { findHands(); toast('App đang tìm bàn tay để chỉnh, bạn đợi chút rồi hãy lưu. Bấm lưu lần nữa ngay bây giờ thì ảnh lưu sẽ thiếu phần này.'); } else toast('Chưa tải được phần Cỡ bàn tay nên ảnh lưu sẽ thiếu phần này. Có mạng thì mở lại thanh đó, còn không thì bấm lưu lần nữa.'); return; }
  $('#toast').hidden = true; saving = true; Detect.free(); syncBar(); const b = $('#save'), name = fileName, img = full, at = history[hpos]; b.textContent = 'Đang lưu…'; let f = null; await new Promise(r => setTimeout(r, 40));
  if (img !== full) toast('Ảnh vừa được thay, hãy bấm lưu lại.');
  else try { let bl = await render(type, .95); const z = window.IdPhoto && S.id && IdPhoto.sizeOf(S.id.size); // ảnh thẻ: ghi cỡ in thật vào tệp
    if (z && type === 'image/jpeg' && Math.abs(made.w/made.h/(z.w/z.h)-1) < .01) bl = await IdPhoto.dpi(bl, Math.round(made.w/z.w*2.54)).catch(() => bl);
    f = new File([bl], `${name}-da-chinh.${type === 'image/png' ? 'png' : 'jpg'}`, { type }); f.at = at; }
  catch (e) { if (e.message === 'changed') toast('Ảnh vừa được thay, hãy bấm lưu lại.'); else { console.error(e); toast('Máy không đủ bộ nhớ để lưu cỡ này. Hãy chọn cỡ nhỏ hơn rồi thử lại.'); } }
  saving = false; b.textContent = 'Lưu ảnh'; syncBar(); if (f) { if (!dl && canShare(f)) share(f); else download(f); }
}
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 4500); }

/* ---------- gắn sự kiện ---------- */
const HOME = [...TABS], after = (id, ...L) => HOME.splice(HOME.findIndex(t => t.id === id)+1, 0, ...L); after('color', { id:'crop', name:'Cắt xoay', icon:'M7 2v13a2 2 0 0 0 2 2h13M2 7h13a2 2 0 0 1 2 2v13', go:cropOpen });
after('erase', ...[['text', 'Chữ', 'M5 7.500V5h14v2.500M12 5v14M9 19h6'], ['sticker', 'Nhãn dán', 'M20 12.500V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5.500zM20 12.500h-4.500a3 3 0 0 0-3 3V20M8.500 9v.01M14.500 9v.01M8.500 12.500c.8 1 1.700 1.400 2.800 1.500'], ['pen', 'Vẽ', 'M14.500 5.500l4 4L9 19l-5 1 1-5zM12.500 7.500l4 4M14 20h6'], ['hide', 'Che mờ', 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16']].map(([id, name, icon]) => ({ id, name, icon, go:() => layersOpen(id) })));
HOME.push({ id:'collage', name:'Ghép ảnh', icon:'M4 4h7v16H4zM14 4h6v7h-6zM14 14h6v6h-6z', go:collageOpen });
for (const t of HOME) { const b = btn('', t.name, t.icon); b.dataset.id = t.id; b.onclick = e => t.go ? t.go() : openTab(t.id, !e.detail); $('#tabs').append(b); }
/* ---------- tìm công cụ (js/find.js) ----------
   Danh sách lấy từ TABS, HOME, bộ lọc và các nút đang có nên công cụ mới tự có mặt. Ở đây chỉ mở đúng chỗ rồi nháy viền, không bật hay đổi gì trên ảnh */
if (window.Find) {
  const b = btn('', 'Tìm', 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.300 15.300L20.500 20.500'); b.id = 'find'; b.title = 'Tìm công cụ'; b.setAttribute('aria-label', 'Tìm công cụ'); b.disabled = true; $('.duo').prepend(b);
  const pathOf = e => { const p = e.querySelector('path'); return p && p.getAttribute('d'); }, nameOf = e => e.getAttribute('aria-label') || e.textContent.trim(), disk = 'M12 4v11M7.500 10.500L12 15l4.500-4.500M4.500 19.500h15';
  const list = () => Find.build({ tabs:TABS, home:HOME, icon:ICON, kinds:{ SHARP, FLASH, BLUR, LIGHT, SCENE, REGION }, hairs:HAIR, backs:[...BACKS, ...GRADS.map(n => [n])], ids:window.IdPhoto ? IdPhoto.SIZES.map(z => [z.name]) : [], sizes:SIZES.slice(1).map(z => [z[1]]), groups:GROUPS, presets:Presets.list, frame:window.Layers && (() => layersOpen('frame')),
    btns:[...['open', 'undo', 'redo', 'reset', 'save', 'cmp', 'eye'].map(id => { const e = $('#'+id); return { id, name:nameOf(e), icon:pathOf(e) || disk, path:[e.closest('header') ? 'Thanh trên cùng' : 'Cạnh ảnh'] }; }), ...[...$('#saveMenu').children].filter(e => e.id && e.localName === 'button' && !e.hidden).map(e => ({ id:e.id, name:nameOf(e), icon:disk, menu:true, path:['Lưu ảnh'] }))] });
  /* cuộn hàng nút (hoặc bảng dọc khi xoay ngang) tới nút rồi nháy viền; chờ một khung hình vì js/ui.js đưa bảng về đầu khi đổi mục */
  const reveal = e => requestAnimationFrame(() => { if (!e.isConnected) return; const P = $('#panel'), S = e.closest('.strip,.subs'), mid = (a, z, o) => { const p = a.getBoundingClientRect(), q = o.getBoundingClientRect(); return p[z ? 'top' : 'left']+p[z ? 'height' : 'width']/2-q[z ? 'top' : 'left']-q[z ? 'height' : 'width']/2; };
    if (S) S.scrollLeft += mid(e, 0, S); const p = e.getBoundingClientRect(), q = P.getBoundingClientRect(); if (P.contains(e) && !e.closest('.foot') && (p.top < q.top+50 || p.bottom > q.bottom-50)) P.scrollTop += mid(e, 1, P); e.classList.remove('found'); void e.offsetWidth; e.classList.add('found'); setTimeout(() => e.classList.remove('found'), 1900); });
  const openTool = (t, keys) => {
    if (!src || busy || opening || working || modal()) return;
    if (t.btn) { if (t.menu) { saveMenu(); menuOpen(true); } const e = $('#'+t.btn); reveal(e); if (keys) e.focus({ preventScroll:true }); return; }
    if (tab && tab !== t.tab) close(true); if (t.go) return t.go(); // rời mục đang mở như khi bấm Xong
    if (t.sub != null) sub[t.tab] = t.sub; if (t.k) cur[t.tab+'/'+(sub[t.tab] || 0)] = t.k;
    if (tab !== t.tab) openTab(t.tab); else { if (pend || live) commit(); panel(); layout(); } if (t.group) pickGroup(GROUPS.indexOf(t.group));
    const P = $('#panel'), B = [...P.querySelectorAll('.strip button')], c = t.preset && P.querySelector(`.preset canvas[data-id="${t.preset}"]`), e = c ? c.parentNode : t.k ? B.find(x => x.dataset.k === t.k) : t.label ? B.find(x => x.textContent === t.label) : P.querySelector('.subs [aria-selected=true]');
    if (e) { reveal(e); if (keys) e.focus({ preventScroll:true }); } else if (t.k && P.querySelector('.strip :is(.kind,.pill)')) toast(`Chọn một kiểu trước, thanh ${t.name} sẽ hiện ra.`); else if (t.k && !P.querySelector('.hint')) toast(`Không thấy rõ khuôn mặt nên chưa dùng được thanh ${t.name}.`);
  };
  b.onclick = () => { if (!src || busy || opening || working || modal()) return; menuOpen(false); Find.open({ list:list(), back:b, go:openTool }); };
}
if ($('#collage0')) $('#collage0').onclick = collageOpen;
$('#gal0').onclick = $('#galMenu').onclick = galleryOpen; galShow();
const isImg = f => f.type.startsWith('image/') || /\.(hei[cf]|jpe?g|png|webp)$/i.test(f.name);
/* vừa quay lại app: đang có ảnh thì chỉ sửa bộ nhận diện bị hỏng, ở màn hình đầu thì nạp sẵn cho ảnh sắp chọn */
let wakeT; const wake = () => { clearTimeout(wakeT); if (!document.hidden) wakeT = setTimeout(() => { if (!document.hidden && !busy && !opening && !saving && !parked) Detect.warm(!!src); }, 400); }; document.addEventListener('visibilitychange', wake); addEventListener('pageshow', e => { if (e.persisted) wake(); });
let nextTab = ''; const pickFile = () => { Detect.warm(false); nextTab = ''; $('#file').click(); setTimeout(() => { if (!engine && !opening) try { engine = new Engine(cv); } catch {} }, 300); }; // dựng sẵn bộ vẽ trong lúc chọn ảnh; chưa được thì lúc mở ảnh thử lại và báo
$('#open').onclick = $('#open2').onclick = pickFile;
if ($('#id0')) $('#id0').onclick = () => { pickFile(); nextTab = 'idphoto'; }; // chọn ảnh xong thì vào thẳng Ảnh thẻ
$('#file').onchange = async e => { const f = e.target.files[0], t = nextTab; nextTab = ''; e.target.value = ''; const n = loadId; cutNot = !!t; try { await openNew(f); } finally { cutNot = false; } if (t && loadId === n+1 && shown === loadId && !busy && !tab && !modal()) openTab(t); };
$('#undo').onclick = () => go(-1); $('#redo').onclick = () => go(1);
$('#reset').onclick = () => { if (working || busy || opening || !src) return; dropStroke(); setBefore(false); field = null; facePick = -1; det.handPick = -1; const nb = base !== origin, re = nb || patches.length; base = origin; det = base.det; patches = patches.length ? [] : patches; S = fresh(); if (re) compose(); if (nb) thumbs(); engine.setField(null); commit(); if (tab) entry = entry0 = history[hpos]; panel(); draw(); toast('Đã về ảnh gốc. Bấm Hoàn tác nếu muốn lấy lại.'); };
$('#save').onclick = e => { e.stopPropagation(); const v = $('#saveMenu').hidden; if (v) saveMenu(); menuOpen(v); }; menuOpen(false);
document.addEventListener('click', e => { if (e.target.isConnected && !e.target.closest('#saveMenu')) menuOpen(false); });
$('#jpg').onclick = () => save('image/jpeg'); $('#png').onclick = () => save('image/png');
// bảng chia sẻ của nhiều máy Android không có mục lưu ảnh nên có thêm cách tải tệp về; iPhone đã có sẵn trong bảng đó
const sharing = canShare(new File(['a'], 'a.jpg', { type:'image/jpeg' })); if (sharing) { $('#jpg').textContent = 'Lưu hoặc chia sẻ JPG (nên dùng)'; $('#png').textContent = 'Lưu hoặc chia sẻ PNG (nét nhất, tệp nặng)'; }
if (!IOS && sharing) { const b = el('button', '', 'Tải thẳng JPG về máy'); b.type = 'button'; b.id = 'jpgFile'; b.onclick = () => save('image/jpeg', true); $('#saveMenu').append(b); }
let dragT; // khung sáng lên khi đang kéo ảnh; tự tắt khi kéo ra ngoài
addEventListener('dragover', e => { e.preventDefault(); if (modal() || ![...e.dataTransfer.types].includes('Files')) return; e.dataTransfer.dropEffect = 'copy'; stage.classList.add('drop'); clearTimeout(dragT); dragT = setTimeout(() => stage.classList.remove('drop'), 250); });
addEventListener('drop', e => { e.preventDefault(); stage.classList.remove('drop'); const L = [...e.dataTransfer.files]; openNew(L.find(isImg) || L[0]); });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(isImg); if (f) openNew(f); });
addEventListener('keydown', e => {
  if (modal() || e.target.matches?.('input[type=text]')) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
  if (c && k === 'z') { e.preventDefault(); go(e.shiftKey ? 1 : -1); } else if (c && k === 'y') { e.preventDefault(); go(1); }
  else if (k === 'escape') { if (!$('#saveMenu').hidden) { menuOpen(false); $('#save').focus(); } else if (tab && !stroke) close(true); }
});
[...$('#zones').children].forEach((c, i) => {
  const put = y => { S.zones.leg[i] = i ? clamp(y, S.zones.leg[0]+.04, 1) : clamp(y, 0, S.zones.leg[1]-.04); live = true; draw(); };
  for (const [k, v] of Object.entries({ tabindex:0, role:'slider', 'aria-label':i ? 'Cuối vùng chân' : 'Đầu vùng chân', 'aria-orientation':'vertical', 'aria-valuemin':0, 'aria-valuemax':100 })) c.setAttribute(k, v);
  c.onkeydown = e => { const d = { ArrowUp:-.01, ArrowDown:.01 }[e.key]; if (!d) return; e.preventDefault(); put(S.zones.leg[i]+d); pend = true; }; c.onkeyup = c.onblur = () => { if (pend) commit(); };
  c.onpointerdown = e => { e.stopPropagation(); c.setPointerCapture(e.pointerId); c.onpointermove = m => { const r = cv.getBoundingClientRect(), { ys, yo } = Shape.stretch(S.g, S.zones, src.height), Y = clamp((m.clientY-r.top)/r.height, 0, 1)*yo[5]; let y = 1;
    for (let j = 0; j < 5; j++) if (Y >= yo[j] && Y <= yo[j+1] && yo[j+1] > yo[j]) { y = (ys[j]+(Y-yo[j])/(yo[j+1]-yo[j])*(ys[j+1]-ys[j]))/src.height; break; }
    put(y); }; c.onpointerup = c.onpointercancel = () => { c.onpointermove = null; commit(); }; }; });
/* nút Quay lại của điện thoại: đóng màn đang mở trước, không thoát trang làm mất ảnh */
const WH = window.history, arm = () => { if ((src || modal()) && !(WH.state && WH.state.meitan)) WH.pushState({ meitan:1 }, ''); };
addEventListener('click', () => setTimeout(arm), true);
addEventListener('popstate', () => { const m = document.querySelector('[aria-modal=true]'); if (!(src || m) || (WH.state && WH.state.meitan)) return;
  if (m || busy || opening || working) { if (m) m.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true, cancelable:true })); arm(); } else if (!$('#saveMenu').hidden) { menuOpen(false); arm(); } else if (tab) { close(true); arm(); } else toast('Bấm Quay lại lần nữa để thoát.'+(unsaved() ? ' Hãy lưu ảnh trước nếu cần.' : '')); });
const unsaved = () => src && hpos > 0 && history[hpos] !== kept;
addEventListener('beforeunload', e => { if (letGo) return; leaving(); if (unsaved() || document.querySelector('.cg:not(.none),.ly,.bt.busy')) { e.preventDefault(); e.returnValue = ''; } });
panel(); syncBar();
Detect.load().catch(e => console.warn('Chưa tải được bộ nhận diện', e));
{ let id = ''; try { id = sessionStorage.getItem(UP) || ''; sessionStorage.removeItem(UP); } catch {} // xoá ngay: hỏng giữa chừng thì lần sau mở như thường, không lặp
  if (id && id !== '-') { resuming = true; $('#empty').hidden = true; $('#busy').textContent = 'Đang mở lại ảnh của bạn…'; $('#busy').hidden = false; reopen(id, true).catch(e => console.error(e)).finally(() => { resuming = false; if (!src && !opening) { $('#empty').hidden = false; $('#busy').hidden = true; showDraft(); } }); }
  else { showDraft(); if (id) toast('Đã cập nhật.'); } }
/* tự đo trên chính máy này: thử kéo một thanh từ 0 lên 100 thì hình thay đổi bao nhiêu (phần trăm của ô vuông cạnh bằng bề ngang mặt), rồi trả lại như cũ. Âm là không đo được */
function shiftOf(k = 'dchin') {
  if (!src || !S || busy || opening || working || live || before || !seenFaces().length) return -1; const was = S, n = 160, h = Math.max(1, Math.round(n*cv.height/cv.width)), snap = v => { S = { ...was, faces:was.faces.map(f => ({ ...f, [k]:v })) }; settle(); paint(); const c = Shape.mk(n, h), x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(cv, 0, 0, n, h); const d = x.getImageData(0, 0, n, h).data; c.width = 0; return d; };
  try { const a = snap(0), b = snap(1); let m = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]) > 18) m++; return m/Math.max(...seenFaces().map(f => Shape.frame(f, n, h).fw))**2*100; } catch (e) { console.warn(e); return -1; } finally { S = was; settle(); paint(); }
}
const probe = () => { const v = shiftOf(); return (det.healed || (det.info.people ? 'G' : 'K'))+(det.info.neck || '')+(det.info.patch ? 'P' : '')+(v < 0 ? 'E' : Math.round(v)); };
/* lưới cuối: kéo Nọng cằm hay Mỡ dưới hàm xong mà đo thấy hình gần như đứng im thì mặt nạ người hỏng kiểu chưa biết: bỏ khoá nền rồi đo lại, có khá hơn mới giữ. Mỗi ảnh thử một lần */
function unstick(k) {
  if ((k !== 'dchin' && k !== 'jowl') || det.tried || !det.info.people || base.worn || !S.faces.some(f => f[k] > .4)) return; const D = det; setTimeout(() => {
    if (D !== det || D.tried || !D.info.people || live || stroke || pts.size) return; const a = shiftOf(k); if (a < 0) return; D.tried = true; if (a > 1.5) return;
    D.info.people = false; compose(); const b = shiftOf(k); if (b > a*2+1.5) D.healed = 'B'; else { D.info.people = true; compose(); } settle(); draw(); if (!live) panel(); }, 350);
}
window.App = { IOS, get idle() { return !src && !opening && !resuming && !modal(); }, get hands() { return !!(stroke || pts.size || live || pend || keep.down || busy || opening || working || saving || modal()); }, notNow, park, unpark, letGo() { letGo = true; }, get dirty() { return !!unsaved(); }, say:toast, stay, menu:menuOpen, setBack, openTab, close, runErase, open, render, decode, current, deliver, canShare, crop:cropOpen, get S() { return S; }, get det() { return det; }, probe, heal:healMask, set(o) { Object.assign(S.g, o.g || {}); S.faces.forEach(f => Object.assign(f, o.f || {})); if (o.preset) S.preset = o.preset; paint(); panel(); } };
})();
