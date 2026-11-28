/* 오리아빠의 초특가 알림방 — 전용 보드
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
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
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

  function showGate() {
    $('gate').hidden = false;
    $('board').hidden = true;
    $('lockBtn').hidden = true;
    $('passInput').focus();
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
    btn.textContent = '확인 중…';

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
      btn.textContent = '🔓 기준표 열기';
    });
  }

  /* ---------------- render ---------------- */
  function renderStatic() {
    var d = state.data;
    $('seasonTag').textContent = '시즌 ' + d.site.season;
    $('gateNotice').textContent = d.site.gateNotice;
    $('gateHint').textContent = d.site.gateHint;
    $('gateKakao').href = d.links.kakao;
    $('gateKakao').textContent = d.links.kakaoLabel;
    $('footKakao').href = d.links.kakao;
    $('footKakao').textContent = d.links.kakaoLabel;
    $('footBlog').href = d.links.blog;
    $('footBlog').textContent = '📝 ' + d.links.blogLabel;
    $('heroSub').textContent = '이 가격 이하면 사면 됩니다. 시즌 ' + d.site.season + ' · ' + d.items.length + '품목';
    $('disclaimer').textContent = d.footer.disclaimer;
    $('footBrand').textContent = d.site.title + ' · 시즌 ' + d.site.season;
    document.title = d.site.title.replace(/[🔥\s]+/g, ' ').trim() + ' · 최저가 기준표';
  }

  function renderSchedule() {
    var s = state.data.schedule;
    var box = $('sched');
    box.innerHTML = '';
    s.slots.forEach(function (slot) {
      var cls = slot.channel === '토스' ? 'toss' : (slot.channel.indexOf('쿠팡') === 0 ? 'coupang' : 'shopper');
      var row = document.createElement('div');
      row.className = 'sched-row';
      row.innerHTML =
        '<span class="t">' + slot.time + '</span>' +
        '<span class="ch ' + cls + '">' + slot.channel + '</span>' +
        '<span class="dt">' + slot.detail + '</span>';
      box.appendChild(row);
    });
    $('schedNote').textContent = s.note;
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
    var hay = [item.name, item.spec, item.refPrice, item.unitRule]
      .concat(item.examples || []).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderItems() {
    var box = $('items');
    var list = state.data.items.filter(matches);
    box.innerHTML = '';
    $('itemsEmpty').hidden = list.length > 0;
    $('itemCount').textContent = list.length + ' / ' + state.data.items.length + '품목';

    list.forEach(function (item) {
      var card = document.createElement('article');
      card.className = 'item';

      var top = document.createElement('div');
      top.className = 'item-top';
      top.innerHTML =
        '<div class="item-emoji">' + item.emoji + '</div>' +
        '<div><div class="item-name">' + item.name + '</div>' +
        '<div class="item-spec">' + item.spec + '</div></div>' +
        '<div class="item-price"><span class="val">' + item.refPrice + '</span>' +
        '<span class="cap">기준선</span></div>';
      card.appendChild(top);

      var rule = document.createElement('p');
      rule.className = 'item-rule';
      rule.textContent = '✅ ' + item.unitRule;
      card.appendChild(rule);

      if (item.examples && item.examples.length) {
        var ul = document.createElement('ul');
        ul.className = 'item-ex';
        item.examples.forEach(function (ex) {
          var li = document.createElement('li');
          li.textContent = ex;
          ul.appendChild(li);
        });
        card.appendChild(ul);
      }
      box.appendChild(card);
    });
  }

  function renderDeals() {
    var d = state.data.deals;
    var box = $('deals');
    box.innerHTML = '';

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
      var ch = deal.channel || '';
      var badgeCls = ch === '토스' ? 'toss' : (ch.indexOf('쿠팡') === 0 ? 'coupang' : 'shopper');
      a.innerHTML =
        '<div class="deal-top"><span class="badge ' + badgeCls + '">' + ch + '</span>' +
        (deal.tag ? '<span class="badge">' + deal.tag + '</span>' : '') +
        '<span class="when">' + (deal.time || '') + '</span></div>' +
        '<div class="name">' + deal.name + '</div>' +
        '<div class="price"><b>' + (deal.price || '') + '</b> ' + (deal.unit || '') + '</div>';
      box.appendChild(a);
    });
  }

  /* ---------------- canvas image ---------------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function buildImage() {
    var d = state.data;
    var W = 1080;
    var pad = 56;
    var headH = 250;
    var rowH = 132;
    var footH = 190;
    var H = headH + d.items.length * rowH + footH;
    var scale = 2; // 선명하게 저장

    var canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    var FONT = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';

    // 배경
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, W, H);

    // 헤더
    ctx.fillStyle = '#2E2620';
    ctx.fillRect(0, 0, W, headH);
    ctx.fillStyle = '#F8C56A';
    ctx.font = '700 30px ' + FONT;
    ctx.fillText('🔥 오리아빠의 초특가 알림방 · 시즌 ' + d.site.season, pad, 74);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 52px ' + FONT;
    ctx.fillText('생필품 최저가 기준표', pad, 146);
    ctx.fillStyle = '#D9CDBE';
    ctx.font = '600 27px ' + FONT;
    ctx.fillText('이 가격 이하면 사면 됩니다 · ' + d.items.length + '품목 · 기준일 ' + d.site.updated, pad, 196);

    // 품목 행
    var y = headH + 28;
    d.items.forEach(function (item) {
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, pad - 16, y, W - (pad - 16) * 2, rowH - 20, 20);
      ctx.fill();

      // 이모지 + 이름 + 규격
      ctx.font = '36px ' + FONT;
      ctx.fillStyle = '#2E2620';
      ctx.fillText(item.emoji, pad + 4, y + 58);

      ctx.font = '800 36px ' + FONT;
      ctx.fillStyle = '#2E2620';
      ctx.fillText(item.name, pad + 60, y + 50);

      ctx.font = '600 25px ' + FONT;
      ctx.fillStyle = '#9C8E80';
      ctx.fillText(item.spec, pad + 62, y + 86);

      // 기준선 + 단위 기준
      ctx.textAlign = 'right';
      ctx.font = '800 36px ' + FONT;
      ctx.fillStyle = '#C4471F';
      ctx.fillText(item.refPrice, W - pad - 4, y + 50);

      ctx.font = '700 23px ' + FONT;
      ctx.fillStyle = '#3F7A57';
      ctx.fillText(item.unitRule, W - pad - 4, y + 86);
      ctx.textAlign = 'left';

      y += rowH;
    });

    // 푸터
    var fy = headH + d.items.length * rowH + 18;
    ctx.fillStyle = '#F3ECE1';
    roundRect(ctx, pad - 16, fy, W - (pad - 16) * 2, footH - 46, 20);
    ctx.fill();

    ctx.fillStyle = '#2E2620';
    ctx.font = '800 30px ' + FONT;
    ctx.fillText('전체 기준표 · 오늘의 핫딜', pad + 4, fy + 52);
    ctx.fillStyle = '#6B5F53';
    ctx.font = '600 25px ' + FONT;
    ctx.fillText('카톡방 ' + d.links.kakao, pad + 4, fy + 92);
    ctx.fillText('블로그 ' + d.links.blog, pad + 4, fy + 128);

    return canvas;
  }

  function saveImage() {
    var d = state.data;
    try {
      var canvas = buildImage();
      var url = canvas.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = '오리아빠_생필품_기준가표_시즌' + d.site.season + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('기준표 이미지를 저장했습니다');
    } catch (e) {
      toast('이미지를 만들지 못했습니다. 브라우저를 최신으로 업데이트해 주세요.');
    }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    loadData().then(function (data) {
      state.data = data;
      renderStatic();
      renderSchedule();
      renderChips();
      renderItems();
      renderDeals();

      if (alreadyUnlocked()) {
        unlockUI();
      } else {
        showGate();
      }

      $('gateForm').addEventListener('submit', handleSubmit);
      $('lockBtn').addEventListener('click', function () {
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
        $('passInput').value = '';
        $('gateError').textContent = '';
        showGate();
      });
      $('searchInput').addEventListener('input', function (ev) {
        state.query = ev.target.value;
        renderItems();
      });
      $('saveImgBtn').addEventListener('click', saveImage);
    }).catch(function () {
      document.body.innerHTML =
        '<div style="padding:40px 20px;font-family:sans-serif;line-height:1.7">' +
        '<h1 style="font-size:18px">보드를 불러오지 못했습니다</h1>' +
        '<p style="color:#6B5F53">data.json 파일을 읽을 수 없습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.</p>' +
        '</div>';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
