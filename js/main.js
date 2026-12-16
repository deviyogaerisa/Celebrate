(function () {
  /* HP portrait: tampilkan kanvas desktop 1280x720 persis, diperkecil agar pas dengan lebar layar */
  var DW = 1280, DH = 720;
  var onLayout = null;
  function fitStage() {
    var app = document.getElementById('app');
    var bd = document.body;
    var vv = window.visualViewport;
    var vw = Math.round((vv && vv.width) || window.innerWidth || document.documentElement.clientWidth);
    var vh = Math.round((vv && vv.height) || window.innerHeight || document.documentElement.clientHeight);
    var portrait = vh > vw;
    var mob = portrait && bd.classList.contains('is-isi'); // halaman isi di HP berdiri: tata letak khusus HP
    var fit = portrait && !mob;                            // loading + cover: kanvas desktop diperkecil
    bd.classList.toggle('mob', mob);
    bd.classList.toggle('fit', fit);
    if (fit) {
      var sc = vw / DW;
      app.style.width = DW + 'px'; app.style.height = DH + 'px';
      app.style.transform = 'scale(' + sc + ')';
      app.style.top = Math.max(0, (vh - DH * sc) / 2) + 'px';
    } else {
      app.removeAttribute('style');
    }
    if (onLayout) onLayout(mob);
  }
  fitStage();
  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', function(){ setTimeout(fitStage, 250); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitStage);

  var body = document.body;
  var loaderVideo = document.getElementById('loaderVideo');
  var hero = document.getElementById('hero');
  var isi = document.getElementById('isi');
  var open = document.getElementById('open');
  var curtain = document.getElementById('curtain');
  var bgm = document.getElementById('bgm');
  var mainVideo = document.getElementById('mainVideo');
  var shown = false;

  /* ---- 1 -> 2: video loading selesai, tampilkan foto B/W ---- */
  function showHero() {
    if (shown) return;
    shown = true;
    body.classList.remove('is-loading');
    body.classList.add('is-hero');
    hero.removeAttribute('aria-hidden');
    open.tabIndex = 0;
    try { loaderVideo.pause(); } catch (e) {}
  }
  loaderVideo.addEventListener('ended', showHero);
  loaderVideo.addEventListener('error', showHero);
  var p = loaderVideo.play();
  if (p && p.catch) p.catch(function () { setTimeout(showHero, 1500); });
  setTimeout(showHero, 9000); // pengaman

  /* ---- GSAP: tulisan di foto kiri, kartu foto kanan, lalu geser ke video ---- */
  var strip = document.getElementById('strip');
  var video2 = document.getElementById('video2');
  var qText = document.getElementById('qText');
  var qLine = document.getElementById('qLine');
  var quote = document.getElementById('quote');
  var pscroll = document.getElementById('pscroll');
  var dots = [];
  var hasGsap = typeof window.gsap !== 'undefined';
  var lines = [
    ['Not', 'just', 'another', 'year', 'older,'],
    ['but', 'another', 'opportunity'],
    ['to', 'become', 'better.']
  ];
  var CARD_OPACITY = 0.7; // foto samar, video di belakang tetap terlihat
  video2.defaultMuted = true; video2.muted = true;
  function playVideo2() {
    video2.muted = true;
    var pr = video2.play();
    if (pr && pr.catch) pr.catch(function () {});
  }

  lines.forEach(function (words) {
    var ln = document.createElement('span');
    ln.className = 'ln';
    ln.setAttribute('aria-hidden', 'true');
    words.forEach(function (word) {
      var w = document.createElement('span');
      w.className = 'w' + (word === 'better.' ? ' em' : '');
      var inner = document.createElement('span');
      inner.textContent = word;
      w.appendChild(inner);
      ln.appendChild(w);
    });
    qText.appendChild(ln);
  });
  if (hasGsap) {
    gsap.set('#qText .w > span', { yPercent: 115 });
  } else {
    document.documentElement.classList.add('no-gsap');
    quote.style.opacity = 1;
  }

  /* geser halus lewat GSAP (snap dimatikan sementara) */
  function glide(el, left, dur, done) {
    el.style.scrollSnapType = 'none'; el.style.scrollBehavior = 'auto';
    var o = { x: el.scrollLeft };
    gsap.to(o, {
      x: left, duration: dur, ease: 'power3.inOut',
      onUpdate: function () { el.scrollLeft = o.x; },
      onComplete: function () {
        el.style.scrollSnapType = ''; el.style.scrollBehavior = '';
        if (done) done();
      }
    });
  }

  /* drag dengan mouse di desktop (di HP sudah bisa swipe) */
  function dragScroll(el) {
    var down = false, sx = 0, sl = 0;
    el.dragged = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      down = true; sx = e.clientX; sl = el.scrollLeft; el.dragged = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 5 && !el.dragged) { el.dragged = true; el.style.scrollSnapType = 'none'; el.style.scrollBehavior = 'auto'; }
      if (el.dragged) el.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      if (!el.dragged) return;
      var base = el.getBoundingClientRect().left, best = 0, min = 1e9;
      Array.prototype.forEach.call(el.children, function (c) {
        var d = Math.abs(c.getBoundingClientRect().left - base);
        if (d < min) { min = d; best = el.scrollLeft + c.getBoundingClientRect().left - base; }
      });
      el.style.scrollSnapType = ''; el.style.scrollBehavior = 'smooth';
      el.scrollTo({ left: best });
      setTimeout(function () { el.style.scrollBehavior = ''; }, 600);
    });
  }
  dragScroll(strip);

  /* video kiri jalan hanya saat slide-nya terlihat + tombol play cadangan */
  var playBtn2 = document.createElement('button');
  playBtn2.type = 'button'; playBtn2.className = 'playbtn';
  playBtn2.setAttribute('aria-label', 'Putar video'); playBtn2.innerHTML = '&#9654;';
  video2.parentNode.appendChild(playBtn2);
  function syncPlayBtn2() { playBtn2.classList.toggle('show', video2Visible && video2.paused); }
  ['play', 'playing', 'pause', 'ended', 'loadeddata'].forEach(function (ev) { video2.addEventListener(ev, syncPlayBtn2); });
  playBtn2.addEventListener('click', function (e) { e.stopPropagation(); playVideo2(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        video2Visible = en.isIntersecting && phase !== 'photos';
        video2Wanted = video2Visible;
        if (video2Visible) {
          playVideo2();
          syncPlayBtn2();
          if (phase === 'intro') armNext();
        } else {
          video2.pause();
          syncPlayBtn2();
          clearTimeout(nextT); nextBtn.classList.remove('show');
        }
      });
    }, { root: strip, threshold: 0.5 }).observe(video2.parentNode);
  }
  ['canplay', 'loadeddata'].forEach(function (ev) {
    video2.addEventListener(ev, function () {
      if (video2Visible && phase !== 'photos' && video2.paused) {
        playVideo2();
        syncPlayBtn2();
      }
    });
  });

  function slideToVideo() {
    var fig = video2.parentNode;
    var target = strip.scrollLeft + fig.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    video2Wanted = phase !== 'photos';
    function arrived() {
      video2Visible = phase !== 'photos';
      video2Wanted = video2Visible;
      if (video2Visible) {
        playVideo2();
        syncPlayBtn2();
        setTimeout(function () { if (video2Visible && phase !== 'photos' && video2.paused) { playVideo2(); syncPlayBtn2(); } }, 400);
        setTimeout(function () { if (video2Visible && phase !== 'photos' && video2.paused) { playVideo2(); syncPlayBtn2(); } }, 1200);
        if (phase === 'intro') armNext();
      }
    }
    if (!hasGsap) { strip.scrollTo({ left: target }); setTimeout(arrived, 450); return; }
    glide(strip, target, 1.7, arrived);
  }

  var video2Visible = false, video2Wanted = false;

  /* ---- HP berdiri: fase 1 = foto+kutipan lalu video, fase 2 = foto, surat, video ---- */
  var phase = '', nextT = null;
  var nextBtn = document.createElement('button');
  nextBtn.type = 'button'; nextBtn.className = 'next-btn'; nextBtn.innerHTML = 'Lanjut &#8595;';
  strip.parentNode.appendChild(nextBtn);
  function applyPhase() {
    body.classList.toggle('ph-intro', phase === 'intro');
    body.classList.toggle('ph-photos', phase === 'photos');
  }
  function goPhotos() {
    clearTimeout(nextT);
    phase = 'photos'; video2Visible = false; video2Wanted = false;
    nextBtn.classList.remove('show');
    applyPhase();
    try { video2.pause(); } catch (e) {}
    syncPlayBtn2();
    startSlider();
    requestAnimationFrame(function () { if (refitLetters) refitLetters(); });
    setTimeout(function () { if (refitLetters) refitLetters(); }, 160);
  }
  var backed = false; // pengguna sengaja kembali ke kiri: jangan lanjut otomatis
  function armNext() {
    nextBtn.classList.add('show');
    clearTimeout(nextT);
    if (!backed) nextT = setTimeout(goPhotos, 12000);
  }
  /* geser ke kanan dari foto/surat/video kanan = kembali ke foto dan video kiri */
  function goIntro() {
    clearTimeout(nextT);
    backed = true; phase = 'intro';
    applyPhase();
    strip.style.scrollBehavior = 'auto';
    strip.scrollLeft = strip.scrollWidth;
    requestAnimationFrame(function () { strip.style.scrollBehavior = ''; });
    video2Visible = true; video2Wanted = true;
    playVideo2();
    syncPlayBtn2();
    nextBtn.classList.add('show');
  }
  (function () {
    var sx = 0, sy = 0, ph0 = '', v0 = false, on = false;
    document.addEventListener('touchstart', function (e) {
      if (!body.classList.contains('mob') || e.touches.length !== 1) { on = false; return; }
      on = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; ph0 = phase; v0 = video2Visible;
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!on) return; on = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (ph0 === 'photos' && phase === 'photos' && dx > 0) goIntro();
      else if (ph0 === 'intro' && phase === 'intro' && v0 && dx < 0) goPhotos();
    }, { passive: true });
  })();
  nextBtn.addEventListener('click', goPhotos);
  onLayout = function (mob) {
    if (!body.classList.contains('is-isi')) return;
    if (mob) {
      if (!phase) phase = sliderOn ? 'photos' : 'intro';
    } else {
      phase = ''; clearTimeout(nextT); nextBtn.classList.remove('show');
      startSlider();
    }
    applyPhase();
  };

  var introRan = false;
  function runIntro() {
    if (introRan) return;
    introRan = true;
    if (!hasGsap) { setTimeout(slideToVideo, 5000); return; }
    var tl = gsap.timeline({
      delay: 0.6,
      onComplete: function () { gsap.delayedCall(2.2, slideToVideo); }
    });
    tl.to(quote, { opacity: 1, duration: 1.1, ease: 'power2.out' }, 0)
      .to(qLine, { scaleX: 1, duration: 0.9, ease: 'power3.inOut' }, 0.2)
      .to('#qText .w > span', { yPercent: 0, duration: 1.15, stagger: 0.09, ease: 'power4.out' }, 0.8)
      .fromTo('#qText .w.em > span', { opacity: 0.6 }, { opacity: 1, duration: 0.8, ease: 'power2.out' }, 2.4);
  }

  /* ---- foto kanan: satu foto/video per layar, geser otomatis atau manual ---- */
  var sliderOn = false, refitLetters = null;
  function startSlider() {
    if (sliderOn) return;
    sliderOn = true;
    var slides = pscroll.querySelectorAll('.pslide');
    var N = slides.length;
    /* salinan foto 1 di bawah video: geser ke bawah dari video = kembali ke foto 1 (lompat tanpa terlihat) */
    var wrap = slides[0].cloneNode(true);
    wrap.classList.add('wrap'); wrap.setAttribute('aria-hidden', 'true');
    var wimg = wrap.querySelector('img'); if (wimg) wimg.removeAttribute('loading');
    pscroll.appendChild(wrap);
    var cur = -1, settleT = null, raf = 0, timer = null, AUTO_MS = 3500, IDLE_MS = 6000;
    var dotsBox = document.getElementById('pdots');
    dotsBox.innerHTML = '';
    for (var k = 0; k < N; k++) dotsBox.appendChild(document.createElement('i'));
    dots = dotsBox.querySelectorAll('i');
    var letters = [];
    Array.prototype.forEach.call(slides, function (sl, k) {
      if (!sl.classList.contains('letter')) return;
      var box = sl.querySelector('.letter-text');
      letters[k] = { box: box, els: box.querySelectorAll('p') };
      if (hasGsap) gsap.set(letters[k].els, { autoAlpha: 0, y: 14 });
    });
    function playLetter(L) {
      if (!hasGsap) return;
      gsap.fromTo(L.els, { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.55, ease: 'power3.out', overwrite: true, delay: 0.4 });
    }
    function resetLetter(L) {
      if (!hasGsap) return;
      gsap.to(L.els, { autoAlpha: 0, duration: 0.4, overwrite: true });
    }
    function activate(i) {
      if (i === cur) return;
      cur = i;
      var di = i >= N ? 0 : i;
      if (di === N - 1) playVideo();
      letters.forEach(function (L, k) {
        if (!L) return;
        if (k === i) {
          fitOneLetter(L);
          L.box.scrollTop = 0;
          playLetter(L);
        } else {
          resetLetter(L);
        }
      });
      dots.forEach(function (d, k) { d.classList.toggle('on', k === di); });
    }
    function indexNow() {
      if (!pscroll.clientHeight) return 0;
      return Math.max(0, Math.min(N, Math.round(pscroll.scrollTop / pscroll.clientHeight)));
    }
    function wrapToStart() {
      if (!pscroll.clientHeight) return;
      if (indexNow() !== N || Math.abs(pscroll.scrollTop - N * pscroll.clientHeight) > 12) return;
      pscroll.style.scrollSnapType = 'none'; pscroll.style.scrollBehavior = 'auto';
      pscroll.scrollTop = 0;
      requestAnimationFrame(function () { pscroll.style.scrollSnapType = ''; pscroll.style.scrollBehavior = ''; });
    }
    pscroll.addEventListener('scroll', function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () { activate(indexNow()); });
      clearTimeout(settleT); settleT = setTimeout(wrapToStart, 320);
    }, { passive: true });

    /* otomatis: maju satu slide tiap beberapa detik, berhenti di video (boleh digeser balik) */
    function schedule(ms) { clearTimeout(timer); timer = setTimeout(tick, ms); }
    function tick() {
      var i = indexNow();
      if (i >= N - 1) return;
      var targetTop = (i + 1) * pscroll.clientHeight;
      if (hasGsap) {
        pscroll.style.scrollSnapType = 'none'; pscroll.style.scrollBehavior = 'auto';
        var o = { y: pscroll.scrollTop };
        gsap.to(o, {
          y: targetTop, duration: 0.75, ease: 'power2.inOut',
          onUpdate: function () { pscroll.scrollTop = o.y; },
          onComplete: function () { pscroll.style.scrollSnapType = ''; pscroll.style.scrollBehavior = ''; }
        });
      } else {
        pscroll.style.scrollSnapType = 'none';
        pscroll.style.scrollBehavior = 'smooth';
        pscroll.scrollTo({ top: targetTop });
        setTimeout(function () { pscroll.style.scrollSnapType = ''; pscroll.style.scrollBehavior = ''; }, 650);
      }
      schedule(slides[i + 1] && slides[i + 1].dataset.dwell ? +slides[i + 1].dataset.dwell : AUTO_MS);
    }
    /* disentuh pengguna: jeda dulu, lanjut otomatis lagi setelah diam sebentar */
    function touched() { clearTimeout(timer); schedule(IDLE_MS); }
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) {
      pscroll.addEventListener(ev, touched, { passive: true });
    });

    /* drag vertikal dengan mouse di desktop */
    (function () {
      var down = false, sy = 0, st = 0, moved = false;
      pscroll.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse') return;
        down = true; sy = e.clientY; st = pscroll.scrollTop; moved = false;
      });
      window.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dy = e.clientY - sy;
        if (Math.abs(dy) > 5 && !moved) { moved = true; pscroll.style.scrollSnapType = 'none'; pscroll.style.scrollBehavior = 'auto'; }
        if (moved) pscroll.scrollTop = st - dy;
      });
      window.addEventListener('pointerup', function () {
        if (!down) return;
        down = false;
        if (!moved) return;
        var i = indexNow();
        pscroll.style.scrollSnapType = ''; pscroll.style.scrollBehavior = 'smooth';
        pscroll.scrollTo({ top: i * pscroll.clientHeight });
      });
    })();

    /* surat di foto no. 3: kecilkan huruf sampai muat di frame.
       dihitung ulang tiap ukuran layar berubah (toolbar Safari HP naik/turun) dan saat slide tampil,
       jadi huruf tidak melompat saat dibaca dan teks bawah tidak terpotong */
    function fitOneLetter(L) {
      if (!L) return;
      var box = L.box;
      if (pscroll.clientHeight < 100 || box.clientHeight < 60) return;
      var isMob = body.classList.contains('mob');
      var minSize = isMob ? 9.5 : 11;
      var size = isMob ? 15.5 : Math.min(16.5, Math.max(11, pscroll.clientHeight / 38));
      box.style.fontSize = size + 'px';
      while (size > minSize && box.scrollHeight > box.clientHeight + 2) {
        size -= 0.5; box.style.fontSize = size + 'px';
      }
    }
    function fitLetterNow() {
      letters.forEach(fitOneLetter);
    }
    var fitRaf = 0;
    function fitLetter() { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitLetterNow); }
    refitLetters = fitLetter;
    fitLetterNow();
    window.addEventListener('resize', fitLetter);
    window.addEventListener('orientationchange', function () { setTimeout(fitLetter, 300); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitLetter);
    if (window.ResizeObserver) new ResizeObserver(fitLetter).observe(pscroll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLetter);

    activate(0);
    schedule(2500);
  }

  /* ---- 2 -> 3: klik OPEN -> musik otomatis main, tampilkan isi ---- */
  function playVideo() {
    var v = mainVideo.play();
    if (v && v.catch) v.catch(function () {});
  }
  function unlockMedia(v, isV2) {
    try {
      v.defaultMuted = true; v.muted = true;
      var pr = v.play();
      if (pr && pr.then) {
        pr.then(function () {
          var keep = isV2 ? video2Wanted : (body.classList.contains('is-isi') && !body.classList.contains('mob'));
          if (!keep) { v.pause(); v.currentTime = 0; }
        }).catch(function () {});
      }
    } catch (e) {}
  }
  open.addEventListener('click', function (e) {
    e.preventDefault();
    // dipanggil langsung dari klik, jadi browser mengizinkan suara & video autoplay
    var a = bgm.play();
    if (a && a.catch) a.catch(function () {});
    unlockMedia(video2, true);
    unlockMedia(mainVideo, false);
    curtain.classList.add('on');
    setTimeout(function () {
      body.classList.remove('is-hero');
      body.classList.add('is-isi');
      body.style.overflow = 'hidden';
      isi.removeAttribute('aria-hidden');
      isi.scrollTop = 0;
      fitStage();
      if (!body.classList.contains('mob')) playVideo();
      runIntro();
      if (!body.classList.contains('mob')) startSlider();
      setTimeout(function () { curtain.classList.remove('on'); }, 150);
    }, 700);
  });

  /* ---- video isi selalu berulang ---- */
  mainVideo.defaultMuted = true; mainVideo.muted = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && body.classList.contains('is-isi')) {
          playVideo();
          setTimeout(function () { if (mainVideo.paused) playVideo(); }, 600);
        }
      });
    }, { root: pscroll, threshold: 0.5 }).observe(mainVideo.parentNode);
  }
  mainVideo.addEventListener('canplay', function () {
    if (body.classList.contains('is-isi') && mainVideo.parentNode.getBoundingClientRect().width && mainVideo.paused) playVideo();
  });
  mainVideo.loop = true;
  mainVideo.addEventListener('ended', function () { mainVideo.currentTime = 0; playVideo(); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && body.classList.contains('is-isi')) playVideo();
  });

  /* ---- video kanan: tombol play cadangan (iPhone Mode Daya Rendah menolak autoplay) ---- */
  var playBtn = document.createElement('button');
  playBtn.type = 'button'; playBtn.className = 'playbtn';
  playBtn.setAttribute('aria-label', 'Putar video'); playBtn.innerHTML = '&#9654;';
  mainVideo.parentNode.appendChild(playBtn);
  function syncPlayBtn() { playBtn.classList.toggle('show', mainVideo.paused); }
  ['play', 'playing', 'pause', 'ended', 'loadeddata'].forEach(function (ev) { mainVideo.addEventListener(ev, syncPlayBtn); });
  playBtn.addEventListener('click', function (e) { e.stopPropagation(); mainVideo.muted = true; playVideo(); });
  ['touchend', 'click'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      if (!body.classList.contains('is-isi')) return;
      if (mainVideo.paused) playVideo();
      if (video2Visible && phase !== 'photos' && video2.paused) { var q = video2.play(); if (q && q.catch) q.catch(function () {}); }
    }, { passive: true });
  });
  setInterval(function () { if (body.classList.contains('is-isi')) { syncPlayBtn(); syncPlayBtn2(); } }, 1500);

  /* ---- keyboard galeri ---- */
  strip.addEventListener('keydown', function (e) {
    var w = strip.clientWidth + 8;
    if (e.key === 'ArrowRight') strip.scrollBy({ left: w });
    if (e.key === 'ArrowLeft') strip.scrollBy({ left: -w });
  });
})();
