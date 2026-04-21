document.addEventListener('DOMContentLoaded', function () {
    var currentPath = window.location.pathname;
    document.querySelectorAll('.nav-item a').forEach(function (link) {
        if (link.getAttribute('href') === currentPath) {
            link.closest('.nav-item').classList.add('is-active');
        }
    });
});
