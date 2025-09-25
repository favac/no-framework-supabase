// Main application module - Compatible with HMR
import { initRouter, load, createRoutes } from "./router.js";
import { closeModal, showModal } from "./utils/modal.js";
import { createPersistentStore } from "./hmr-store.js";
import { showHMRIndicator } from "./hmr-ui.js";
import { showAuthModal } from "./components/AuthModal.js";
import { signOut } from "./lib/supabase.js";
import { h } from "./lib/h.js";

// Cache for loaded modules to avoid re-importing
const moduleCache = new Map();
// Make module cache available globally for HMR
window.moduleCache = moduleCache;

// Dynamic route definitions with lazy loading - super clean!
// Option 1: Using the simple load() helper
  const routes = {
    home: load('home'),
    about: load('about'),
    tasks: load('tasks'),
    "": load('home'), // Default route
  };

// Option 2: Even more declarative with createRoutes()
// const routes = createRoutes({
//   home: 'home',        // route name -> view name
//   about: 'about',
//   "": 'home'           // default route
// });

// Option 3: Advanced configuration (for complex cases)
// const routes = createRoutes({
//   home: { view: 'home' },
//   about: { view: 'about' },
//   profile: { 
//     view: 'userProfile', 
//     path: './views/user/profile.js',
//     function: 'renderUserProfile'
//   }
// });

// Make routes available globally for HMR
window.routes = routes;

// Global application store
export const appStore = createPersistentStore('app', {
  currentView: 'home',
  modalOpen: false,
  count: 0,
  user: null // Supabase user session
});

// Make appStore available globally for views
window.appStore = appStore;

// Initialize the application
function initApp() {
  console.log('🚀 Initializing application...');
  
  // Initialize the router
  initRouter(routes);

  // Close modal when clicking the close button or outside the modal
  const closeBtn = document.querySelector(".close-btn");
  const modal = document.getElementById("modal");

  if (closeBtn) {
    closeBtn.addEventListener("click", closeModal);
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }

  // Navigation button click handlers with async support
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const view = btn.dataset.view;
      window.history.pushState({}, "", `#${view}`);
      appStore.set(state => ({ ...state, currentView: view }));
      
      try {
        // Show loading state
        showLoadingState();
        await routes[view]();
        updateActiveNav(btn);
        hideLoadingState();
      } catch (error) {
        console.error(`Error loading view "${view}":`, error);
        hideLoadingState();
      }
    });
  });
  
  // Subscribe to store changes and update auth section when user changes
  appStore.subscribe(state => {
    console.log('📊 State updated:', state);
    
    // Update auth section in header when user state changes
    updateAuthSection(state.user);
  });
  
  // Show HMR indicator
  showHMRIndicator();

  // Initialize auth section in header
  updateAuthSection(null);
  
  // Initialize Supabase auth subscription (centralized)
  initSupabaseAuth();
}

// Loading state management
function showLoadingState() {
  const loadingEl = document.getElementById('loading');
  if (loadingEl) {
    loadingEl.style.display = 'block';
  }
}

function hideLoadingState() {
  const loadingEl = document.getElementById('loading');
  if (loadingEl) {
    loadingEl.style.display = 'none';
  }
}

// Update active navigation button
function updateActiveNav(activeBtn) {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn === activeBtn);
  });
}

/**
 * Updates the auth section in the header based on user state.
 * @param {Object|null} user - Current user object or null
 * @returns {void}
 */
function updateAuthSection(user) {
  const authSection = document.querySelector(".auth-section");
  if (!authSection) return;

  if (user) {
    // User is logged in - show user info and logout button
    const userContent = h("div", { class: "auth-user" }, [
      h("span", { class: "auth-user-email" }, user.email),
      h("button", {
        class: "nav-btn",
        onclick: handleLogout,
        style: "margin-left: 0.5rem;"
      }, "Logout")
    ]);
    authSection.replaceChildren(userContent);
  } else {
    // User is not logged in - show login button
    const loginContent = h("button", {
      class: "nav-btn",
      onclick: () => showAuthModal("login")
    }, "Login");
    authSection.replaceChildren(loginContent);
  }
}

/**
 * Handles logout action.
 * @returns {Promise<void>}
 */
async function handleLogout() {
  try {
    await signOut();
    console.log("[App] User logged out successfully");
  } catch (e) {
    console.warn("[App] Logout error:", e);
  }
}

// Initialize the app when the DOM is fully loaded
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

// Export for use in other modules
window.showModal = showModal;
window.closeModal = closeModal;

/**
 * Initializes Supabase auth subscription (centralized auth state management).
 * Best-effort: won't break the app if config.js is missing.
 * @returns {Promise<void>}
 */
async function initSupabaseAuth() {
  try {
    const m = await import('./lib/supabase.js');
    await m.initSupabase();
    
    // Get initial session
    try {
      const { data } = await m.getSession();
      appStore.set((s) => ({ ...s, user: data?.session?.user || null }));
    } catch {}
    
    // Subscribe to auth state changes (only once)
    if (!window.__supabase_auth_subscription__) {
      try {
        const sub = await m.onAuthStateChange(({ event, session }) => {
          console.log('[App] Auth state changed:', event);
          appStore.set((s) => ({ ...s, user: session?.user || null }));
        });
        
        window.__supabase_auth_subscription__ = sub;
        
        // Ensure cleanup on HMR
        window.__HMR_CLEANUP__ = window.__HMR_CLEANUP__ || [];
        window.__HMR_CLEANUP__.push(() => {
          try { 
            window.__supabase_auth_subscription__?.data?.subscription?.unsubscribe?.(); 
            window.__supabase_auth_subscription__ = null;
          } catch {}
        });
      } catch {}
    }
  } catch (e) {
    // Silent if missing config
    console.warn('[App] Supabase not initialized (config missing). Auth features disabled.');
  }
}
