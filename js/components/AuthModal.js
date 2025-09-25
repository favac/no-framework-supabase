/**
 * @fileoverview Auth Modal component for login/signup functionality.
 * Opens as a modal from the header instead of a separate view.
 *
 * Comments and debug messages are in English.
 */

import { h } from "../lib/h.js";
import { initSupabase, signIn, signUp } from "../lib/supabase.js";
import { closeModal } from "../utils/modal.js";

/**
 * Creates and shows the authentication modal.
 * @param {"login"|"signup"} [initialMode="login"] - Initial form mode
 * @returns {Promise<void>}
 */
export async function showAuthModal(initialMode = "login") {
  let mode = initialMode;
  let error = "";
  let info = "";

  /**
   * Renders the modal content and updates the modal.
   * @returns {void}
   */
  function renderModalContent() {
    const content = h("div", { class: "auth-modal" }, [
      h("h2", {}, mode === "login" ? "🔐 Login" : "🔐 Create Account"),
      
      error ? h("p", { 
        style: "color: var(--danger-color); margin-bottom: 1rem; padding: 0.5rem; background: rgba(220, 53, 69, 0.1); border-radius: var(--border-radius);" 
      }, error) : null,
      
      info ? h("p", { 
        style: "color: var(--success-color); margin-bottom: 1rem; padding: 0.5rem; background: rgba(40, 167, 69, 0.1); border-radius: var(--border-radius);" 
      }, info) : null,

      h("form", { 
        onsubmit: handleSubmit,
        style: "margin-bottom: 1rem;"
      }, [
        h("div", { class: "form-group" }, [
          h("label", { for: "modal-auth-email" }, "Email"),
          h("input", { 
            id: "modal-auth-email", 
            class: "form-control", 
            type: "email", 
            placeholder: "you@example.com",
            required: true
          }),
        ]),
        h("div", { class: "form-group" }, [
          h("label", { for: "modal-auth-password" }, "Password"),
          h("input", { 
            id: "modal-auth-password", 
            class: "form-control", 
            type: "password", 
            placeholder: "••••••••",
            required: true,
            minlength: "6"
          }),
        ]),
        h("div", { class: "button-group" }, [
          h("button", { 
            class: "btn btn-primary", 
            type: "submit" 
          }, mode === "login" ? "Login" : "Sign up"),
        ]),
      ]),

      // Mode switcher
      h("div", { style: "text-align: center; padding-top: 1rem; border-top: 1px solid var(--border-color);" }, [
        mode === "login" 
          ? h("p", {}, [
              "Don't have an account? ",
              h("button", {
                type: "button",
                class: "btn-link",
                style: "background: none; border: none; color: var(--primary-color); cursor: pointer; text-decoration: underline;",
                onclick: () => {
                  mode = "signup";
                  error = "";
                  info = "";
                  renderModalContent();
                }
              }, "Sign up")
            ])
          : h("p", {}, [
              "Already have an account? ",
              h("button", {
                type: "button", 
                class: "btn-link",
                style: "background: none; border: none; color: var(--primary-color); cursor: pointer; text-decoration: underline;",
                onclick: () => {
                  mode = "login";
                  error = "";
                  info = "";
                  renderModalContent();
                }
              }, "Login")
            ])
      ])
    ]);

    // Update modal content
    const modalBody = document.getElementById("modal-body");
    if (modalBody) {
      modalBody.replaceChildren(content);
    }
  }

  /**
   * Handles form submission for login/signup.
   * @param {Event} e - Form submit event
   * @returns {Promise<void>}
   */
  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = form.querySelector("#modal-auth-email").value.trim();
    const password = form.querySelector("#modal-auth-password").value;

    // Basic validations
    if (!email || !password) {
      error = "Please enter email and password.";
      info = "";
      renderModalContent();
      return;
    }

    try {
      await initSupabase();
      if (mode === "login") {
        const { error: authError } = await signIn({ email, password });
        if (authError) throw authError;
        info = "Logged in successfully!";
        error = "";
        renderModalContent();
        // Close modal after short delay
        setTimeout(() => closeModal(), 1500);
      } else {
        const { error: authError } = await signUp({ email, password });
        if (authError) throw authError;
        info = "Account created! Check your email to confirm (if required).";
        error = "";
        renderModalContent();
      }
    } catch (err) {
      error = err.message || String(err);
      info = "";
      renderModalContent();
    }
  }

  // Show modal with initial content
  renderModalContent();
  
  // The modal is already populated by renderModalContent(), just show it
  const modal = document.getElementById("modal");
  modal.style.display = "flex";
  document.body.style.overflow = "hidden";
  
  // Focus the first input in the modal
  const firstInput = modal.querySelector("input");
  if (firstInput) {
    firstInput.focus();
  }
}
