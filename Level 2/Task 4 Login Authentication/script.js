    const STORAGE_KEYS = {
      USERS: 'users',
      SESSION: 'auth_active_session',
    };

    // DOM Element References
    const views = {
      login: document.getElementById('view-login'),
      register: document.getElementById('view-register'),
      dashboard: document.getElementById('view-dashboard'),
    };

    const appWrapper = document.getElementById('app-wrapper');
    const globalAlert = document.getElementById('global-alert');
    const globalAlertIcon = document.getElementById('global-alert-icon');
    const globalAlertTitle = document.getElementById('global-alert-title');
    const globalAlertMessage = document.getElementById('global-alert-message');

    // =========================================================================
    // 1. CRYPTOGRAPHY: SHA-256 PASSWORD HASHING (Web Crypto API)
    // =========================================================================
    /**
     * Hashes a plain-text password string into a 64-character hexadecimal SHA-256 digest.
     * Uses the native browser Web Crypto API (`crypto.subtle.digest`).
     *
     * @param {string} plainText - The raw password entered by the user.
     * @returns {Promise<string>} Lowercase hexadecimal SHA-256 hash string.
     */
    async function hashPasswordSHA256(plainText) {
      const encoder = new TextEncoder();
      const data = encoder.encode(plainText);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((byte) => byte.toString(16).padStart(2, '0')).join('');
    }

    // =========================================================================
    // 2. LOCALSTORAGE DATA ACCESS LAYER
    // =========================================================================

    /**
     * Safely retrieves the list of registered users from localStorage.
     * @returns {Array<Object>}
     */
    function getStoredUsers() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.USERS);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        console.error('Failed to parse users from localStorage:', err);
        return [];
      }
    }

    /**
     * Persists the updated array of users to localStorage.
     * @param {Array<Object>} users
     */
    function saveStoredUsers(users) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    }

    /**
     * Retrieves the active session if one exists and corresponds to a valid user.
     * @returns {Object|null}
     */
    function getActiveSession() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
        if (!raw) return null;
        const session = JSON.parse(raw);
        if (!session || !session.identifier || !session.token) return null;

        // Verify the user still exists in localStorage
        const users = getStoredUsers();
        const userExists = users.some(
          (u) => u.identifier.toLowerCase() === session.identifier.toLowerCase()
        );
        return userExists ? session : null;
      } catch (err) {
        console.error('Session read error:', err);
        return null;
      }
    }

    /**
     * Creates and saves an active session in localStorage upon successful login.
     * @param {Object} user - The authenticated user record.
     * @returns {Object} The newly created session object.
     */
    function createSession(user) {
      // Generate a random session token using Web Crypto
      const randomBytes = new Uint8Array(16);
      crypto.getRandomValues(randomBytes);
      const token = Array.from(randomBytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      const session = {
        userId: user.id,
        identifier: user.identifier,
        loginTime: new Date().toISOString(),
        token,
      };

      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
      return session;
    }

    /**
     * Clears the active session from localStorage (Logout).
     */
    function clearSession() {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }

    // =========================================================================
    // 3. UI & ALERT HELPERS
    // =========================================================================

    /**
     * Displays a contextual banner alert at the top of the card container.
     * @param {'success'|'warning'|'error'|'info'} type
     * @param {string} title
     * @param {string} message
     */
    function showGlobalAlert(type, title, message) {
      const styles = {
        success: {
          wrapper: 'bg-emerald-50 border-emerald-200 text-emerald-900',
          icon: `<svg class="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
        },
        warning: {
          wrapper: 'bg-amber-50 border-amber-200 text-amber-900',
          icon: `<svg class="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>`,
        },
        error: {
          wrapper: 'bg-rose-50 border-rose-200 text-rose-900',
          icon: `<svg class="w-5 h-5 text-rose-600" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
        },
        info: {
          wrapper: 'bg-indigo-50 border-indigo-200 text-indigo-900',
          icon: `<svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
        },
      };

      const selected = styles[type] || styles.info;
      globalAlert.className = `mb-5 rounded-xl p-4 text-sm border transition-all duration-200 flex items-start gap-3 shadow-sm ${selected.wrapper}`;
      globalAlertIcon.innerHTML = selected.icon;
      globalAlertTitle.textContent = title;
      globalAlertMessage.textContent = message;
      globalAlert.classList.remove('hidden');
    }

    function hideGlobalAlert() {
      globalAlert.classList.add('hidden');
    }

    /**
     * Sets or clears inline field validation messages and input border states.
     */
    function setFieldError(inputEl, errorEl, message) {
      if (message) {
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');
        inputEl.classList.remove('border-slate-300', 'focus:border-indigo-500', 'focus:ring-indigo-500/10');
        inputEl.classList.add('border-rose-400', 'focus:border-rose-500', 'focus:ring-rose-500/10');
      } else {
        errorEl.textContent = '';
        errorEl.classList.add('hidden');
        inputEl.classList.remove('border-rose-400', 'focus:border-rose-500', 'focus:ring-rose-500/10');
        inputEl.classList.add('border-slate-300', 'focus:border-indigo-500', 'focus:ring-indigo-500/10');
      }
    }

    /**
     * Updates top navigation active states and lock badge based on session status.
     */
    function updateNavigationUI(activeRoute, session) {
      const navLinks = document.querySelectorAll('.nav-link');
      navLinks.forEach((link) => {
        const isCurrent = link.dataset.route === activeRoute;
        if (isCurrent) {
          link.classList.add('bg-indigo-50', 'text-indigo-700', 'font-semibold');
          link.classList.remove('text-slate-600');
        } else {
          link.classList.remove('bg-indigo-50', 'text-indigo-700', 'font-semibold');
          link.classList.add('text-slate-600');
        }
      });

      const lockBadge = document.getElementById('nav-lock-badge');
      if (session) {
        lockBadge.textContent = 'Unlocked';
        lockBadge.className =
          'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800';
      } else {
        lockBadge.textContent = 'Protected';
        lockBadge.className =
          'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800';
      }
    }

    // =========================================================================
    // 4. PROTECTED HASH ROUTER & ROUTE GUARD
    // =========================================================================

    /**
     * Navigates to a route by updating window.location.hash.
     */
    function navigateTo(route) {
      window.location.hash = `#${route}`;
    }

    /**
     * Core Route Handler with Authentication Guard:
     * - Protects `#dashboard`: If accessed directly without an active session,
     *   blocks access, displays a warning alert, and redirects to `#login`.
     * - If logged in and visiting `#login` or `#register`, redirects smoothly to `#dashboard`.
     */
    function handleRouteChange() {
      const rawHash = window.location.hash.replace(/^#/, '').trim().toLowerCase();
      const session = getActiveSession();

      // Default route resolution
      let targetRoute = rawHash || (session ? 'dashboard' : 'login');

      // Normalize unknown routes
      if (!['login', 'register', 'dashboard'].includes(targetRoute)) {
        targetRoute = session ? 'dashboard' : 'login';
      }

      // ROUTE GUARD: Protect Dashboard against unauthenticated direct access
      if (targetRoute === 'dashboard' && !session) {
        showGlobalAlert(
          'warning',
          'Authentication Required',
          'Access to #dashboard is protected. Please log in with an active session first.'
        );
        // Replace hash without triggering loop and render login view
        history.replaceState(null, '', '#login');
        renderView('login', null);
        return;
      }

      // Optional convenience: If already logged in and navigating to login/register, go to dashboard
      if ((targetRoute === 'login' || targetRoute === 'register') && session) {
        history.replaceState(null, '', '#dashboard');
        renderView('dashboard', session);
        return;
      }

      renderView(targetRoute, session);
    }

    /**
     * Renders the active view container and populates dynamic dashboard data if needed.
     */
    function renderView(route, session) {
      // Hide all views
      Object.values(views).forEach((el) => el.classList.add('hidden'));

      // Adjust container width for dashboard vs auth forms
      if (route === 'dashboard') {
        appWrapper.classList.remove('max-w-md');
        appWrapper.classList.add('max-w-2xl');
        populateDashboard(session);
      } else {
        appWrapper.classList.remove('max-w-2xl');
        appWrapper.classList.add('max-w-md');
      }

      // Show target view
      views[route].classList.remove('hidden');
      updateNavigationUI(route, session);
    }

    /**
     * Populates the Protected Dashboard with session details & SHA-256 storage inspector data.
     */
    function populateDashboard(session) {
      if (!session) return;

      const users = getStoredUsers();
      const userRecord = users.find(
        (u) => u.identifier.toLowerCase() === session.identifier.toLowerCase()
      );

      // Avatar initial & user identifier
      const initial = session.identifier.charAt(0).toUpperCase();
      document.getElementById('dash-avatar').textContent = initial;
      document.getElementById('dash-username').textContent = session.identifier;

      // Formatted Session Timestamp
      const formattedTime = new Date(session.loginTime).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'medium',
      });
      document.getElementById('dash-session-time').textContent = formattedTime;

      // Developer Storage Security Inspector
      const hashEl = document.getElementById('inspector-hash');
      const jsonEl = document.getElementById('inspector-json');

      if (userRecord) {
        hashEl.textContent = userRecord.passwordHash;
        jsonEl.textContent = JSON.stringify(userRecord, null, 2);
      } else {
        hashEl.textContent = 'Record not found';
        jsonEl.textContent = '{}';
      }
    }

    const registerForm = document.getElementById('register-form');
    const regIdentifierInput = document.getElementById('reg-identifier');
    const regPasswordInput = document.getElementById('reg-password');
    const regIdentifierError = document.getElementById('reg-identifier-error');
    const regPasswordError = document.getElementById('reg-password-error');
    const reqLengthEl = document.getElementById('req-length');
    const reqNumberEl = document.getElementById('req-number');

    /**
     * Evaluates password rules:
     * 1. Minimum 8 characters
     * 2. At least 1 numeric digit (0-9)
     */
    function checkPasswordRules(password) {
      return {
        hasMinLength: password.length >= 8,
        hasNumber: /\d/.test(password),
      };
    }

    /**
     * Updates the live visual checklist beneath the registration password field.
     */
    function updatePasswordChecklistUI(password) {
      const { hasMinLength, hasNumber } = checkPasswordRules(password);

      const toggleRuleState = (el, passed) => {
        const dot = el.querySelector('.req-dot');
        if (passed) {
          el.classList.remove('text-slate-500');
          el.classList.add('text-emerald-700', 'font-medium');
          dot.classList.remove('bg-slate-200', 'text-slate-500');
          dot.classList.add('bg-emerald-500', 'text-white');
          dot.textContent = '✓';
        } else {
          el.classList.remove('text-emerald-700', 'font-medium');
          el.classList.add('text-slate-500');
          dot.classList.remove('bg-emerald-500', 'text-white');
          dot.classList.add('bg-slate-200', 'text-slate-500');
          dot.textContent = '•';
        }
      };

      toggleRuleState(reqLengthEl, hasMinLength);
      toggleRuleState(reqNumberEl, hasNumber);
    }

    // Real-time feedback on password input
    regPasswordInput.addEventListener('input', (e) => {
      updatePasswordChecklistUI(e.target.value);
      if (!regPasswordError.classList.contains('hidden')) {
        setFieldError(regPasswordInput, regPasswordError, '');
      }
    });

    regIdentifierInput.addEventListener('input', () => {
      if (!regIdentifierError.classList.contains('hidden')) {
        setFieldError(regIdentifierInput, regIdentifierError, '');
      }
    });

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideGlobalAlert();

      const rawIdentifier = regIdentifierInput.value.trim();
      const rawPassword = regPasswordInput.value; // Do not trim passwords silently, check empty/whitespace separately

      let isValid = true;

      // 1. Empty / whitespace validation for Username/Email
      if (!rawIdentifier) {
        setFieldError(regIdentifierInput, regIdentifierError, 'Username or email is required.');
        isValid = false;
      } else {
        setFieldError(regIdentifierInput, regIdentifierError, '');
      }

      // 2. Empty & strength validation for Password (min 8 chars + at least 1 number)
      if (!rawPassword || rawPassword.trim().length === 0) {
        setFieldError(regPasswordInput, regPasswordError, 'Password cannot be empty.');
        isValid = false;
      } else {
        const { hasMinLength, hasNumber } = checkPasswordRules(rawPassword);
        if (!hasMinLength || !hasNumber) {
          setFieldError(
            regPasswordInput,
            regPasswordError,
            'Password must be at least 8 characters long and include at least 1 number.'
          );
          isValid = false;
        } else {
          setFieldError(regPasswordInput, regPasswordError, '');
        }
      }

      if (!isValid) return;

      // 3. Duplicate Username/Email Check (case-insensitive)
      const existingUsers = getStoredUsers();
      const isDuplicate = existingUsers.some(
        (user) => user.identifier.toLowerCase() === rawIdentifier.toLowerCase()
      );

      if (isDuplicate) {
        setFieldError(
          regIdentifierInput,
          regIdentifierError,
          'An account with this username or email already exists.'
        );
        return;
      }

      // 4. Hash Password via SHA-256 & Save User Record
      const submitBtn = document.getElementById('register-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Hashing & Creating Account...';

      try {
        const passwordHash = await hashPasswordSHA256(rawPassword);

        const newUser = {
          id: 'usr_' + Date.now().toString(36),
          identifier: rawIdentifier,
          passwordHash, // Only the SHA-256 hex digest is stored
          createdAt: new Date().toISOString(),
        };

        existingUsers.push(newUser);
        saveStoredUsers(existingUsers);

        // Reset registration form & checklist
        registerForm.reset();
        updatePasswordChecklistUI('');

        // Redirect to Login page with confirmation banner
        showGlobalAlert(
          'success',
          'Registration Successful',
          `Account "${rawIdentifier}" created with SHA-256 password hashing. You can now log in.`
        );
        navigateTo('login');
      } catch (err) {
        console.error('Registration error:', err);
        showGlobalAlert(
          'error',
          'Registration Failed',
          'An unexpected error occurred while hashing your credentials.'
        );
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Register';
      }
    });

    
    const loginForm = document.getElementById('login-form');
    const loginIdentifierInput = document.getElementById('login-identifier');
    const loginPasswordInput = document.getElementById('login-password');
    const loginIdentifierError = document.getElementById('login-identifier-error');
    const loginPasswordError = document.getElementById('login-password-error');
    const loginErrorBox = document.getElementById('login-error-box');

    function hideLoginCredentialError() {
      loginErrorBox.classList.add('hidden');
    }

    function showLoginCredentialError() {
      // Generic message that intentionally avoids revealing whether username or password was wrong
      loginErrorBox.classList.remove('hidden');
    }

    loginIdentifierInput.addEventListener('input', () => {
      setFieldError(loginIdentifierInput, loginIdentifierError, '');
      hideLoginCredentialError();
    });

    loginPasswordInput.addEventListener('input', () => {
      setFieldError(loginPasswordInput, loginPasswordError, '');
      hideLoginCredentialError();
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideGlobalAlert();
      hideLoginCredentialError();

      const rawIdentifier = loginIdentifierInput.value.trim();
      const rawPassword = loginPasswordInput.value;

      let isValid = true;

      // 1. Prevent empty submissions
      if (!rawIdentifier) {
        setFieldError(loginIdentifierInput, loginIdentifierError, 'Please enter your username or email.');
        isValid = false;
      } else {
        setFieldError(loginIdentifierInput, loginIdentifierError, '');
      }

      if (!rawPassword || rawPassword.trim().length === 0) {
        setFieldError(loginPasswordInput, loginPasswordError, 'Please enter your password.');
        isValid = false;
      } else {
        setFieldError(loginPasswordInput, loginPasswordError, '');
      }

      if (!isValid) return;

      // 2. Verify Credentials Against Stored SHA-256 Hashes
      const submitBtn = document.getElementById('login-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verifying...';

      try {
        const users = getStoredUsers();
        const candidateHash = await hashPasswordSHA256(rawPassword);

        // Look up user (case-insensitive identifier)
        const matchedUser = users.find(
          (u) => u.identifier.toLowerCase() === rawIdentifier.toLowerCase()
        );

        // Check both existence and hash equality together
        if (!matchedUser || matchedUser.passwordHash !== candidateHash) {
          showLoginCredentialError();
          return;
        }

        // 3. Create Session & Redirect to Protected Dashboard
        createSession(matchedUser);
        loginForm.reset();
        hideLoginCredentialError();
        navigateTo('dashboard');
      } catch (err) {
        console.error('Login error:', err);
        showGlobalAlert('error', 'Authentication Error', 'Unable to verify credentials.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
      }
    });

    // Logout Handler
    document.getElementById('logout-btn').addEventListener('click', () => {
      clearSession();
      showGlobalAlert(
        'info',
        'Logged Out',
        'Your session has been cleared from localStorage.'
      );
      navigateTo('login');
    });

    // Password Visibility Toggle (Show / Hide)
    document.querySelectorAll('.toggle-pw-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-password');
        const input = document.getElementById(targetId);
        const eyeOpen = btn.querySelector('.eye-open');
        const eyeClosed = btn.querySelector('.eye-closed');

        if (input.type === 'password') {
          input.type = 'text';
          eyeOpen.classList.add('hidden');
          eyeClosed.classList.remove('hidden');
        } else {
          input.type = 'password';
          eyeOpen.classList.remove('hidden');
          eyeClosed.classList.add('hidden');
        }
      });
    });

    // Copy SHA-256 Hash Button in Developer Inspector
    document.getElementById('copy-hash-btn').addEventListener('click', () => {
      const hashText = document.getElementById('inspector-hash').textContent.trim();
      if (!hashText || hashText === '—') return;

      const tempTextArea = document.createElement('textarea');
      tempTextArea.value = hashText;
      document.body.appendChild(tempTextArea);
      tempTextArea.select();
      document.execCommand('copy');
      document.body.removeChild(tempTextArea);

      const copyBtn = document.getElementById('copy-hash-btn');
      const originalText = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = originalText;
      }, 1500);
    });

    // Listen for hash changes (supports back/forward buttons & direct URL hash edits like #dashboard)
    window.addEventListener('hashchange', handleRouteChange);

    // Initialize Application on Load
    window.addEventListener('DOMContentLoaded', () => {
      handleRouteChange();
    });