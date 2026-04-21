document.addEventListener('DOMContentLoaded', function () {
    var currentPath = window.location.pathname;
    document.querySelectorAll('.nav-item a').forEach(function (link) {
        if (link.getAttribute('href') === currentPath) {
            link.closest('.nav-item').classList.add('is-active');
        }
    });

    initHeroCarousel();
});

function initHeroCarousel() {
    var carousel = document.getElementById('heroCarousel');
    if (!carousel) return;

    var track  = document.getElementById('heroCarouselTrack');
    var slides = track.querySelectorAll('.hero-carousel-slide');
    var dots   = document.querySelectorAll('.hero-dot');
    var btnPrev  = document.getElementById('heroPrev');
    var btnNext  = document.getElementById('heroNext');
    var btnPause = document.getElementById('heroPause');

    if (!slides.length) return;

    var current  = 0;
    var total    = slides.length;
    var paused   = false;
    var interval = null;
    var DELAY    = 4000;

    function goTo(index) {
        current = (index + total) % total;
        track.style.transform = 'translateX(-' + (current * 100) + '%)';
        dots.forEach(function (dot, i) {
            dot.classList.toggle('is-active', i === current);
        });
    }

    function startAuto() {
        clearInterval(interval);
        interval = setInterval(function () {
            if (!paused) goTo(current + 1);
        }, DELAY);
    }

    btnPrev.addEventListener('click', function () {
        goTo(current - 1);
    });

    btnNext.addEventListener('click', function () {
        goTo(current + 1);
    });

    btnPause.addEventListener('click', function () {
        paused = !paused;
        btnPause.querySelector('.icon-pause').style.display = paused ? 'none' : '';
        btnPause.querySelector('.icon-play').style.display  = paused ? '' : 'none';
    });

    dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
            goTo(parseInt(this.dataset.index, 10));
        });
    });

    goTo(0);
    startAuto();
}
