document.addEventListener('DOMContentLoaded', () => {

    // ===============================
    // Shared Toast Message Function
    // ===============================
    const toast = document.getElementById('toast-message');

    function showToast(message, type) {
        toast.textContent = message;
        toast.className = `toast-message show ${type}`;
        setTimeout(() => {
            toast.classList.remove('show');
        }, 5000);
    }

    // ===============================
    // DYNAMIC PRODUCT LOADING & CAROUSEL
    // ===============================
    const carouselGrid = document.querySelector('.products-grid');
    const prevArrow = document.querySelector('.prev-arrow');
    const nextArrow = document.querySelector('.next-arrow');

    // Helper function to dynamically generate HTML for one product card
    function createProductCardHTML(product) {
        // FIXED: Using snake_case (image_url, badge_icon) to match PostgreSQL column names
        return `
            <div class="product-card" data-product-id="${product.id}">
                <div class="product-image-container">
                    <img src="${product.image_url}" alt="${product.name}" class="product-image">
                </div>
                <div class="product-info">
                    <h3 class="product-name">
                        ${product.name} 
                        <i class="${product.badge_icon} product-badge"></i>
                    </h3>
                    <p class="product-description">${product.description}</p>
                    <a href="${product.learn_more_url}" class="btn btn-tertiary" target="_blank" rel="noopener noreferrer">Learn More</a>
                </div>
            </div>
        `;
    }

    async function loadProducts() {
        const loadingMessage = carouselGrid.querySelector('.loading-message');
        if (loadingMessage) loadingMessage.textContent = 'Loading products...';

        try {
            const response = await fetch('/api/products');
            if (!response.ok) throw new Error('Failed to fetch products');

            const products = await response.json();
            carouselGrid.innerHTML = ''; // Clear loading state

            products.forEach(product => {
                carouselGrid.insertAdjacentHTML('beforeend', createProductCardHTML(product));
            });

            initCarousel();

        } catch (error) {
            console.log("Error loading products:", error);
            carouselGrid.innerHTML = '<p class="text-center" style="padding: 50px; color: var(--color-error);">Error: Could not load products. Please check the server connection and database paths.</p>';
        }
    }


    function initCarousel() {
        if (!carouselGrid || !prevArrow || !nextArrow) return;

        let currentIndex = 0;
        const cardWidth = 350; // Match CSS
        const cardGap = 30;    // Match CSS

        function updateCarousel() {
            if (carouselGrid.children.length === 0 || carouselGrid.children[0].classList.contains('text-center')) return;

            const containerWidth = document.querySelector('.products-carousel-container').offsetWidth;
            const cardsPerView = Math.floor((containerWidth - 100) / (cardWidth + cardGap));

            if (window.innerWidth <= 992) {
                carouselGrid.style.transform = 'none';
                prevArrow.style.display = 'none';
                nextArrow.style.display = 'none';
                return;
            }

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

            carouselGrid.style.transform = `translateX(-${currentIndex * (cardWidth + cardGap)}px)`;
        }

        updateCarousel();
        window.addEventListener('resize', updateCarousel);
    }

    // ===============================
    // DYNAMIC TESTIMONIAL CAROUSEL
    // ===============================

    function createTestimonialSlideHTML(testimonial) {
        return `
            <div class="testimonial-slide">
                <p class="testimonial-quote">${testimonial.quote}</p>
                <span class="testimonial-author">— ${testimonial.author}</span>
            </div>
        `;
    }

    async function loadTestimonials() {
        const carouselContainer = document.querySelector('.testimonial-carousel');
        const dotsContainer = document.querySelector('.testimonial-dots');

        carouselContainer.innerHTML = '<p class="text-center" style="padding: 30px;">Loading testimonials...</p>';

        try {
            const response = await fetch('/api/testimonials');
            if (!response.ok) throw new Error('Failed to fetch testimonials');

            const testimonials = await response.json();
            carouselContainer.innerHTML = '';
            dotsContainer.innerHTML = '';

            if (testimonials.length === 0) {
                carouselContainer.innerHTML = '<p class="text-center" style="padding: 30px;">No testimonials available.</p>';
                return;
            }

            testimonials.forEach((testimonial, index) => {
                carouselContainer.insertAdjacentHTML('beforeend', createTestimonialSlideHTML(testimonial));
                dotsContainer.insertAdjacentHTML('beforeend', `<span class="dot ${index === 0 ? 'active' : ''}"></span>`);
            });

            initTestimonialCarousel();

        } catch (error) {
            console.log("Error loading testimonials:", error);
            carouselContainer.innerHTML = '<p class="text-center" style="padding: 30px; color: var(--color-error);">Failed to load reviews.</p>';
        }
    }

    function initTestimonialCarousel() {
        const carousel = document.querySelector('.testimonial-carousel');
        const slides = document.querySelectorAll('.testimonial-slide');
        const dots = document.querySelectorAll('.testimonial-dots .dot');
        let currentSlide = 0;

        if (slides.length === 0) return;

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

        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                currentSlide = index;
                showSlide(currentSlide);
                resetInterval();
            });
        });

        let carouselInterval = setInterval(nextSlide, 5000);
        function resetInterval() {
            clearInterval(carouselInterval);
            carouselInterval = setInterval(nextSlide, 5000);
        }

        showSlide(0);
    }


    // ===============================
    // Smooth scrolling & Back to Top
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

    const backToTopBtn = document.getElementById('back-to-top');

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


    // ===============================
    // Handle Contact Form Submission
    // ===============================
    const form = document.getElementById('contactForm');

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
                // Note: action is set to http://localhost:3000/api/contact in index.html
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
    // REAL-TIME NOTIFICATION SETUP (For Admin/Testing)
    // ===============================

    // Connect to the Socket.IO server
    const socket = io();

    socket.on('connect', () => {
        console.log('Real-Time Socket Connected.');
    });

    // Listen for the 'newContact' event from the server
    socket.on('newContact', (data) => {
        // This is the real-time push notification!
        const notificationMessage = `*** NEW LEAD ***\nName: ${data.name}\nEmail: ${data.email}\nID: ${data.id}`;

        // Use the browser console to display the notification for the admin/tester
        console.log(`%c${notificationMessage}`, 'color: #D9B310; background: #0B3C5D; padding: 10px; border-radius: 5px;');

        // Show a temporary toast on the current page for testing visibility
        showToast(`New Lead: ${data.name} submitted a form! (Check console)`, 'success');
    });

    // 💡 NEW: Listen for dynamic testimonial updates (approve/unapprove/delete)
    socket.on('testimonialsUpdated', (data) => {
        console.log(`%cTestimonials updated! Status of ID ${data.id} changed. Reloading reviews.`, 'color: #D9B310; background: #0B3C5D; padding: 10px; border-radius: 5px;');

        showToast('Reviews have been updated!', 'success');

        // CRITICAL: Call the function that reloads the testimonials from the API.
        loadTestimonials();
    });


    socket.on('disconnect', () => {
        console.log('Real-Time Socket Disconnected.');
    });


    // KICK OFF DYNAMIC LOADING
    loadProducts();
    loadTestimonials();
    // ===============================
    // 🤖 AI CHATBOT LOGIC
    // ===============================
    const chatToggle = document.getElementById('chat-toggle');
    const chatWindow = document.getElementById('chat-window');
    const closeChat = document.getElementById('close-chat');
    const chatInput = document.getElementById('chat-input');
    const sendChat = document.getElementById('send-chat');
    const chatMessages = document.getElementById('chat-messages');

    if (chatToggle) {
        // Generate a random session ID for context-aware AI
        const chatSessionId = 'session_' + Math.random().toString(36).substr(2, 9);
        chatToggle.addEventListener('click', () => {
            chatWindow.classList.toggle('open');
            if (chatWindow.classList.contains('open')) {
                chatInput.focus();
            }
        });

        closeChat.addEventListener('click', () => {
            chatWindow.classList.remove('open');
        });

        async function sendMessage(text) {
            if (!text.trim()) return;

            // Add user message
            const userDiv = document.createElement('div');
            userDiv.className = 'message user-message';
            userDiv.textContent = text;
            chatMessages.appendChild(userDiv);
            chatInput.value = '';
            chatMessages.scrollTop = chatMessages.scrollHeight;

            // Show typing indicator
            const typingDiv = document.createElement('div');
            typingDiv.className = 'message bot-message';
            typingDiv.textContent = '...';
            chatMessages.appendChild(typingDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;

            try {
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        message: text,
                        sessionId: chatSessionId
                    })
                });
                const data = await response.json();

                chatMessages.removeChild(typingDiv);

                const botDiv = document.createElement('div');
                botDiv.className = 'message bot-message';
                botDiv.textContent = data.reply;
                chatMessages.appendChild(botDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;
            } catch (error) {
                if (chatMessages.contains(typingDiv)) chatMessages.removeChild(typingDiv);
                showToast('Chat error. Please try again.', 'error');
            }
        }

        sendChat.addEventListener('click', () => sendMessage(chatInput.value));
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage(chatInput.value);
        });

        // Delegate "Learn More" clicks to the chatbot
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-tertiary') && e.target.closest('.product-card')) {
                e.preventDefault();
                const productName = e.target.closest('.product-card').querySelector('.product-name').textContent.trim();

                chatWindow.classList.add('open');
                sendMessage(`Tell me more about ${productName}`);
            }
        });
    }

    // KICK OFF DYNAMIC LOADING
    loadProducts();
    loadTestimonials();
});
