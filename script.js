document.addEventListener('DOMContentLoaded', () => {

    // ===============================
    // Product Carousel Logic
    // ===============================
    const carouselGrid = document.querySelector('.products-grid');
    const prevArrow = document.querySelector('.prev-arrow');
    const nextArrow = document.querySelector('.next-arrow');

    function initCarousel() {
        if (!carouselGrid || !prevArrow || !nextArrow) return;

        let currentIndex = 0;
        const cardWidth = 350; // Match CSS
        const cardGap = 30;    // Match CSS

        function updateCarousel() {
            const containerWidth = document.querySelector('.products-carousel-container').offsetWidth;
            const cardsPerView = Math.floor((containerWidth - 100) / (cardWidth + cardGap)); // Account for padding

            // If small screen, disable carousel (use wrapping)
            if (window.innerWidth <= 992) {
                carouselGrid.style.transform = 'none'; // Reset
                prevArrow.style.display = 'none';
                nextArrow.style.display = 'none';
                return;
            }

            // Desktop: enable arrows
            prevArrow.style.display = 'flex';
            nextArrow.style.display = 'flex';

            nextArrow.onclick = () => {
                const totalCards = carouselGrid.children.length;
                const maxIndex = totalCards - cardsPerView;
                currentIndex = currentIndex < maxIndex ? currentIndex + 1 : 0;
                carouselGrid.style.transform = `translateX(-${currentIndex * (cardWidth + cardGap)}px)`;
            };

            prevArrow.onclick = () => {
                const totalCards = carouselGrid.children.length;
                const maxIndex = totalCards - cardsPerView;
                currentIndex = currentIndex > 0 ? currentIndex - 1 : maxIndex;
                carouselGrid.style.transform = `translateX(-${currentIndex * (cardWidth + cardGap)}px)`;
            };
        }

        // Run on load + resize
        updateCarousel();
        window.addEventListener('resize', updateCarousel);
    }

    initCarousel();

    // ===============================
    // Testimonial Carousel Logic
    // ===============================
    const carousel = document.querySelector('.testimonial-carousel');
    const slides = document.querySelectorAll('.testimonial-slide');
    const dots = document.querySelectorAll('.testimonial-dots .dot');
    let currentSlide = 0;

    function showSlide(index) {
        carousel.style.transform = `translateX(-${index * 100}%)`;
        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === index);
        });
    }

    function nextSlide() {
        currentSlide = (currentSlide + 1) % slides.length;
        showSlide(currentSlide);
    }
    
    // Manual navigation for dots
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            currentSlide = index;
            showSlide(currentSlide);
            resetInterval();
        });
    });

    // Auto-advance carousel every 5 seconds
    let carouselInterval = setInterval(nextSlide, 5000);
    function resetInterval() {
        clearInterval(carouselInterval);
        carouselInterval = setInterval(nextSlide, 5000);
    }

    // ===============================
    // Smooth scrolling for navigation links
    // ===============================
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80, // Offset for fixed header
                    behavior: 'smooth'
                });
            }
        });
    });

    // ===============================
    // Handle Contact Form Submission
    // ===============================
    const form = document.getElementById('contactForm');
    const toast = document.getElementById('toast-message');

    function showToast(message, type) {
        toast.textContent = message;
        toast.className = `toast-message show ${type}`;
        setTimeout(() => {
            toast.classList.remove('show');
        }, 5000);
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = form.querySelector('.btn-primary');
            submitBtn.textContent = 'Sending...';
            submitBtn.disabled = true;

            const formData = new FormData(form);
            const object = Object.fromEntries(formData.entries());
            const json = JSON.stringify(object);

            try {
                const response = await fetch(form.action, {
                    method: form.method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: json
                });

                if (response.ok) {
                    showToast('Thank you! Your message has been sent.', 'success');
                    form.reset();
                } else {
                    const data = await response.json();
                    if (Object.hasOwn(data, 'errors')) {
                        showToast('Error: ' + data.errors.map(error => error.message).join(', '), 'error');
                    } else {
                        showToast('Oops! Something went wrong.', 'error');
                    }
                }
            } catch (error) {
                showToast('Network error. Please try again.', 'error');
                console.error('Form submission error:', error);
            } finally {
                submitBtn.textContent = 'Send Message';
                submitBtn.disabled = false;
            }
        });
    }

    // ===============================
    // Back to Top Button Logic
    // ===============================
    const backToTopBtn = document.getElementById('back-to-top');
    const footer = document.querySelector('.site-footer');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            backToTopBtn.classList.add('show');
        } else {
            backToTopBtn.classList.remove('show');
        }
    });

    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
});