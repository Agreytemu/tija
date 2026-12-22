/*
 * From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/smart-liger-5
 * MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati)
 * TIJA-scoped 3D social card adaptation.
 */

export default function SocialCard() {
  return (
    <div className="tija-social-parent">
      <div className="tija-social-card">
        <div className="tija-social-logo" aria-hidden="true">
          <span className="tija-social-circle tija-social-circle-1" />
          <span className="tija-social-circle tija-social-circle-2" />
          <span className="tija-social-circle tija-social-circle-3" />
          <span className="tija-social-circle tija-social-circle-4" />
          <span className="tija-social-circle tija-social-circle-5">T</span>
        </div>
        <div className="tija-social-glass" />
        <div className="tija-social-content">
          <strong>Follow TIJA</strong>
          <span>Updates, tips and product news.</span>
        </div>
        <div className="tija-social-bottom">
          <div className="tija-social-buttons">
            <a className="tija-social-button" href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
              </svg>
            </a>
            <a className="tija-social-button" href="https://www.tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14 3v11.2a4.8 4.8 0 1 1-3.2-4.52V6.62A7.98 7.98 0 1 0 17.2 14V8.1a7.7 7.7 0 0 0 4.3 1.3V6.1a4.7 4.7 0 0 1-4.3-3.1H14Z" fill="currentColor" />
              </svg>
            </a>
            <a className="tija-social-button" href="https://wa.me/" target="_blank" rel="noreferrer" aria-label="WhatsApp">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.52 3.48A11.88 11.88 0 0 0 12.06 0C5.46 0 .08 5.38.08 12a11.9 11.9 0 0 0 1.59 5.97L0 24l6.17-1.62A11.99 11.99 0 0 0 12.06 24C18.66 24 24 18.62 24 12a11.93 11.93 0 0 0-3.48-8.52Zm-8.46 18.4a9.94 9.94 0 0 1-5.07-1.39l-.36-.21-3.66.96.98-3.57-.24-.37A9.82 9.82 0 0 1 2.2 12c0-5.44 4.42-9.86 9.87-9.86a9.79 9.79 0 0 1 6.99 2.9 9.79 9.79 0 0 1 2.9 6.97c0 5.44-4.43 9.87-9.9 9.87Zm5.42-7.39c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.1 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z" fill="currentColor" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
