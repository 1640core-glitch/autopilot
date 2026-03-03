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
});