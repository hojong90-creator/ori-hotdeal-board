/* 오리아빠 초특가 알림방 — 전용 보드
   빌드 없이 동작하는 순수 JS. data.json 하나만 고치면 화면이 갱신됩니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'ori-hotdeal-board/unlock';
  var state = { data: null, category: 'all', query: '' };

  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- utils ---------------- */
  function hex(buffer) {
    return Array.prototype.map.call(new Uint8Array(buffer), function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
  }

  function sha256(text) {
    if (!(window.crypto && window.crypto.subtle)) {
      return Promise.reject(new Error('unsupported'));
    }
    var bytes = new TextEncoder().encode(text);
    return window.crypto.subtle.digest('SHA-256', bytes).then(hex);
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    var txt = $('toastMsg');
    if (txt) txt.textContent = msg; else el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------- data load ---------------- */
  function loadData() {
    return fetch('data.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      });
  }

  /* ---------------- gate ---------------- */
  function unlockUI() {
    $('gate').hidden = true;
    $('board').hidden = false;
    $('lockBtn').hidden = false;
    window.scrollTo(0, 0);
  }

  function showGate(focusInput) {
    $('gate').hidden = false;
    $('board').hidden = true;
    $('lockBtn').hidden = true;
    window.scrollTo(0, 0);
    if (!focusInput) return;
    try { $('passInput').focus({ preventScroll: true }); } catch (e) { $('passInput').focus(); }
  }

  function alreadyUnlocked() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      return !!saved && saved === state.data.site.passcodeHash;
    } catch (e) { return false; }
  }

  function remember() {
    try { localStorage.setItem(STORAGE_KEY, state.data.site.passcodeHash); } catch (e) { /* 사생활 보호 모드 등 */ }
  }

  function handleSubmit(ev) {
    ev.preventDefault();
    var input = $('passInput');
    var err = $('gateError');
    var value = input.value.trim();
    err.textContent = '';

    if (!value) {
      err.textContent = '비밀번호를 입력해 주세요.';
      return;
    }

    var btn = $('unlockBtn');
    btn.disabled = true;
    btn.textContent = '확인 중';

    sha256(value).then(function (hash) {
      if (hash === String(state.data.site.passcodeHash).toLowerCase()) {
        remember();
        unlockUI();
        toast('기준표를 열었습니다');
      } else {
        err.textContent = '비밀번호가 맞지 않습니다. 카톡방 상단 공지를 확인해 주세요.';
        input.select();
      }
    }).catch(function () {
      err.textContent = '이 브라우저에서는 암호 확인 기능을 쓸 수 없습니다. https 주소나 localhost로 열어 주세요.';
    }).then(function () {
      btn.disabled = false;
      btn.textContent = '기준표 열기';
    });
  }

  /* ---------------- render ---------------- */
  function renderStatic() {
    var d = state.data;
    var n = d.items.length;
    var apN = ((d.appliances && d.appliances.items) || []).length;
    $('seasonTag').textContent = '시즌 ' + d.site.season;
    $('topTitle').textContent = d.site.title;
    $('gateNotice').textContent = d.site.gateNotice;
    $('gateHint').textContent = d.site.gateHint;
    $('gateKakao').href = d.links.kakao;
    $('gateKakao').textContent = d.links.kakaoLabel;
    $('footKakao').href = d.links.kakao;
    $('footKakao').textContent = d.links.kakaoLabel;
    $('heroKicker').textContent = d.site.title;
    $('heroSub').innerHTML = '생필품 ' + n + '품목, 생활가전 ' + apN + '품목 ' +
      '<span class="hero-date">기준일 ' + esc(d.site.updated) + '</span>';
    $('disclaimer').textContent = d.footer.disclaimer;
    $('footBrand').textContent = d.site.title;
    document.title = d.site.subtitle + ' | ' + d.site.title;

    var mc = 'assets/ori-mascot.png';
    $('gateMascot').src = mc;
    $('heroMascot').src = mc;
  }

  function renderTrust() {
    var t = state.data.trust;
    if (!t) return;
    $('trustTitle').textContent = t.title;
    var box = $('trust');
    box.innerHTML = t.points.map(function (p) {
      return '<div class="row">' +
        '<span class="row-num">' + esc(p.no) + '</span>' +
        '<div class="row-main"><p class="row-title">' + esc(p.head) + '</p>' +
        '<p class="row-sub">' + esc(p.body) + '</p></div>' +
        '</div>';
    }).join('');
  }

  function renderSchedule() {
    var s = state.data.schedule;
    $('schedTitle').textContent = s.title;
    $('sched').innerHTML = s.slots.map(function (slot) {
      return '<div class="sched-row">' +
        '<span class="sched-time">' + esc(slot.time) + '</span>' +
        '<div class="sched-body">' +
        '<span class="sched-label">' + esc(slot.label) + '</span>' +
        (slot.detail ? '<span class="sched-detail">' + esc(slot.detail) + '</span>' : '') +
        '</div>' +
        '</div>';
    }).join('');
    $('schedNote').textContent = s.note;
  }

  function catLabel(id) {
    var found = (state.data.categories || []).filter(function (c) { return c.id === id; })[0];
    return found ? found.label : '';
  }

  function renderChips() {
    var box = $('chips');
    box.innerHTML = '';
    state.data.categories.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = c.label;
      b.setAttribute('aria-pressed', String(c.id === state.category));
      b.addEventListener('click', function () {
        state.category = c.id;
        renderChips();
        renderItems();
      });
      box.appendChild(b);
    });
  }

  function matches(item) {
    if (state.category !== 'all' && item.category !== state.category) return false;
    var q = state.query.trim().toLowerCase();
    if (!q) return true;
    var hay = [item.name, item.spec, item.refPrice, item.unitRule, catLabel(item.category)]
      .concat(item.examples || []).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function renderItems() {
    var box = $('items');
    var all = state.data.items;
    var list = all.filter(matches);
    box.innerHTML = '';
    $('itemsEmpty').hidden = list.length > 0;
    $('itemCount').textContent = list.length === all.length
      ? all.length + '품목'
      : list.length + '개 찾음 / ' + all.length + '품목';

    list.forEach(function (item) {
      var cat = catLabel(item.category);
      var card = document.createElement('article');
      card.className = 'item';
      card.innerHTML =
        '<div class="item-row">' +
          '<span class="item-no">' + pad2(all.indexOf(item) + 1) + '</span>' +
          '<div class="item-id">' +
            '<h3 class="item-name">' + esc(item.name) + '</h3>' +
            '<p class="item-spec">' + esc(item.spec) + (cat ? '  |  ' + esc(cat) : '') + '</p>' +
          '</div>' +
          '<div class="item-price">' +
            '<span class="price-val">' + esc(item.refPrice) + '</span>' +
            '<span class="price-cap">기준가</span>' +
          '</div>' +
        '</div>' +
        '<div class="item-rule"><span class="rule-pill">' + esc(item.unitRule) + '</span></div>' +
        (item.examples && item.examples.length
          ? '<ul class="item-ex">' + item.examples.map(function (ex) {
              return '<li>' + esc(ex) + '</li>';
            }).join('') + '</ul>'
          : '');
      box.appendChild(card);
    });
  }

  function channelClass(ch) {
    ch = ch || '';
    if (ch.indexOf('토스') === 0) return 'toss';
    if (ch.indexOf('쿠팡') === 0) return 'coupang';
    return 'shopper';
  }

  function renderDeals() {
    var d = state.data.deals;
    var box = $('deals');
    box.innerHTML = '';
    $('dealsTitle').textContent = d.title || '오늘의 핫딜';

    if (!d.items || !d.items.length) {
      var empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = d.emptyText || '오늘 올라온 딜이 아직 없습니다.';
      box.appendChild(empty);
      return;
    }

    d.items.forEach(function (deal) {
      var a = document.createElement('a');
      a.className = 'deal';
      a.href = deal.url || '#';
      if (deal.url) { a.target = '_blank'; a.rel = 'noopener'; }
      a.innerHTML =
        '<div class="deal-top"><span class="badge ' + channelClass(deal.channel) + '">' + esc(deal.channel) + '</span>' +
        (deal.tag ? '<span class="badge">' + esc(deal.tag) + '</span>' : '') +
        '<span class="when">' + esc(deal.time) + '</span></div>' +
        '<div class="name">' + esc(deal.name) + '</div>' +
        '<div class="price"><b>' + esc(deal.price) + '</b> ' + esc(deal.unit) + '</div>';
      box.appendChild(a);
    });
  }

  /* ---------------- 18품목 기준가표 펼치기 / 접기 ---------------- */
  function itemCountText() {
    return (state.data && state.data.items ? state.data.items.length : 18) + '품목 전체 보기';
  }

  function setTableOpen(open) {
    var panel = $('priceList');
    var btn = $('toggleItemsBtn');
    if (!panel || !btn) return;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? '접기' : itemCountText();
    if (!open) {
      var top = btn.getBoundingClientRect().top;
      if (top < 8) {
        try { btn.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { btn.scrollIntoView(); }
      }
    }
  }

  function toggleTable() {
    setTableOpen(!!$('priceList').hidden);
  }

  /* ---------------- canvas poster (3열 바둑판) ---------------- */
  var FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';

  // 카톡방 QR (29x29, 오류정정 M). 외부 이미지를 불러오지 않고 매트릭스를 직접 그려
  // canvas 가 다른 출처 이미지로 오염(tainted)되지 않게 합니다.
  var KAKAO_QR_URL = "https://open.kakao.com/o/pa3iv4Ki";
  var KAKAO_QR_SIZE = 29;
  var KAKAO_QR_DATA = [
    '1111111011101001101010111111110000010111100001101001000001' +
    '1011101011100001100110101110110111010000110001101101011101' +
    '1011101011111011101100101110110000010010000011000101000001' +
    '1111111010101010101010111111100000000010001011000000000000' +
    '1001111110111100111001001011111101000000001001111000010110' +
    '0110101011101101000000110010010110101100111001101000001001' +
    '1110011010111101100110110000100000100100101100000001111111' +
    '0010011000011101001101011010111111000000110001011010110101' +
    '0001101101010010000110010100010000000000111110111000010110' +
    '1101101001101001011101111100111101000111100110000010011100' +
    '1101011111101110111011111111000000000101100100000100011000' +
    '1111111010010011001110101100010000010101100100101100010011' +
    '1011101010110111000111111101110111010110001010110110100001' +
    '1011101001110011101101011011110000010000110110000000101101' +
    '11111110111011011001101000000'
  ].join('');

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('800 40px "Pretendard Variable"'),
      document.fonts.load('700 24px "Pretendard Variable"'),
      document.fonts.load('600 20px "Pretendard Variable"')
    ]).catch(function () { /* 폰트가 없어도 시스템 폰트로 그립니다 */ });
  }

  // 한 줄에 맞도록 폰트 크기를 줄이며 그립니다
  function fitText(ctx, text, maxW, startSize, weight, family) {
    var size = startSize;
    do {
      ctx.font = weight + ' ' + size + 'px ' + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 1;
    } while (size > 11);
    return size;
  }

  function buildPoster(mascot) {
    var d = state.data;
    var items = d.items;

    var W = 1080;
    var pad = 46;
    var cols = 3;
    var gap = 14;
    var tileW = Math.floor((W - pad * 2 - gap * (cols - 1)) / cols); // 322
    var tileH = 176;
    var headH = 170;
    var footH = 320;
    var rows = Math.ceil(items.length / cols);
    var gridH = rows * tileH + (rows - 1) * gap;
    var H = headH + gridH + footH;

    var scale = 2;
    var canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.textBaseline = 'alphabetic';

    // 배경
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, headH);
    ctx.fillStyle = '#E6E9EF';
    ctx.fillRect(0, headH - 1, W, 1);

    // 헤더 텍스트
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FF6B00';
    ctx.font = '800 19px ' + FONT;
    ctx.fillText('오리아빠 초특가 알림방', pad, 48);

    ctx.fillStyle = '#0F172A';
    var titleSize = fitText(ctx, '생필품 최저가 기준표', W - pad * 2 - 190, 48, '800', FONT);
    ctx.font = '800 ' + titleSize + 'px ' + FONT;
    ctx.fillText('생필품 최저가 기준표', pad, 102);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 21px ' + FONT;
    ctx.fillText(items.length + '품목, 이 가격 이하면 사면 됩니다. 기준일 ' + d.site.updated, pad, 140);

    // 헤더 캐릭터
    if (mascot) {
      var mh = 150;
      var mw = mh * (mascot.width / mascot.height);
      if (mw > 170) { mw = 170; mh = mw * (mascot.height / mascot.width); }
      ctx.drawImage(mascot, W - pad - mw, headH - mh - 6, mw, mh);
    }

    // 타일
    items.forEach(function (item, i) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = pad + col * (tileW + gap);
      var y = headH + row * (tileH + gap);

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, x, y, tileW, tileH, 16);
      ctx.fill();
      ctx.strokeStyle = '#E9EDF2';
      ctx.lineWidth = 1;
      roundRect(ctx, x + 0.5, y + 0.5, tileW - 1, tileH - 1, 16);
      ctx.stroke();

      var ix = x + 18;
      var innerW = tileW - 36;

      // 인덱스 + 카테고리
      var cat = catLabel(item.category);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#94A3B8';
      ctx.font = '800 14px ' + FONT;
      ctx.fillText(pad2(i + 1), ix, y + 30);
      if (cat) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#94A3B8';
        ctx.font = '700 14px ' + FONT;
        ctx.fillText(cat, x + tileW - 18, y + 30);
        ctx.textAlign = 'left';
      }

      // 품목명
      ctx.fillStyle = '#0F172A';
      var ns = fitText(ctx, item.name, innerW, 24, '800', FONT);
      ctx.font = '800 ' + ns + 'px ' + FONT;
      ctx.fillText(item.name, ix, y + 62);

      // 규격
      ctx.fillStyle = '#64748B';
      var ss = fitText(ctx, item.spec, innerW, 15, '600', FONT);
      ctx.font = '600 ' + ss + 'px ' + FONT;
      ctx.fillText(item.spec, ix, y + 86);

      // 기준가
      ctx.fillStyle = '#FF6B00';
      var ps = fitText(ctx, item.refPrice, innerW, 30, '800', FONT);
      ctx.font = '800 ' + ps + 'px ' + FONT;
      ctx.fillText(item.refPrice, ix, y + 124);

      // 단위당 기준 배지
      var us = item.unitRule.length > 14 ? 12 : 13;
      ctx.font = '800 ' + us + 'px ' + FONT;
      var uw = ctx.measureText(item.unitRule).width;
      var bw = Math.min(uw + 20, innerW);
      var by = y + 138;      ctx.fillStyle = '#EAF8F1';
      roundRect(ctx, ix, by, bw, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#059669';
      ctx.font = '800 ' + us + 'px ' + FONT;
      ctx.fillText(item.unitRule, ix + 10, by + 18);
    });

    // 푸터: 카톡방 QR 코드
    var fy = headH + gridH;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, fy, W, footH);
    ctx.fillStyle = '#E6E9EF';
    ctx.fillRect(0, fy, W, 1);

    // QR 은 주소가 KAKAO_QR_URL 과 같을 때만 그립니다 (다른 주소를 잘못된 QR 로 담지 않도록)
    var qrOn = String((d.links && d.links.kakao) || '').trim() === KAKAO_QR_URL;
    var modulePx = 7;                                   // QR 한 칸 7px → 259px
    var quietZone = 4;                                  // QR 규격이 요구하는 여백(모듈 수)
    var qrW = (KAKAO_QR_SIZE + quietZone * 2) * modulePx;
    var cardPad = 10;
    var cardSize = qrW + cardPad * 2;
    var cardX = W - pad - cardSize;
    var cardY = fy + Math.round((footH - cardSize) / 2);
    var textMaxW = qrOn ? cardX - pad - 32 : W - pad * 2;

    if (qrOn) {
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, cardX, cardY, cardSize, cardSize, 18);
      ctx.fill();
      ctx.strokeStyle = '#E9EDF2';
      ctx.lineWidth = 1.5;
      roundRect(ctx, cardX + 0.75, cardY + 0.75, cardSize - 1.5, cardSize - 1.5, 18);
      ctx.stroke();

      // 검은 모듈을 직접 그립니다. 외부 이미지가 없어 로딩 대기도, canvas 오염도 없습니다.
      var qx = cardX + cardPad;
      var qy = cardY + cardPad;
      ctx.fillStyle = '#0B1220';
      for (var qr = 0; qr < KAKAO_QR_SIZE; qr++) {
        for (var qc = 0; qc < KAKAO_QR_SIZE; qc++) {
          if (KAKAO_QR_DATA.charAt(qr * KAKAO_QR_SIZE + qc) === '1') {
            ctx.fillRect(qx + (qc + quietZone) * modulePx, qy + (qr + quietZone) * modulePx, modulePx, modulePx);
          }
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    var ts = fitText(ctx, d.site.title, textMaxW, 24, '800', FONT);
    ctx.font = '800 ' + ts + 'px ' + FONT;
    ctx.fillText(d.site.title, pad, fy + 106);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 17px ' + FONT;
    ctx.fillText(d.site.subtitle + ' · 기준일 ' + d.site.updated, pad, fy + 138);

    if (qrOn) {
      ctx.fillStyle = '#FF6B00';
      ctx.font = '800 20px ' + FONT;
      ctx.fillText('QR을 스캔하면 카톡 핫딜방으로 바로 입장', pad, fy + 202);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 16px ' + FONT;
      ctx.fillText('휴대폰 카메라나 카톡 코드 스캔으로 비춰 주세요', pad, fy + 232);
    } else {
      // 주소가 바뀌어 QR 을 그릴 수 없을 때는 잘못된 QR 대신 주소를 글자로 남깁니다
      ctx.fillStyle = '#FF6B00';
      ctx.font = '700 18px ' + FONT;
      ctx.fillText('카톡 ' + String(d.links.kakao).replace(/^https?:\/\//, ''), pad, fy + 202);
    }

    return canvas;
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('빈 이미지'));
        }, 'image/png');
        return;
      }
      // toBlob 이 없는 예전 브라우저용 대체 경로
      try {
        var dataUrl = canvas.toDataURL('image/png');
        var bin = atob(dataUrl.split(',')[1]);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        resolve(new Blob([bytes], { type: 'image/png' }));
      } catch (e) { reject(e); }
    });
  }

  // 기준일(2026.11)을 파일명에 쓰는 형태(2026_11)로 바꿉니다
  function posterFileName(updated) {
    var stamp = String(updated == null ? '' : updated).trim()
      .replace(/[\s.]+/g, '_')
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    return '오리아빠_생필품_기준가표' + (stamp ? '_' + stamp : '') + '.png';
  }

  /* ---------------- 이미지 저장 (카톡 인앱 브라우저 대응) ---------------- */
  // 카카오톡·네이버·인스타그램 같은 인앱 브라우저는 blob: 주소 + <a download> 를
  // "지원하지 않는 파일 형식입니다" 로 막습니다. 그런 곳에서는 파일을 내려받는 대신
  // 이미지를 화면에 띄워 길게 눌러 저장(사진첩 저장)하도록 안내합니다.
  var IN_APP_UA = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|Snapchat|Twitter|Pinterest|everytimeApp|;\s*wv\)/i;

  function isInAppBrowser() {
    var ua = navigator.userAgent || '';
    if (/Whale\//i.test(ua)) return false; // 네이버 웨일은 일반 브라우저
    return IN_APP_UA.test(ua);
  }

  function canDownload() {
    return 'download' in document.createElement('a');
  }

  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl).split(',');
    var mime = /data:([^;]+)/.exec(parts[0]);
    var bin = atob(parts[1]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: (mime && mime[1]) || 'image/png' });
  }

  function dataUrlToFile(dataUrl, name) {
    try {
      return new File([dataUrlToBlob(dataUrl)], name, { type: 'image/png' });
    } catch (e) {
      return null;
    }
  }

  var imgModal = { dataUrl: '', file: null, prevFocus: null };
  var modalTimer = null;

  function openImageModal(dataUrl, name) {
    var modal = $('imgModal');
    imgModal.dataUrl = dataUrl;
    imgModal.file = dataUrlToFile(dataUrl, name);
    imgModal.prevFocus = document.activeElement;

    $('imgModalImg').src = dataUrl;

    // 파일 공유를 지원하는 브라우저에서만 '공유하기'를 보여 줍니다
    var shareBtn = $('imgShareBtn');
    var canShare = !!(imgModal.file && navigator.share && navigator.canShare &&
      navigator.canShare({ files: [imgModal.file] }));
    shareBtn.hidden = !canShare;
    $('imgModalFoot').hidden = !canShare;

    clearTimeout(modalTimer);
    modal.hidden = false;
    document.documentElement.classList.add('is-img-modal');
    // hidden 을 풀어 레이아웃을 잡은 뒤 시트가 올라오도록 한 프레임 미룹니다
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { modal.classList.add('is-open'); });
    });

    var close = $('imgModalClose');
    try { close.focus({ preventScroll: true }); } catch (e) { close.focus(); }
  }

  function closeImageModal() {
    var modal = $('imgModal');
    if (modal.hidden) return;
    modal.classList.remove('is-open');
    document.documentElement.classList.remove('is-img-modal');
    clearTimeout(modalTimer);
    modalTimer = setTimeout(function () {
      modal.hidden = true;
      $('imgModalImg').removeAttribute('src'); // dataURL 메모리 해제
      imgModal.dataUrl = '';
      imgModal.file = null;
      var prev = imgModal.prevFocus;
      imgModal.prevFocus = null;
      if (prev && prev.focus) {
        try { prev.focus({ preventScroll: true }); } catch (e) { /* 무시 */ }
      }
    }, 380);
  }

  function trapModalFocus(ev) {
    var card = $('imgModal').querySelector('.sheet-card');
    var nodes = card.querySelectorAll('button');
    var list = Array.prototype.filter.call(nodes, function (n) { return n.offsetParent !== null; });
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault(); last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault(); first.focus();
    }
  }

  function shareImage() {
    var file = imgModal.file;
    if (!file || !navigator.share || !navigator.canShare || !navigator.canShare({ files: [file] })) return;
    navigator.share({ files: [file], title: '오리아빠 생필품 기준가표' }).then(function () {
      closeImageModal();
    }).catch(function () { /* 사용자가 공유를 취소한 경우 */ });
  }

  function downloadBlob(blob, name) {
    // base64 data URL 대신 Blob URL 로 내려받아야 모바일 브라우저에서도 파일명이 유지됩니다
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // 다운로드가 시작될 시간을 넉넉히 주고 나서 해제합니다
    setTimeout(function () {
      if (URL.revokeObjectURL) URL.revokeObjectURL(url);
    }, 30000);
  }

  function saveImage() {
    var d = state.data;
    var btn = $('saveImgBtn');
    btn.disabled = true;

    Promise.all([ensureFonts(), loadImage('assets/ori-mascot.png')])
      .then(function (r) {
        var canvas = buildPoster(r[1]);
        var name = posterFileName(d.site.updated);

        // 인앱 브라우저(카카오톡 등)와 download 미지원 환경: 다운로드 대신 이미지 모달
        if (isInAppBrowser() || !canDownload()) {
          var dataUrl = canvas.toDataURL('image/png');
          canvas.width = canvas.height = 0; // 캔버스 비트맵 해제
          openImageModal(dataUrl, name);
          return null;
        }

        return canvasToBlob(canvas).then(function (blob) {
          downloadBlob(blob, name);
          toast('기준표 이미지를 저장했습니다');
        });
      })
      .catch(function () {
        toast('이미지를 만들지 못했습니다. 브라우저를 최신으로 업데이트해 주세요.');
      })
      .then(function () { btn.disabled = false; });
  }

  /* ---------------- 할인 치트시트 ---------------- */
  function wonText(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }

  function renderCheatsheet() {
    var c = state.data.cheatsheet;
    if (!c) return;
    $('cheatKicker').textContent = c.kicker;
    $('cheatTitle').textContent = c.title;

    $('cal').innerHTML = c.calendar.map(function (row) {
      return '<div class="cal-row">' +
        '<span class="cal-when">' + esc(row.when) + '</span>' +
        '<div class="cal-body">' +
          '<p class="cal-name">' + esc(row.name) + '<span class="cal-plat">' + esc(row.platform) + '</span></p>' +
          '<p class="cal-point">' + esc(row.point) + '</p>' +
        '</div>' +
        '</div>';
    }).join('');

    $('skipTitle').textContent = c.skipTitle;
    $('skipList').innerHTML = c.skip.map(function (s) {
      return '<li>' + esc(s) + '</li>';
    }).join('');

    $('checkTitle').textContent = c.checkTitle;
    $('checks').innerHTML = c.checks.map(function (row, i) {
      return '<li class="check">' +
        '<span class="check-no">' + pad2(i + 1) + '</span>' +
        '<div class="check-text">' +
          '<p class="check-head">' + esc(row.head) + '</p>' +
          '<p class="check-body">' + esc(row.body) + '</p>' +
        '</div>' +
        '</li>';
    }).join('');

    $('memberTitle').textContent = c.memberTitle;
    $('members').innerHTML = c.members.map(function (m) {
      return '<div class="member">' +
        '<div class="member-top">' +
          '<span class="member-name">' + esc(m.name) + '</span>' +
          '<span class="member-price">' + esc(m.price) + '</span>' +
        '</div>' +
        '<p class="member-body">' + esc(m.body) + '</p>' +
        '</div>';
    }).join('');
  }

  /* ---------------- 가구별 쟁임량과 절약 ---------------- */
  var hhIndex = 0;

  function savingBasis(item) {
    return {
      ref: item.savingRefNum != null ? item.savingRefNum : item.refPriceNum,
      reg: item.savingRegularNum != null ? item.savingRegularNum : item.regularPriceNum
    };
  }

  function qtyLabel(q, unit) {
    if (!q) return '해당 없음';
    if (q >= 1) return (Number.isInteger(q) ? String(q) : String(q)) + unit;
    var cycle = 1 / q;
    var near = Math.round(cycle);
    if (near <= 12 && Math.abs(cycle - near) <= 0.06) return near + '달에 1' + unit;
    return String(q) + unit;
  }

  function householdRows(tab) {    return state.data.items.map(function (item) {
      var q = Number(tab.qty[String(item.id)] || 0);
      var b = savingBasis(item);
      var reg = b.reg * q;
      var ref = b.ref * q;
      return {
        item: item,
        q: q,
        unit: item.savingUnit || '개',
        reg: reg,
        ref: ref,
        cut: Math.round(reg - ref)
      };
    });
  }

  function applianceRows(tab) {
    var box = state.data.appliances;
    if (!box || !box.items) return [];
    var picks = tab.appliances || {};
    var out = [];
    box.items.forEach(function (ap) {
      var q = Number(picks[ap.id] || 0);
      if (!q) return;
      out.push({
        ap: ap,
        q: q,
        cut: Math.round((ap.regularPriceNum - ap.refPriceNum) * q)
      });
    });
    return out;
  }

  function renderHouseholdPanel() {
    var h = state.data.households;
    if (!h) return;
    var tab = h.tabs[hhIndex];
    var rows = householdRows(tab);
    var bought = rows.filter(function (r) { return r.q > 0; })
      .sort(function (a, b) { return b.cut - a.cut; });
    var skipped = rows.filter(function (r) { return r.q === 0; });

    var month = bought.reduce(function (s, r) { return s + r.cut; }, 0);
    var year = month * 12;

    var apRows = applianceRows(tab);
    var apYear = apRows.reduce(function (s, r) { return s + r.cut; }, 0);
    var total = year + apYear;

    function rowHtml(r) {
      return '<div class="hh-tr' + (r.q ? '' : ' is-off') + '">' +
        '<div class="hh-name">' + esc(r.item.name) +
          (r.q ? '<span class="hh-sub">정가 ' + wonText(r.reg) + ', 기준 ' + wonText(r.ref) + '</span>' : '') +
        '</div>' +
        '<span class="hh-qty">' + qtyLabel(r.q, r.unit) + '</span>' +
        '<span class="hh-cut">' + (r.q ? wonText(r.cut) : '제외') + '</span>' +
        '</div>';
    }

    function apRowHtml(r) {
      return '<div class="hh-tr">' +
        '<div class="hh-name">' + esc(r.ap.name) +
          '<span class="hh-sub">' + esc(r.ap.model) + '</span>' +
          '<span class="hh-sub">평균 ' + wonText(r.ap.regularPriceNum) + ', 최저 ' + wonText(r.ap.refPriceNum) + '</span>' +
        '</div>' +
        '<span class="hh-qty">' + qtyLabel(r.q, '대') + '</span>' +
        '<span class="hh-cut">' + wonText(r.cut) + '</span>' +
        '</div>';
    }

    var apBox = apRows.length
      ? '<div class="hh-table-cap">' + esc(state.data.appliances.caption) + '</div>' +
        '<div class="hh-table hh-table-ap" aria-label="생활가전 절약 계산">' +
          '<div class="hh-tr hh-head-row"><span>생활가전</span><span>1년</span><span>절약</span></div>' +
          apRows.map(apRowHtml).join('') +
        '</div>'
      : '';

    $('hhPanel').setAttribute('aria-labelledby', 'hh-tab-' + tab.id);
    $('hhPanel').innerHTML =
      '<div class="hh-total">' +
        '<span class="hh-total-cap">총 연간 절약</span>' +
        '<strong class="hh-total-val">' + wonText(total) + '</strong>' +
      '</div>' +
      '<div class="hh-save">' +
        '<div class="save-cell"><span class="save-cap">생필품 1년</span>' +
          '<strong class="save-val">' + wonText(year) + '</strong></div>' +
        '<div class="save-cell"><span class="save-cap">생활가전 1년</span>' +
          '<strong class="save-val">' + wonText(apYear) + '</strong></div>' +
      '</div>' +
      '<div class="hh-table" aria-label="품목별 절약 계산">' +
        '<div class="hh-tr hh-head-row"><span>품목</span><span>한 달</span><span>절약</span></div>' +
        bought.map(rowHtml).join('') +
        skipped.map(rowHtml).join('') +
      '</div>' +
      apBox;
  }

  function selectHousehold(i) {
    hhIndex = i;
    var tabs = $('hhTabs').querySelectorAll('.hh-tab');
    Array.prototype.forEach.call(tabs, function (b, j) {
      b.setAttribute('aria-selected', String(j === hhIndex));
      b.tabIndex = j === hhIndex ? 0 : -1;
    });
    renderHouseholdPanel();
  }

  function renderHouseholdTabs() {
    var h = state.data.households;
    if (!h) return;
    $('hhKicker').textContent = h.kicker;
    $('hhTitle').textContent = h.title;

    var tabs = h.tabs;
    var box = $('hhTabs');
    box.innerHTML = '';
    tabs.forEach(function (t, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hh-tab';
      b.id = 'hh-tab-' + t.id;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(i === hhIndex));
      b.setAttribute('aria-controls', 'hhPanel');
      b.tabIndex = i === hhIndex ? 0 : -1;
      b.textContent = t.label;
      b.addEventListener('click', function () { selectHousehold(i); });
      b.addEventListener('keydown', function (ev) {
        var next = null;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = (i + 1) % tabs.length;
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        ev.preventDefault();
        selectHousehold(next);
        $('hh-tab-' + tabs[next].id).focus();
      });
      box.appendChild(b);
    });
    renderHouseholdPanel();
  }

  /* ---------------- 3초 단가 판독기 ---------------- */
  // 각 품목의 기준 단가(1롤, 100ml, 1개...)와 방문자가 입력한 금액/수량을 같은 단위로
  // 환산해 기준가 대비 비싼지 싼지 3단계로 판정합니다.
  var VERDICT = {
    good: { badge: '쟁임 추천', note: '' },
    mid: { badge: '평타', note: '급할 때만' },
    bad: { badge: '패스 권장', note: '' }
  };

  function readNumber(v, allowDecimal) {
    var s = String(v == null ? '' : v).replace(/[,\s]/g, '');
    s = allowDecimal ? s.replace(/[^0-9.]/g, '') : s.replace(/[^0-9]/g, '');
    if (!s) return 0;
    var n = Number(s);
    return isFinite(n) ? n : 0;
  }

  function wonText2(n) {
    var r = Math.round(n * 10) / 10;
    return r.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '원';
  }

  function percentText(p) {
    // 10%를 넘어가도 소수 한 자리를 남겨
    // 15.4%인데 평타로 보이는 일이 없게 합니다
    var a = Math.abs(p);
    return a.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '%';
  }

  function judgePrice(price, qty, item) {
    var meta = item.unitMeta;
    var per = meta.per || 1;
    var mine = price / qty * per;
    var base = item.refPriceNum / meta.refQty * per;
    var gap = mine - base;
    // 화면에 보이는 퍼센트와 배지가 어긋나지 않도록 같은 값(소수 한 자리)으로 판정합니다
    var pct = base > 0 ? Math.round(gap / base * 1000) / 10 : 0;
    return {
      mine: mine,
      base: base,
      gap: gap,
      pct: pct,
      perLabel: meta.perLabel,
      tone: gap <= 0 ? 'good' : (pct <= 15 ? 'mid' : 'bad')
    };
  }

  function makeEl(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var readerSeq = 0;

  function buildReader(host, opts) {
    opts = opts || {};
    var uid = 'reader' + (++readerSeq);
    var all = state.data.items;
    var lockedIds = opts.lockedIds || [];
    var gatePreview = lockedIds.length > 0;
    var pool = opts.ids
      ? all.filter(function (it) { return opts.ids.indexOf(it.id) !== -1; })
      : all;

    function itemById(id) {
      for (var i = 0; i < all.length; i++) {
        if (String(all[i].id) === String(id)) return all[i];
      }
      return null;
    }

    function isLocked(item) { return lockedIds.indexOf(item.id) !== -1; }

    /* 품목 선택 */
    var itemField = makeEl('div', 'reader-field');
    var itemLabel = makeEl('label', 'reader-label', '품목');
    itemLabel.setAttribute('for', uid + '-item');
    var selWrap = makeEl('div', 'reader-select');
    var sel = document.createElement('select');
    sel.id = uid + '-item';

    function addGroup(label, list) {
      if (!list.length) return;
      var g = document.createElement('optgroup');
      g.label = label;
      list.forEach(function (it) {
        var o = document.createElement('option');
        o.value = String(it.id);
        o.textContent = (isLocked(it) ? '🔒 ' : '') + it.name;
        g.appendChild(o);
      });
      sel.appendChild(g);
    }

    if (lockedIds.length) {
      addGroup('미리 써보기', pool.filter(function (it) { return !isLocked(it); }));
      addGroup('잠긴 품목', pool.filter(isLocked));
    } else {
      (state.data.categories || []).forEach(function (cat) {
        if (cat.id === 'all') return;
        addGroup(cat.label, pool.filter(function (it) { return it.category === cat.id; }));
      });
    }

    selWrap.appendChild(sel);
    itemField.appendChild(itemLabel);
    itemField.appendChild(selWrap);

    /* 금액, 수량 */
    var pair = makeEl('div', 'reader-pair');

    var priceField = makeEl('div', 'reader-field');
    var priceLabel = makeEl('label', 'reader-label', '총 결제 금액 (원)');
    priceLabel.setAttribute('for', uid + '-price');
    var priceInput = document.createElement('input');
    priceInput.id = uid + '-price';
    priceInput.type = 'text';
    priceInput.inputMode = 'numeric';
    priceInput.autocomplete = 'off';
    priceInput.placeholder = '예: 9,800';
    priceField.appendChild(priceLabel);
    priceField.appendChild(priceInput);

    var qtyField = makeEl('div', 'reader-field');
    var qtyLabel = makeEl('label', 'reader-label', '총 수량');
    qtyLabel.setAttribute('for', uid + '-qty');
    var qtyInput = document.createElement('input');
    qtyInput.id = uid + '-qty';
    qtyInput.type = 'text';
    qtyInput.inputMode = 'decimal';
    qtyInput.autocomplete = 'off';
    qtyInput.placeholder = '예: 24';
    qtyField.appendChild(qtyLabel);
    qtyField.appendChild(qtyInput);

    pair.appendChild(priceField);
    pair.appendChild(qtyField);

    /* 잠금 안내 */
    var lock = makeEl('div', 'reader-lock');
    var lockText = makeEl('p', 'reader-lock-text', '🔒 비밀번호를 넣으면 18품목을 모두 계산할 수 있습니다');
    var lockRow = makeEl('div', 'reader-lock-row');
    var lockInputBtn = makeEl('button', 'btn btn-plain', '비밀번호 입력');
    lockInputBtn.type = 'button';
    lockInputBtn.addEventListener('click', focusPassInput);
    lockRow.appendChild(lockInputBtn);
    lock.appendChild(lockText);
    lock.appendChild(lockRow);

    /* 결과 */
    var result = makeEl('div', 'reader-result');
    result.setAttribute('aria-live', 'polite');

    var idle = makeEl('p', 'reader-idle', '금액과 수량을 넣으면 바로 판정합니다.');

    var card = makeEl('div', 'verdict');
    var head = makeEl('div', 'verdict-head');
    var badge = makeEl('span', 'verdict-badge');
    var note = makeEl('span', 'verdict-note');
    head.appendChild(badge);
    head.appendChild(note);

    var nums = makeEl('div', 'verdict-nums');
    var mineBox = makeEl('div', 'vn');
    mineBox.setAttribute('data-role', 'mine');
    var mineCap = makeEl('span', 'vn-cap', '내 단가');
    var mineVal = makeEl('strong', 'vn-val');
    var minePer = makeEl('span', 'vn-per');
    mineBox.appendChild(mineCap);
    mineBox.appendChild(mineVal);
    mineBox.appendChild(minePer);

    var baseBox = makeEl('div', 'vn');
    baseBox.setAttribute('data-role', 'base');
    var baseCap = makeEl('span', 'vn-cap', '기준 단가');
    var baseVal = makeEl('strong', 'vn-val');
    var basePer = makeEl('span', 'vn-per');
    baseBox.appendChild(baseCap);
    baseBox.appendChild(baseVal);
    baseBox.appendChild(basePer);

    nums.appendChild(mineBox);
    nums.appendChild(baseBox);

    var diffLine = makeEl('p', 'verdict-diff');

    var cta = makeEl('div', 'verdict-cta');
    var ctaText = makeEl('p', null, '기준가 이하 특가는 알림방에 올라옵니다');
    var ctaBtn = makeEl('a', 'btn btn-kakao btn-block', '카톡방 바로 입장');
    ctaBtn.href = state.data.links.kakao;
    ctaBtn.target = '_blank';
    ctaBtn.rel = 'noopener';
    cta.appendChild(ctaText);
    cta.appendChild(ctaBtn);

    card.appendChild(head);
    card.appendChild(nums);
    card.appendChild(diffLine);
    card.appendChild(cta);
    result.appendChild(idle);
    result.appendChild(card);

    host.appendChild(itemField);
    host.appendChild(pair);
    host.appendChild(lock);
    host.appendChild(result);

    /* 동작 */
    var current = null;

    function showVerdict(r) {
      var v = VERDICT[r.tone];
      card.setAttribute('data-tone', r.tone);
      badge.textContent = v.badge;
      note.textContent = v.note;
      note.hidden = !v.note;
      mineVal.textContent = wonText2(r.mine);
      baseVal.textContent = wonText2(r.base);
      minePer.textContent = r.perLabel;
      basePer.textContent = r.perLabel;
      diffLine.textContent = Math.round(Math.abs(r.gap) * 10) === 0
        ? '기준가와 같음'
        : '기준가보다 ' + wonText2(Math.abs(r.gap)) +
          ' (' + percentText(r.pct) + ') ' + (r.gap <= 0 ? '낮음' : '높음');
      cta.hidden = r.tone !== 'bad' || gatePreview;
    }

    function paint() {
      if (!current) return;
      var meta = current.unitMeta;
      var locked = isLocked(current);

      pair.hidden = locked;
      lock.hidden = !locked;
      result.hidden = locked;
      if (locked) return;

      qtyLabel.textContent = '총 수량 (' + meta.unit + ')';
      priceInput.placeholder = meta.pricePlaceholder || '예: 9,800';
      qtyInput.placeholder = meta.qtyPlaceholder || '예: 24';

      var price = readNumber(priceInput.value, false);
      var qty = readNumber(qtyInput.value, true);
      if (!price || !qty) {
        idle.hidden = false;
        card.hidden = true;
        return;
      }
      idle.hidden = true;
      card.hidden = false;
      showVerdict(judgePrice(price, qty, current));
    }

    function choose() {
      current = itemById(sel.value);
      priceInput.value = '';
      qtyInput.value = '';
      paint();
    }

    sel.addEventListener('change', choose);
    priceInput.addEventListener('input', paint);
    qtyInput.addEventListener('input', paint);

    current = pool[0] || null;
    if (current) sel.value = String(current.id);
    paint();
  }

  function initReaders() {
    var board = $('readerBoard');
    if (board && !board.getAttribute('data-ready')) {
      buildReader(board, {});
      board.setAttribute('data-ready', '1');
    }
    var gate = $('readerGate');
    if (gate && !gate.getAttribute('data-ready')) {
      var ids = state.data.items.map(function (it) { return it.id; });
      var open = [1, 2];
      var locked = ids.filter(function (id) { return open.indexOf(id) === -1; });
      buildReader(gate, { ids: ids, lockedIds: locked });
      gate.setAttribute('data-ready', '1');
    }
  }

  /* ---------------- 진짜 체감가 판독기 ---------------- */
  // 광고의 "50% + 추가 20%"는 더해서 70%처럼 보이지만 한 번씩 차례로 적용하면 60%이고,
  // 쿠폰과 카드에 최대 한도가 걸리면 35%가 5%로 줄어듭니다.
  // 한도를 차례로 적용하고 배송비와 적립까지 반영해 통장에서 나가는 돈으로 다시 계산합니다.
  var BAIT_FALLBACK = [
    {
      label: '중복 할인 착시', note: '50,000원, 50% + 추가 20%', price: 50000,
      couponType: 'percent', couponValue: 50, couponCap: 0,
      cardType: 'percent', cardValue: 20, cardCap: 0, point: 0, ship: 0
    },
    {
      label: '최대 한도 제한 착시', note: '39,900원, 쿠폰 최대 3,000원, 카드 최대 2,000원, 배송비 3,000원', price: 39900,
      couponType: 'percent', couponValue: 20, couponCap: 3000,
      cardType: 'percent', cardValue: 15, cardCap: 2000, point: 0, ship: 3000
    }
  ];

  var BAIT_SAY = {
    cap: { tone: 'bad', badge: '한도 걸림 낚시 주의' },
    over: { tone: 'bad', badge: '배송비로 더 비쌈' },
    point: { tone: 'mid', badge: '체감가 착시 주의' },
    ship: { tone: 'mid', badge: '배송비 주의' },
    good: { tone: 'good', badge: '진짜 꿀딜' },
    zero: { tone: 'mid', badge: '할인 없음' },
    mid: { tone: 'mid', badge: '평타 할인' }
  };

  function baitPct(n) {
    var r = Math.round(n * 10) / 10;
    return r.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '%';
  }

  function ppText(n) {
    var r = Math.round(n * 10) / 10;
    return r.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '%p';
  }

  // 할인 하나를 적용합니다. cap 이 0이면 한도 없음입니다.
  function baitCut(base, type, value, cap) {
    var v = Math.max(0, Number(value) || 0);
    var raw = type === 'amount' ? v : base * v / 100;
    var amount = raw;
    var capped = false;
    if (cap > 0 && raw > cap) { amount = cap; capped = true; }
    if (amount > base) amount = base;
    return { amount: amount, capped: capped };
  }

  function computeBait(m) {
    var price = Math.max(0, Number(m.price) || 0);
    var ship = Math.max(0, Number(m.ship) || 0);
    var point = Math.max(0, Number(m.point) || 0);
    var couponCap = Math.max(0, Number(m.couponCap) || 0);
    var cardCap = Math.max(0, Number(m.cardCap) || 0);

    var coupon = baitCut(price, m.couponType, m.couponValue, couponCap);
    // 카드 할인은 쿠폰을 뺀 금액에 적용합니다
    var card = baitCut(Math.max(0, price - coupon.amount), m.cardType, m.cardValue, cardCap);

    var pay = Math.max(0, price - coupon.amount - card.amount) + ship;
    var net = Math.max(0, pay - point);

    function adPart(type, value) {
      var v = Math.max(0, Number(value) || 0);
      return type === 'amount' ? (price > 0 ? v / price * 100 : 0) : v;
    }
    var adRate = adPart(m.couponType, m.couponValue) + adPart(m.cardType, m.cardValue);
    var cashRate = price > 0 ? (price - pay) / price * 100 : 0;
    var realRate = price > 0 ? (price - net) / price * 100 : 0;

    return {
      price: price, ship: ship, point: point,
      couponCap: couponCap, cardCap: cardCap,
      coupon: coupon, card: card,
      pay: pay, net: net,
      adRate: adRate, cashRate: cashRate, realRate: realRate
    };
  }

  // 광고보다 실제가 얼마나 줄었는지로 낚시 종류를 고릅니다
  function judgeBait(r) {
    if ((r.coupon.capped || r.card.capped) && r.adRate - r.cashRate >= 3) return 'cap';
    if (r.pay > r.price) return 'over';
    if (r.point > 0 && r.realRate >= 25 && r.cashRate < 25) return 'point';
    if (r.ship > 0 && r.adRate - r.cashRate >= 10) return 'ship';
    if (r.realRate >= 25) return 'good';
    if (r.realRate <= 0) return 'zero';
    return 'mid';
  }

  var baitSeq = 0;

  function buildBait(host, opts) {
    opts = opts || {};
    var cfg = state.data.bait || {};
    var gate = !!opts.gate;
    var uid = 'bait' + (++baitSeq);
    var presets = (gate ? cfg.gate : cfg.board) || (gate ? BAIT_FALLBACK : []);

    var model = {
      price: 0,
      couponType: 'percent', couponValue: 0, couponCap: 0,
      cardType: 'percent', cardValue: 0, cardCap: 0,
      point: 0, ship: 0
    };

    if (gate) {
      var gk = host.querySelector('.reader-kicker');
      var gt = host.querySelector('.reader-title');
      var gl = host.querySelector('.bait-lead');
      if (gk) gk.textContent = cfg.gateKicker || '미리 써보기 (낚시 2건)';
      if (gt) gt.textContent = cfg.gateTitle || '진짜 체감가 판독기';
      if (gl) {
        gl.textContent = cfg.gateLead || '';
        gl.hidden = !cfg.gateLead;
      }
    } else {
      if ($('baitKicker')) $('baitKicker').textContent = cfg.kicker || '결제 전 확인';
      if ($('baitTitle')) $('baitTitle').textContent = cfg.title || '진짜 체감가 판독기';
      if ($('baitNote')) $('baitNote').textContent = cfg.note || '';
    }

    /* 결과 카드 */
    var result = makeEl('div', 'bait-result');
    result.setAttribute('aria-live', 'polite');
    var idle = makeEl('p', 'reader-idle', gate
      ? '예시를 누르면 바로 계산합니다.'
      : '판매가와 할인 조건을 넣으면 통장에서 빠지는 돈으로 다시 계산합니다.');

    var out = makeEl('div', 'bait-out');
    out.hidden = true;

    var head = makeEl('div', 'bait-head');
    var badge = makeEl('span', 'bait-badge');
    head.appendChild(badge);

    function numCell(capText) {
      var box = makeEl('div', 'bn');
      var c = makeEl('span', 'bn-cap', capText);
      var v = makeEl('strong', 'bn-val');
      box.appendChild(c);
      box.appendChild(v);
      return { box: box, val: v };
    }
    var payCell = numCell('통장 출금액');
    var netCell = numCell('적립 뺀 체감가');
    var rateCell = numCell('실제 할인율');

    var nums = makeEl('div', 'bait-nums');
    nums.appendChild(payCell.box);
    nums.appendChild(netCell.box);
    nums.appendChild(rateCell.box);

    var cmp = makeEl('p', 'bait-cmp');
    var flags = makeEl('div', 'bait-flags');
    var note = makeEl('p', 'bait-note');

    out.appendChild(head);
    out.appendChild(nums);
    out.appendChild(cmp);
    out.appendChild(flags);
    out.appendChild(note);
    result.appendChild(idle);
    result.appendChild(out);

    function paint() {
      var r = computeBait(model);
      if (!r.price) {
        idle.hidden = false;
        out.hidden = true;
        return;
      }
      idle.hidden = true;
      out.hidden = false;

      var key = judgeBait(r);
      var say = BAIT_SAY[key] || BAIT_SAY.mid;
      out.setAttribute('data-tone', say.tone);
      badge.textContent = say.badge;

      payCell.val.textContent = wonText(r.pay);
      netCell.val.textContent = wonText(r.net);
      rateCell.val.textContent = baitPct(r.realRate);

      var gap = r.adRate - r.realRate;
      if (r.pay > r.price) {
        cmp.textContent = '배송비까지 더하면 판매가보다 ' + wonText(r.pay - r.price) + ' 더 나갑니다.';
      } else if (r.adRate > 0) {
        cmp.textContent = r.point > 0
          ? '광고의 ' + baitPct(r.adRate) + ' 할인, 적립을 빼면 ' + baitPct(r.realRate) +
            '인데 통장에서는 ' + baitPct(r.cashRate) + '만 빠집니다.'
          : '광고의 ' + baitPct(r.adRate) + ' 할인, 통장 기준으로는 ' + baitPct(r.cashRate) + '입니다.';
      } else if (r.ship > 0) {
        cmp.textContent = '상품 할인 없이 배송비 ' + wonText(r.ship) + '만 붙은 금액입니다.';
      } else {
        cmp.textContent = '할인 조건이 없어 판매가 그대로 결제됩니다.';
      }

      var notes = {
        cap: '광고대로면 ' + wonText(r.price * r.adRate / 100) + '이 빠져야 하는데, 한도 때문에 ' +
          wonText(r.coupon.amount + r.card.amount) + '만 빠집니다.',
        over: '받는 할인보다 배송비가 커서 판매가보다 더 냅니다.',
        point: '적립 ' + wonText(r.point) + '은 결제 후에 쌓이는 돈이라 통장 출금액은 ' + wonText(r.pay) + '입니다.',
        ship: '배송비 ' + wonText(r.ship) + '이 할인을 깎아 먹었습니다.',
        good: gap >= 3
          ? '광고보다 ' + ppText(gap) + ' 낮지만 실제로 ' + baitPct(r.realRate) + ' 내려갔습니다.'
          : '한도에 걸리지 않고 실제로 ' + baitPct(r.realRate) + ' 내려갔습니다.',
        zero: '광고에 적힌 할인이 통장에서는 빠지지 않았습니다.',
        mid: '눈에 보이는 할인보다 실제로 빠지는 돈이 적습니다.'
      };
      var noteText = notes[key] || '';
      note.textContent = noteText;
      note.hidden = !noteText;

      flags.innerHTML = '';
      function flag(text) { flags.appendChild(makeEl('span', 'bait-flag', text)); }
      if (r.coupon.capped) flag('쿠폰 최대 ' + wonText(r.couponCap) + '에서 잘림');
      if (r.card.capped) flag('카드 최대 ' + wonText(r.cardCap) + '에서 잘림');
      if (r.ship > 0) flag('배송비 ' + wonText(r.ship));
      if (r.point > 0) flag('적립 ' + wonText(r.point));
      flags.hidden = flags.children.length === 0;
    }

    /* 프리셋 */
    var presetWrap = makeEl('div', 'bait-presets');
    var presetBtns = [];

    function clearPressed() {
      presetBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    }

    function moneyStr(n) {
      var v = Number(n) || 0;
      return v > 0 ? Math.round(v).toLocaleString('ko-KR') : '';
    }

    /* 입력 (게이트 안에서만) */
    var form = null;
    var priceInput = null;
    var couponParts = null;
    var cardParts = null;
    var pointInput = null;
    var shipInput = null;

    function smallField(labelText, id, ph) {
      var f = makeEl('div', 'reader-field');
      var l = makeEl('label', 'reader-label', labelText);
      l.setAttribute('for', id);
      var i = document.createElement('input');
      i.id = id;
      i.type = 'text';
      i.inputMode = 'numeric';
      i.autocomplete = 'off';
      i.placeholder = ph;
      f.appendChild(l);
      f.appendChild(i);
      return { field: f, input: i };
    }

    function discBlock(idBase, labelText, typeKey, valueKey, capKey) {
      var box = makeEl('div', 'bait-disc');
      var headEl = makeEl('div', 'bait-disc-head');
      var lab = makeEl('label', 'reader-label', labelText);
      lab.setAttribute('for', idBase + '-val');
      headEl.appendChild(lab);

      var row = makeEl('div', 'bait-disc-row');
      var selWrap = makeEl('div', 'reader-select bait-select');
      var sel = document.createElement('select');
      sel.id = idBase + '-type';
      sel.setAttribute('aria-label', labelText + ' 단위');
      [['percent', '%'], ['amount', '원']].forEach(function (o) {
        var op = document.createElement('option');
        op.value = o[0];
        op.textContent = o[1];
        sel.appendChild(op);
      });
      selWrap.appendChild(sel);

      var val = document.createElement('input');
      val.id = idBase + '-val';
      val.type = 'text';
      val.inputMode = 'decimal';
      val.autocomplete = 'off';
      val.placeholder = '예: 20';

      var cap = document.createElement('input');
      cap.id = idBase + '-cap';
      cap.type = 'text';
      cap.inputMode = 'numeric';
      cap.autocomplete = 'off';
      cap.placeholder = '한도 없음';
      cap.setAttribute('aria-label', labelText + ' 최대 한도 (원)');

      row.appendChild(selWrap);
      row.appendChild(val);
      row.appendChild(cap);
      box.appendChild(headEl);
      box.appendChild(row);

      sel.addEventListener('change', function () {
        // 단위를 바꾸면 앞서 넣은 숫자는 다른 뜻이 되므로 비웁니다
        var next = sel.value === 'amount' ? 'amount' : 'percent';
        if (next !== model[typeKey]) {
          model[typeKey] = next;
          model[valueKey] = 0;
          val.value = '';
        }
        val.placeholder = next === 'amount' ? '예: 3,000' : '예: 20';
        clearPressed();
        paint();
      });
      val.addEventListener('input', function () {
        model[valueKey] = readNumber(val.value, true);
        clearPressed();
        paint();
      });
      cap.addEventListener('input', function () {
        model[capKey] = readNumber(cap.value, false);
        clearPressed();
        paint();
      });

      return { box: box, sel: sel, val: val, cap: cap };
    }

    function discValue(v, type) {
      var n = Number(v) || 0;
      if (!n) return '';
      return type === 'amount' ? Math.round(n).toLocaleString('ko-KR') : String(n);
    }

    function syncForm() {
      priceInput.value = moneyStr(model.price);

      couponParts.sel.value = model.couponType;
      couponParts.val.value = discValue(model.couponValue, model.couponType);
      couponParts.val.placeholder = model.couponType === 'amount' ? '예: 3,000' : '예: 20';
      couponParts.cap.value = moneyStr(model.couponCap);

      cardParts.sel.value = model.cardType;
      cardParts.val.value = discValue(model.cardValue, model.cardType);
      cardParts.val.placeholder = model.cardType === 'amount' ? '예: 3,000' : '예: 15';
      cardParts.cap.value = moneyStr(model.cardCap);

      pointInput.value = moneyStr(model.point);
      shipInput.value = moneyStr(model.ship);
    }

    function applyPreset(p, btn) {
      model.price = Number(p.price) || 0;
      model.couponType = p.couponType === 'amount' ? 'amount' : 'percent';
      model.couponValue = Number(p.couponValue) || 0;
      model.couponCap = Number(p.couponCap) || 0;
      model.cardType = p.cardType === 'amount' ? 'amount' : 'percent';
      model.cardValue = Number(p.cardValue) || 0;
      model.cardCap = Number(p.cardCap) || 0;
      model.point = Number(p.point) || 0;
      model.ship = Number(p.ship) || 0;
      if (form) syncForm();
      presetBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      paint();
    }

    presets.forEach(function (p) {
      var b = makeEl('button', 'bait-preset');
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(makeEl('strong', null, p.label));
      if (p.note) b.appendChild(makeEl('span', null, p.note));
      b.addEventListener('click', function () { applyPreset(p, b); });
      presetWrap.appendChild(b);
      presetBtns.push(b);
    });

    if (!gate) {
      form = makeEl('div', 'bait-form');

      var priceField = makeEl('div', 'reader-field');
      var priceLabel = makeEl('label', 'reader-label', '판매가 (원)');
      priceLabel.setAttribute('for', uid + '-price');
      priceInput = document.createElement('input');
      priceInput.id = uid + '-price';
      priceInput.type = 'text';
      priceInput.inputMode = 'numeric';
      priceInput.autocomplete = 'off';
      priceInput.placeholder = '예: 39,900';
      priceField.appendChild(priceLabel);
      priceField.appendChild(priceInput);
      priceInput.addEventListener('input', function () {
        model.price = readNumber(priceInput.value, false);
        clearPressed();
        paint();
      });

      couponParts = discBlock(uid + '-coupon', '쿠폰 할인', 'couponType', 'couponValue', 'couponCap');
      cardParts = discBlock(uid + '-card', '카드와 페이 할인', 'cardType', 'cardValue', 'cardCap');

      var pair = makeEl('div', 'reader-pair');
      var pointF = smallField('포인트 적립 (원)', uid + '-point', '예: 5,000');
      var shipF = smallField('배송비 (원)', uid + '-ship', '예: 3,000');
      pointInput = pointF.input;
      shipInput = shipF.input;
      pointInput.addEventListener('input', function () {
        model.point = readNumber(pointInput.value, false);
        clearPressed();
        paint();
      });
      shipInput.addEventListener('input', function () {
        model.ship = readNumber(shipInput.value, false);
        clearPressed();
        paint();
      });
      pair.appendChild(pointF.field);
      pair.appendChild(shipF.field);

      form.appendChild(priceField);
      form.appendChild(couponParts.box);
      form.appendChild(cardParts.box);
      form.appendChild(pair);
    }

    if (gate) {
      host.appendChild(presetWrap);
      host.appendChild(result);

      var lock = makeEl('div', 'bait-lock');
      var lockText = makeEl('p', 'bait-lock-text', cfg.gateLock || '내 장바구니도 계산하려면 비밀번호가 필요합니다');
      var lockRow = makeEl('div', 'bait-lock-row');
      var lockBtn = makeEl('button', 'btn btn-plain', '비밀번호 입력');
      lockBtn.type = 'button';
      lockBtn.addEventListener('click', focusPassInput);
      lockRow.appendChild(lockBtn);
      lock.appendChild(lockText);
      lock.appendChild(lockRow);
      host.appendChild(lock);
    } else {
      if (presets.length) {
        var quick = makeEl('div', 'bait-quick');
        quick.appendChild(makeEl('p', 'bait-hint', '빠른 예시로 먼저 계산해 보세요'));
        quick.appendChild(presetWrap);
        host.appendChild(quick);
      }
      host.appendChild(form);
      host.appendChild(result);
      host.appendChild(makeEl('p', 'bait-hint', '최대 한도는 비워 두면 제한 없이 계산합니다.'));
    }

    if (gate && presets.length) applyPreset(presets[0], presetBtns[0]);
    else paint();
  }

  function initBait() {
    var board = $('baitBoard');
    if (board && !board.getAttribute('data-ready')) {
      buildBait(board, {});
      board.setAttribute('data-ready', '1');
    }
    var gate = $('baitGate');
    if (gate && !gate.getAttribute('data-ready')) {
      buildBait(gate, { gate: true });
      gate.setAttribute('data-ready', '1');
    }
  }

  /* ---------------- 세일 타이밍 신호등 ---------------- */
  function todayKst() {
    var now = new Date();
    var out = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(now);
      parts.forEach(function (p) {
        if (p.type === 'year') out.y = Number(p.value);
        if (p.type === 'month') out.m = Number(p.value);
        if (p.type === 'day') out.d = Number(p.value);
      });
    } catch (e) { /* 시간대를 못 읽는 기기는 기기 날짜를 씁니다 */ }
    return out;
  }

  function dayNum(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
  function isoDayNum(s) { var p = String(s).split('-'); return dayNum(Number(p[0]), Number(p[1]), Number(p[2])); }

  function dayLabel(n) {
    var dt = new Date(n * 86400000);
    return (dt.getUTCMonth() + 1) + '.' + dt.getUTCDate();
  }

  function monthSeq(y, m, back, fwd) {
    var base = y * 12 + (m - 1) - back;
    var out = [];
    for (var i = 0; i <= back + fwd; i++) {
      var t = base + i;
      out.push({ y: Math.floor(t / 12), m: (t % 12) + 1 });
    }
    return out;
  }

  /* 오늘 기준으로 몰마다 신호를 계산합니다. 세일 날짜는 전부 data.json 에서 옵니다. */
  function computeSignals(cfg) {
    var soonDays = Number(cfg.soonDays) || 5;
    var today = todayKst();
    var t = dayNum(today.y, today.m, today.d);
    var months = monthSeq(today.y, today.m, 1, 13);

    var rows = (cfg.items || []).map(function (item) {
      if (item.daily && item.daily.label) {
        return {
          name: item.name, tone: 'amber', pill: '상시', rank: 2, due: 0,
          sub: (item.daily.when ? item.daily.when + ' ' : '') + item.daily.label + ', ' + item.tag
        };
      }

      var exacts = (item.dates || []).map(function (w) {
        return { label: w.label, start: isoDayNum(w.from), end: isoDayNum(w.to) };
      });

      var recurring = [];
      (item.windows || []).forEach(function (w) {
        months.forEach(function (mm) {
          if (w.months && w.months.indexOf(mm.m) === -1) return;
          recurring.push({
            label: w.label,
            start: dayNum(mm.y, mm.m, w.from),
            end: dayNum(mm.y, mm.m, w.to)
          });
        });
      });

      // 이미 정확한 날짜가 있는 달은 정기 일정을 버립니다
      var list = exacts.concat(recurring.filter(function (r) {
        return !exacts.some(function (x) { return r.start <= x.end && x.start <= r.end; });
      })).filter(function (w) { return w.end >= t; });

      var active = list.filter(function (w) { return w.start <= t; })
        .sort(function (a, b) { return b.end - a.end; })[0];
      if (active) {
        var left = active.end - t;
        return {
          name: item.name, tone: 'green', pill: left === 0 ? '오늘' : 'D-' + left,
          rank: 1, due: left,
          sub: active.label + (left === 0 ? ' 마지막 날' : ' 진행 중') + ', ' + item.tag
        };
      }

      var next = list.filter(function (w) { return w.start > t; })
        .sort(function (a, b) { return a.start - b.start; })[0];
      if (next) {
        var gap = next.start - t;
        if (gap <= soonDays) {
          return {
            name: item.name, tone: 'red', pill: 'D-' + gap, rank: 0, due: gap,
            sub: next.label + ' 시작, ' + item.tag
          };
        }
        return {
          name: item.name, tone: 'amber', pill: '상시', rank: 2, due: gap,
          sub: '다음 세일 ' + dayLabel(next.start) + ', ' + item.tag
        };
      }

      return {
        name: item.name, tone: 'amber', pill: '상시', rank: 2, due: 9999,
        sub: '가까운 세일 없음, ' + item.tag
      };
    });

    // 기다릴 곳 먼저, 그다음 마감이 급한 곳 순서
    rows.sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.due - b.due;
    });

    return { rows: rows, today: today };
  }

  function signalBadge(cfg, tone) {
    var b = cfg.badges || {};
    if (b[tone]) return b[tone];
    return tone === 'green' ? '지금 구매' : (tone === 'red' ? '잠깐 대기' : '상시');
  }

  function signalRowHtml(cfg, r) {
    return '<div class="sig" data-tone="' + r.tone + '">' +
      '<span class="sig-dot" aria-hidden="true"></span>' +
      '<div class="sig-main">' +
        '<p class="sig-top"><span class="sig-name">' + esc(r.name) + '</span>' +
          '<span class="sig-badge">' + esc(signalBadge(cfg, r.tone)) + '</span></p>' +
        '<p class="sig-sub">' + esc(r.sub) + '</p>' +
      '</div>' +
      '<span class="sig-dday">' + esc(r.pill) + '</span>' +
      '</div>';
  }

  function renderSignals() {
    var cfg = state.data.signals;
    if (!cfg || !cfg.items) {
      if ($('signalsGate')) $('signalsGate').hidden = true;
      return;
    }

    var res = computeSignals(cfg);
    var rows = res.rows;
    var greens = rows.filter(function (r) { return r.tone === 'green'; }).length;
    var reds = rows.filter(function (r) { return r.tone === 'red'; }).length;
    var dateText = res.today.m + '.' + res.today.d;
    var note = dateText + ' 기준, ' + (reds
      ? '기다릴 곳 ' + reds + '곳'
      : (greens ? '지금 구매 ' + greens + '곳' : '급할 때만 구매'));

    var title = reds ? (cfg.titleWait || cfg.title) : cfg.title;

    $('signalsKicker').textContent = cfg.kicker;
    $('signalsTitle').textContent = title;
    $('signalsNote').textContent = note;
    $('signalsList').innerHTML = rows.map(function (r) { return signalRowHtml(cfg, r); }).join('');

    var preview = rows.slice(0, 2);
    $('signalsGateKicker').textContent = cfg.kicker;
    $('signalsGateTitle').textContent = title;
    $('signalsGateDate').textContent = note;
    $('signalsGateList').innerHTML = preview.map(function (r) { return signalRowHtml(cfg, r); }).join('');
    $('signalsGateLock').textContent = '🔒 나머지 ' + (rows.length - preview.length) + '곳 신호는 비밀번호를 넣으면 열립니다';
  }

  function focusPassInput() {
    var input = $('passInput');
    if (!input) return;
    try { input.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { input.scrollIntoView(); }
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    loadData().then(function (data) {
      state.data = data;
      renderStatic();
      renderTrust();
      renderSchedule();
      renderSignals();
      renderChips();
      renderItems();
      renderCheatsheet();
      renderHouseholdTabs();
      renderDeals();
      initReaders();
      initBait();

      if (alreadyUnlocked()) {
        unlockUI();
      } else {
        showGate();
      }

      $('gateForm').addEventListener('submit', handleSubmit);

      var topBar = $('topBar');
      function syncTopBar() {
        if (!topBar) return;
        var y = window.scrollY || window.pageYOffset || 0;
        topBar.classList.toggle('is-scrolled', y > 12);
      }
      window.addEventListener('scroll', syncTopBar, { passive: true });
      window.addEventListener('resize', syncTopBar);
      syncTopBar();
      $('lockBtn').addEventListener('click', function () {
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
        $('passInput').value = '';
        $('gateError').textContent = '';
        showGate(true);
      });
      $('searchInput').addEventListener('input', function (ev) {
        state.query = ev.target.value;
        renderItems();
      });
      $('saveImgBtn').addEventListener('click', saveImage);
      $('signalsGateUnlock').addEventListener('click', focusPassInput);
      $('toggleItemsBtn').addEventListener('click', toggleTable);
      $('imgModalClose').addEventListener('click', closeImageModal);
      $('imgModalDim').addEventListener('click', closeImageModal);
      $('imgShareBtn').addEventListener('click', shareImage);
      document.addEventListener('keydown', function (ev) {
        if ($('imgModal').hidden) return;
        if (ev.key === 'Escape') { ev.preventDefault(); closeImageModal(); }
        else if (ev.key === 'Tab') trapModalFocus(ev);
      });
      setTableOpen(false);
    }).catch(function () {
      document.body.innerHTML =
        '<div style="padding:40px 22px;font-family:sans-serif;line-height:1.7">' +
        '<h1 style="font-size:18px">보드를 불러오지 못했습니다</h1>' +
        '<p style="color:#64748B">data.json 파일을 읽을 수 없습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.</p>' +
        '</div>';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
