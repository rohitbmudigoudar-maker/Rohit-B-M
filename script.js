// Rohit Mudigoudar Portfolio - JavaScript Logic

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // --- Dynamic Typing Effect ---
  const typingElement = document.getElementById('typedText');
  const words = [
    'Information Science Engineer',
    'Aspiring Software Engineer',
    'Java & Python Developer',
    'Web & Full-Stack Builder',
    'Relational & NoSQL Enthusiast'
  ];

  let wordIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let typingSpeed = 100;

  function typeEffect() {
    const currentWord = words[wordIndex];
    
    if (isDeleting) {
      typingElement.textContent = currentWord.substring(0, charIndex - 1);
      charIndex--;
      typingSpeed = 50;
    } else {
      typingElement.textContent = currentWord.substring(0, charIndex + 1);
      charIndex++;
      typingSpeed = 100;
    }

    if (!isDeleting && charIndex === currentWord.length) {
      // Pause at full word
      typingSpeed = 1800;
      isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      typingSpeed = 400;
    }

    setTimeout(typeEffect, typingSpeed);
  }

  if (typingElement) {
    typeEffect();
  }

  // --- Mobile Menu Toggle ---
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });

    mobileNavLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
      });
    });
  }

  // --- Navbar Scroll Spy / Active Links ---
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  function updateActiveNavLink() {
    const scrollY = window.pageYOffset;

    sections.forEach(current => {
      const sectionHeight = current.offsetHeight;
      const sectionTop = current.offsetTop - 120;
      const sectionId = current.getAttribute('id');

      if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
          }
        });
      }
    });
  }

  window.addEventListener('scroll', updateActiveNavLink);
  updateActiveNavLink();

  // --- Resume Modal Functionality ---
  const resumeModal = document.getElementById('resumeModal');
  const openModalBtns = [
    document.getElementById('resumeModalBtn'),
    document.getElementById('mobileResumeModalBtn'),
    document.getElementById('heroResumeBtn')
  ];
  const closeModalBtn = document.getElementById('closeResumeModal');

  function openResume() {
    if (resumeModal) {
      resumeModal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }

  function closeResume() {
    if (resumeModal) {
      resumeModal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  }

  openModalBtns.forEach(btn => {
    if (btn) btn.addEventListener('click', openResume);
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeResume);
  }

  // Close modal on click outside
  if (resumeModal) {
    resumeModal.addEventListener('click', (e) => {
      if (e.target === resumeModal) {
        closeResume();
      }
    });
  }

  // Close modal on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && resumeModal && !resumeModal.classList.contains('hidden')) {
      closeResume();
    }
  });

  // --- Public Contact Form Submission (Backend API + MongoDB) ---
  const contactForm = document.getElementById('contactForm');
  const formAlert = document.getElementById('formAlert');
  const submitBtn = document.getElementById('submitBtn');
  const submitText = document.getElementById('submitText');
  const submitIcon = document.getElementById('submitIcon');

  function setFormAlert(type, message) {
    if (!formAlert) return;
    formAlert.classList.remove('hidden', 'bg-emerald-500/10', 'border-emerald-500/40', 'text-emerald-300', 'bg-red-500/10', 'border-red-500/40', 'text-red-300');
    
    if (type === 'success') {
      formAlert.classList.add('bg-emerald-500/10', 'border-emerald-500/40', 'text-emerald-300');
    } else {
      formAlert.classList.add('bg-red-500/10', 'border-red-500/40', 'text-red-300');
    }
    formAlert.innerHTML = message;
    formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const fullName = document.getElementById('name').value.trim();
      const email = document.getElementById('senderEmail').value.trim();
      const phone = document.getElementById('phone') ? document.getElementById('phone').value.trim() : '';
      const subject = document.getElementById('subject').value.trim();
      const message = document.getElementById('message').value.trim();
      const consentGiven = document.getElementById('consent') ? document.getElementById('consent').checked : true;
      const hp_check = document.getElementById('hp_check') ? document.getElementById('hp_check').value : '';

      // Frontend Validations
      if (!fullName || !email || !phone || !subject || !message) {
        setFormAlert('error', '⚠️ Please fill out all required fields.');
        return;
      }

      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(email)) {
        setFormAlert('error', '⚠️ Please enter a valid email address.');
        return;
      }

      const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
      if (!phoneRegex.test(phone)) {
        setFormAlert('error', '⚠️ Please enter a valid phone number (e.g. +91 9876543210 or 6360508638).');
        return;
      }

      // UI Loading state
      if (submitBtn) {
        submitBtn.disabled = true;
        if (submitText) submitText.textContent = 'Saving to MongoDB...';
        if (submitIcon) submitIcon.setAttribute('data-lucide', 'loader-2');
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }

      // Determine API Endpoint (works on localhost:5000 or custom port/domain)
      const isLocalFile = window.location.protocol === 'file:';
      const apiBase = isLocalFile ? 'http://localhost:5000' : '';
      const apiUrl = `${apiBase}/api/contact`;

      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fullName,
            email,
            phone,
            subject,
            message,
            consentGiven,
            hp_check
          })
        });

        const data = await response.json();

        if (response.ok && data.success) {
          setFormAlert('success', `✅ <strong>Message Delivered!</strong> ${data.message} <br><span class="text-xs text-slate-400">Submission ID: ${data.submissionId}</span>`);
          showToast('Message stored in MongoDB successfully!');
          contactForm.reset();
        } else {
          setFormAlert('error', `❌ <strong>Submission Failed:</strong> ${data.message || 'Please check your information and try again.'}`);
          showToast('Failed to submit. See error on form.');
        }
      } catch (err) {
        console.warn('API submission failed or backend offline.', err);
        setFormAlert('error', `⚠️ <strong>Backend Offline / Connecting...</strong> Could not connect to API server at ${apiUrl}. Please make sure the Node.js server is running (<code>cd server && npm start</code>).`);
        showToast('Backend server not reachable on localhost:5000.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitText) submitText.textContent = 'Send Message';
          if (submitIcon) submitIcon.setAttribute('data-lucide', 'send');
          if (typeof lucide !== 'undefined') lucide.createIcons();
        }
      }
    });
  }
});

// --- Toast Notification Helper ---
function showToast(message) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  
  if (!toast || !toastMsg) return;

  toastMsg.textContent = message;
  toast.classList.remove('hidden');
  toast.classList.add('flex');

  setTimeout(() => {
    toast.classList.add('hidden');
    toast.classList.remove('flex');
  }, 4000);
}

// --- Copy to Clipboard Function ---
function copyToClipboard(text, buttonElement) {
  navigator.clipboard.writeText(text).then(() => {
    showToast(`Copied "${text}" to clipboard!`);
    
    // Visual feedback on button
    if (buttonElement) {
      const originalHTML = buttonElement.innerHTML;
      buttonElement.innerHTML = `<span class="text-emerald-400 font-mono text-[10px]">Copied!</span>`;
      setTimeout(() => {
        buttonElement.innerHTML = originalHTML;
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }, 2000);
    }
  }).catch(err => {
    showToast('Failed to copy. Please manually copy.');
  });
}
