document.addEventListener('DOMContentLoaded', function() {
  var canvas = document.getElementById('bg-canvas');
  var ctx = canvas.getContext('2d');

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  var mouseX = window.innerWidth / 2;
  var mouseY = window.innerHeight / 2;
  var targetX = mouseX;
  var targetY = mouseY;

  document.addEventListener('mousemove', function(e) {
    targetX = e.clientX;
    targetY = e.clientY;
  });

  function drawBackground() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.015)';
    ctx.lineWidth = 1;
    var gridSize = 80;
    for (var x = 0; x < canvas.width; x += gridSize) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (var y = 0; y < canvas.height; y += gridSize) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    mouseX += (targetX - mouseX) * 0.05;
    mouseY += (targetY - mouseY) * 0.05;

    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.beginPath(); ctx.moveTo(mouseX - 300, mouseY - 300); ctx.lineTo(mouseX + 300, mouseY + 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mouseX + 300, mouseY - 300); ctx.lineTo(mouseX - 300, mouseY + 300); ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.moveTo(mouseX - 20, mouseY); ctx.lineTo(mouseX + 20, mouseY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mouseX, mouseY - 20); ctx.lineTo(mouseX, mouseY + 20); ctx.stroke();

    requestAnimationFrame(drawBackground);
  }
  drawBackground();

  // Hero parallax — geometric elements follow mouse
  var hero = document.querySelector('.hero');
  var geoEls = [
    { el: document.querySelector('.hero-ring--1'), speed: 0.12 },
    { el: document.querySelector('.hero-ring--2'), speed: 0.18 },
    { el: document.querySelector('.hero-ring--3'), speed: 0.28 },
    { el: document.querySelector('.hero-grid-dots'), speed: 0.08 },
    { el: document.querySelector('.hero-line--h'), speed: 0.06 },
    { el: document.querySelector('.hero-line--v'), speed: 0.06 },
    { el: document.querySelector('.hero-line--d'), speed: 0.1 },
    { el: document.querySelector('.hero-arc'), speed: 0.15 }
  ];
  var geoX = 0, geoY = 0, geoTX = 0, geoTY = 0;

  if (hero) {
    hero.addEventListener('mousemove', function(e) {
      var r = hero.getBoundingClientRect();
      geoTX = (e.clientX - r.left - r.width * 0.5) / r.width;
      geoTY = (e.clientY - r.top - r.height * 0.5) / r.height;
    });
    hero.addEventListener('mouseleave', function() {
      geoTX = 0; geoTY = 0;
    });

    var glowEl = hero.querySelector('.hero-glow');

    var prevGeoX = 0, prevGeoY = 0;
    (function geoLoop() {
      geoX += (geoTX - geoX) * 0.06;
      geoY += (geoTY - geoY) * 0.06;
      var velX = geoX - prevGeoX;
      var velY = geoY - prevGeoY;
      var velocity = Math.sqrt(velX * velX + velY * velY);
      prevGeoX = geoX; prevGeoY = geoY;

      for (var i = 0; i < geoEls.length; i++) {
        var g = geoEls[i];
        if (g.el) {
          var dx = geoX * g.speed * 800;
          var dy = geoY * g.speed * 800;
          g.el.style.translate = dx + 'px ' + dy + 'px';
        }
      }

      var glowIntensity = Math.min(velocity * 25, 0.18);
      var glowX = (0.5 + geoX * 0.5) * 100;
      var glowY = (0.5 + geoY * 0.5) * 100;
      glowEl.style.opacity = glowIntensity;
      glowEl.style.background = 'radial-gradient(circle at ' + glowX + '% ' + glowY + '%, rgba(200,220,255,0.12) 0%, transparent 50%)';

      requestAnimationFrame(geoLoop);
    })();
  }

  var heroAnims = document.querySelectorAll('.hero-anim');
  heroAnims.forEach(function(el, i) {
    setTimeout(function() {
      el.classList.add('visible');
    }, 400 + i * 200);
  });

  var reveals = document.querySelectorAll('.reveal');
  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry, i) {
      if (entry.isIntersecting) {
        setTimeout(function() {
          entry.target.classList.add('visible');
        }, i * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  reveals.forEach(function(el) { observer.observe(el); });

  window.addEventListener('scroll', function() {
    document.querySelector('nav').classList.toggle('scrolled', window.scrollY > 50);
  });

  var hamburger = document.getElementById('hamburger');
  var navLinks = document.querySelector('.nav-links');

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', function() {
      var isOpen = navLinks.classList.toggle('open');
      hamburger.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach(function(link) {
      link.addEventListener('click', function() {
        navLinks.classList.remove('open');
        hamburger.classList.remove('active');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
  }
});