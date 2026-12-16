// Use local state for inquiry selection and form submission.
import { useState } from "react";
import { requestApi } from "../../dashboard/dashboardApi";
import "./ContactPage.css";

// Define the inquiry choices shown to visitors.
const inquiryTypes = [
  { id: "feasibility", label: "Feasibility", icon: "sliders", description: "Discuss the right technical solution for your project." },
  { id: "spares", label: "Spares", icon: "boxes", description: "Find replacement parts and maintenance support." },
  { id: "support", label: "Support", icon: "headset", description: "Get help with installation, operation, or service." },
];

// Icon renders or coordinates this feature's reusable process.
function Icon({ name, className = "" }) {
  const paths = {
    sliders: <><path d="M4 7h7m4 0h5M4 17h3m4 0h9" /><circle cx="13" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
    boxes: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" /><path d="m4.4 7.7 7.6 4.4 7.6-4.4M12 12v9" /></>,
    headset: <><path d="M4 12a8 8 0 0 1 16 0v5a2 2 0 0 1-2 2h-2v-6h4M4 13h4v6H6a2 2 0 0 1-2-2z" /></>,
    phone: <><path d="M7 3h10v18H7z" /><path d="M10 6h4M11 18h2" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    arrow: <><path d="M4 12h15M13 6l6 6-6 6" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z" /><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8" /></>,
  };

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

// GlobeIllustration renders or coordinates this feature's reusable process.
function GlobeIllustration() {
  return (
    <svg className="contact-globe" viewBox="0 0 320 210" fill="none" aria-hidden="true">
      <circle cx="160" cy="105" r="91" className="contact-globe__ocean" />
      <path className="contact-globe__land" d="m99 39 16 4 10 13-7 12 6 9-9 9-2 15-11 7-4 18-13 4-7 16-13-5-6-18 8-16-4-15 9-13-1-16 10-14 8-17Zm80-18 20 5 8 12 20 4 8 13-11 7-14-5-13 8-12-5-5-14-11-8 10-17Zm59 52 14-4 14 9 8 16-9 13-13 1-12-11-12-3 10-21Zm-57 27 15 3 8 15-7 14 5 17-12 15-8 20-12-8-7-22 5-17-9-14 5-13 17-10Zm-44-6 10 8-6 14-13-3-3-10 12-9Z" />
      <circle cx="82" cy="104" r="4.5" className="contact-globe__pin contact-globe__pin--orange" />
      <circle cx="226" cy="77" r="4.5" className="contact-globe__pin" />
      <path d="M83 104h-4v14H59" className="contact-globe__line" />
      <path d="M226 77h24v14h22" className="contact-globe__line" />
      <path d="M160 17v176M69 105h182M91 48h138M91 162h138" className="contact-globe__grid" />
      <ellipse cx="160" cy="105" rx="42" ry="91" className="contact-globe__grid" />
      <ellipse cx="160" cy="105" rx="76" ry="91" className="contact-globe__grid" />
    </svg>
  );
}

// ContactPage renders or coordinates this feature's reusable process.
const ContactPage = () => {
  const [inquiryType, setInquiryType] = useState(inquiryTypes[0].id);
  const [submitState, setSubmitState] = useState({ status: "idle", message: "" });
  const [successPopupOpen, setSuccessPopupOpen] = useState(false);
  const selectedInquiryType = inquiryTypes.find((type) => type.id === inquiryType) || inquiryTypes[0];

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const submittedInquiryType = formData.get("inquiryType") || inquiryType;
    setSubmitState({ status: "submitting", message: "Sending your inquiry..." });

    try {
      await requestApi("/api/inquiries", {
        method: "POST",
        body: {
          inquiryType: submittedInquiryType,
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone")?.trim() || null,
          machineSeries: formData.get("series") || null,
          organization: formData.get("organization") || null,
          description: formData.get("description"),
        },
      });
      form.reset();
      setInquiryType(inquiryTypes[0].id);
      setSubmitState({ status: "success", message: "Your inquiry was sent successfully. Our team will contact you soon." });
      setSuccessPopupOpen(true);
    } catch (error) {
      setSubmitState({ status: "error", message: error.message || "Unable to send your inquiry. Please try again." });
    }
  };

  return (
    <main className="contact-page">
      <div className="contact-page__topline" />
      <div className="contact-shell">
        <header className="contact-hero">
          <div className="contact-hero__copy">
            <p className="contact-eyebrow"><span /> Contact SchneiTec Trading</p>
            <h1>Let's build a reliable <em>solution</em>.</h1>
            <p className="contact-hero__intro">
              Talk with our team about CHINT low-voltage and medium-voltage equipment,
              Huawei FusionSolar solutions, project support, and after-sales service in Cambodia.
            </p>
          </div>

          <a className="contact-hotline" href="tel:+85593305040">
            <span className="contact-hotline__icon"><Icon name="phone" /></span>
            <span className="contact-hotline__copy">
              <span className="contact-label">Cambodia sales &amp; support</span>
              <strong>093 30 50 40<br />061 277 881</strong>
              <small><i /> Call or email our team</small>
            </span>
          </a>
        </header>

        <div className="contact-layout">
          <section className="contact-form-panel" aria-labelledby="contact-form-title">
            <div className="contact-form-panel__heading">
              <div>
                <h2 id="contact-form-title">Technical inquiry</h2>
                <p>Step 01: classification</p>
              </div>
              <div className="contact-step-indicator" aria-label="Step 1 of 3">
                <span className="is-current" /><span /><span />
              </div>
            </div>

            <form className="contact-form" onSubmit={handleSubmit}>
              <fieldset className="contact-inquiry-types">
                <legend className="contact-label">Inquiry type</legend>
                <div className="contact-inquiry-types__grid">
                  {inquiryTypes.map((type) => (
                    <button
                      className={`contact-type-option${inquiryType === type.id ? " is-selected" : ""}`}
                      type="button"
                      key={type.id}
                      aria-pressed={inquiryType === type.id}
                      aria-label={`${type.label}: ${type.description}`}
                      data-inquiry-type={type.id}
                      onClick={() => setInquiryType(type.id)}
                    >
                      <Icon name={type.icon} />
                      <span>{type.label}</span>
                    </button>
                  ))}
                </div>
                <input type="hidden" name="inquiryType" value={inquiryType} />
                <p className="contact-inquiry-types__selection" aria-live="polite">
                  <strong>{selectedInquiryType.label}</strong> <span>— {selectedInquiryType.description}</span>
                </p>
              </fieldset>

              <div className="contact-fields contact-fields--two">
                <label className="contact-field">
                  <span>Name</span>
                  <input name="name" type="text" placeholder="Your name" autoComplete="name" required />
                </label>
                <label className="contact-field">
                  <span>Email address</span>
                  <input name="email" type="email" placeholder="you@company.com" autoComplete="email" required />
                </label>
              </div>

              <div className="contact-fields contact-fields--two">
                <label className="contact-field">
                  <span>Phone number (optional)</span>
                  <input name="phone" type="tel" placeholder="+855 12 345 678" autoComplete="tel" inputMode="tel" maxLength={32} />
                </label>
                <label className="contact-field">
                  <span>Organization</span>
                  <input name="organization" type="text" placeholder="Legal entity name" autoComplete="organization" />
                </label>
              </div>

              <div className="contact-fields contact-fields--single">
                <label className="contact-field">
                  <span>Machine series</span>
                  <select name="series" defaultValue="">
                    <option value="">Select series...</option>
                    <option>CHINT low voltage</option>
                    <option>CHINT medium voltage</option>
                    <option>Huawei solar &amp; energy storage</option>
                    <option>Project support</option>
                    <option>Other / not sure</option>
                  </select>
                </label>
              </div>

              <label className="contact-field contact-field--message">
                <span>Brief description</span>
                <textarea name="description" placeholder="Outline technical requirements or system errors..." rows="3" required />
              </label>

              <button className="contact-submit" type="submit" disabled={submitState.status === "submitting"}>
                {submitState.status === "submitting" ? "Sending..." : "Send inquiry"} <Icon name="arrow" />
              </button>
              <p className={`contact-form__note contact-form__note--${submitState.status}`} role={submitState.status === "error" ? "alert" : "status"}>
                {submitState.message || "Your inquiry will be sent securely to the SchneiTec Trading team."}
              </p>
            </form>
          </section>

          <aside className="contact-sidebar" aria-label="SchneiTec Trading support information">
            <section className="contact-network-card" aria-label="SchneiTec Trading technical support availability">
              <span className="contact-status"><i /> Cambodia technical live</span>
              <GlobeIllustration />
              <div className="contact-map-tag contact-map-tag--detroit">
                <strong>SchneiTec office</strong><span>Phnom Penh · Cambodia</span>
              </div>
              <div className="contact-map-tag contact-map-tag--stuttgart">
                <strong>Partner network</strong><span>CHINT + Huawei</span>
              </div>
              <div className="contact-network-stats">
                <div><span>Core solutions</span><strong>LV · MV · Solar</strong></div>
                <div><span>Support coverage</span><strong>Sales + technical</strong></div>
              </div>
            </section>

            <div id="contact-details" className="contact-office-list">
              <article className="contact-office">
                <span className="contact-office__icon"><Icon name="pin" /></span>
                <div>
                  <h3>Head office · Phnom Penh</h3>
                  <p>អគារលេខ៣៥៨ ជាន់ទី៤ ប្លុក AB<br />ផ្លូវលេខ១៦៩ ភូមិ១ សង្កាត់ស្រះចក<br />ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ</p>
                  <p>Address: #358, 4th, Block AB, St. 169,<br />Phum 1, Srah Chak, Daun Penh,<br />Phnom Penh, Cambodia</p>
                </div>
              </article>
              <article className="contact-office">
                <span className="contact-office__icon"><Icon name="mail" /></span>
                <div>
                  <h3>Sales &amp; technical support</h3>
                  <a href="tel:+85593305040">093 30 50 40</a>
                  <a href="tel:+85561277881">061 277 881</a>
                  <a href="mailto:trading@schneitec.com.kh">trading@schneitec.com.kh</a>
                </div>
              </article>
            </div>

            <section className="contact-training-card">
              <div className="contact-training-card__copy">
                <h2>Product support &amp; solutions</h2>
                <p>Get practical guidance for LV, MV, and solar energy projects from product selection through delivery and after-sales support.</p>
                <a href="mailto:trading@schneitec.com.kh" className="contact-training-link">Email SchneiTec Trading <Icon name="arrow" /></a>
              </div>
              <Icon className="contact-training-card__icon" name="book" />
            </section>
          </aside>
        </div>
      </div>

      {successPopupOpen && (
        <div className="contact-success-toast" role="alert">
          <span className="contact-success-toast__icon"><Icon name="check" /></span>
          <span className="contact-success-toast__copy">
            <strong>Inquiry sent successfully</strong>
            <span>Thank you. Our team will contact you soon.</span>
          </span>
          <button
            className="contact-success-toast__close"
            type="button"
            aria-label="Close notification"
            onClick={() => setSuccessPopupOpen(false)}
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      )}
    </main>
  );
};

export default ContactPage;
