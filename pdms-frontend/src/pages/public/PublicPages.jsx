import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { resolveNoroHomePath } from '../../utils/noroHome';
import noroLogoImg from '../../components/theme/noro-logo.png';
import HelpCartoonIcon from '../../components/HelpCartoonIcon';
import { PageHelpButton } from '../../components/FloatingHelpWidget';
import {
  Truck,
  ShieldCheck,
  Clock,
  ArrowRight,
  FileText,
  Mail,
  Phone,
  CheckCircle2,
} from 'lucide-react';

export function PublicNavbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const logoHomePath = resolveNoroHomePath(pathname, user);

  return (
    <header style={{
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '12px',
      padding: '14px 20px',
      background: '#151515',
      borderBottom: '1px solid #282828',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <button
        type="button"
        onClick={() => navigate(logoHomePath)}
        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
        aria-label="Go to NORO home"
      >
        <img
          src={noroLogoImg}
          alt="NORO"
          style={{ width: '34px', height: '34px', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
        />
        <span style={{ fontSize: '20px', fontWeight: '800', color: '#fff', letterSpacing: '-0.5px' }}>
          NO<span style={{ color: '#ffd21f' }}>RO</span>
        </span>
      </button>

      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
        <Link to="/about" style={{ color: '#bbb', textDecoration: 'none', fontSize: '14px' }}>About</Link>
        <Link to="/services" style={{ color: '#bbb', textDecoration: 'none', fontSize: '14px' }}>Services</Link>
        <Link to="/how-it-works" style={{ color: '#bbb', textDecoration: 'none', fontSize: '14px' }}>How it Works</Link>
        <Link to="/contact" style={{ color: '#bbb', textDecoration: 'none', fontSize: '14px' }}>Contact</Link>
        <Link to="/faq" style={{ color: '#bbb', textDecoration: 'none', fontSize: '14px' }}>FAQ</Link>
      </nav>

      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("noro:open-help"))}
          aria-label="Get help"
          title="Get help"
          style={{
            padding: '4px 10px 4px 6px',
            borderRadius: '10px',
            border: '1px solid #ffd21f',
            background: '#ffd21f',
            color: '#111',
            fontWeight: '700',
            fontSize: '12px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            cursor: 'pointer'
          }}
        >
          <HelpCartoonIcon size={26} />
          Get Help
        </button>
        <button
          onClick={() => navigate('/customer/login')}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: '1px solid #333',
            background: 'transparent',
            color: '#fff',
            fontSize: '13px',
            cursor: 'pointer'
          }}
        >
          Customer
        </button>
        <button
          onClick={() => navigate('/partner/login')}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            background: '#ffd21f',
            color: '#000',
            fontWeight: '600',
            fontSize: '13px',
            cursor: 'pointer'
          }}
        >
          Partner
        </button>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer style={{
      background: '#111',
      borderTop: '1px solid #222',
      padding: '40px 24px 24px',
      color: '#888',
      fontSize: '13px'
    }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '32px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span style={{ fontSize: '18px', fontWeight: '800', color: '#fff' }}>NO<span style={{ color: '#ffd21f' }}>RO</span></span>
          </div>
          <p style={{ lineHeight: 1.6 }}>Next-generation parcel delivery management system by MoonlitCipher.</p>
        </div>
        <div>
          <h4 style={{ color: '#fff', marginBottom: '12px' }}>Company</h4>
          <p><Link to="/about" style={{ color: '#888', textDecoration: 'none' }}>About NORO</Link></p>
          <p><Link to="/services" style={{ color: '#888', textDecoration: 'none' }}>Services</Link></p>
          <p><Link to="/how-it-works" style={{ color: '#888', textDecoration: 'none' }}>How it Works</Link></p>
        </div>
        <div>
          <h4 style={{ color: '#fff', marginBottom: '12px' }}>Support & Trust</h4>
          <p><Link to="/contact" style={{ color: '#888', textDecoration: 'none' }}>Contact Us</Link></p>
          <p><Link to="/faq" style={{ color: '#888', textDecoration: 'none' }}>FAQ</Link></p>
          <p><Link to="/privacy" style={{ color: '#888', textDecoration: 'none' }}>Privacy Policy</Link></p>
          <p><Link to="/terms" style={{ color: '#888', textDecoration: 'none' }}>Terms of Service</Link></p>
        </div>
      </div>
      <div style={{ textAlign: 'center', marginTop: '40px', paddingTop: '20px', borderTop: '1px solid #1a1a1a' }}>
        © 2026 NORO (MoonlitCipher). All rights reserved.
      </div>
    </footer>
  );
}

function PageContainer({ title, subtitle, children }) {
  return (
    <div style={{ minHeight: '100vh', background: '#151515', color: '#eee', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />
      <main style={{ flex: 1, maxWidth: '900px', margin: '0 auto', padding: '48px 24px 90px', width: '100%', boxSizing: 'border-box', position: 'relative' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#fff', margin: '0 0 8px' }}>{title}</h1>
        {subtitle && <p style={{ fontSize: '16px', color: '#ffd21f', margin: '0 0 32px' }}>{subtitle}</p>}
        <div style={{ background: '#1c1c1c', border: '1px solid #282828', borderRadius: '16px', padding: '32px', lineHeight: 1.7 }}>
          {children}
        </div>
        <PageHelpButton className="public-page-help-btn" />
      </main>
      <PublicFooter />
    </div>
  );
}

export function AboutPage() {
  return (
    <PageContainer title="About NORO" subtitle="The Modern Parcel Delivery Ecosystem">
      <p>NORO is an intelligent, full-stack Parcel Delivery Management System engineered by <strong>MoonlitCipher</strong>. Designed for fast intra-city and regional courier logistics, NORO unifies customers, delivery partners, and central dispatching operations into one seamless platform.</p>
      <h3 style={{ color: '#fff', marginTop: '24px' }}>Our Mission</h3>
      <p>To eliminate friction in on-demand parcel deliveries through transparent integer-precision pricing, real-time Google Maps routing, instant atomic driver matching, and military-grade payment verification.</p>
    </PageContainer>
  );
}

export function ServicesPage() {
  return (
    <PageContainer title="Our Delivery Services" subtitle="Tailored Logistics for Every Parcel">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
        <div style={{ background: '#141414', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
          <Truck size={28} color="#ffd21f" />
          <h3 style={{ color: '#fff', margin: '12px 0 6px' }}>Bike Standard</h3>
          <p style={{ fontSize: '13px', color: '#aaa' }}>Economical, eco-friendly delivery for documents, food, and small parcels up to 5kg.</p>
        </div>
        <div style={{ background: '#141414', padding: '20px', borderRadius: '12px', border: '1px solid #ed1c24' }}>
          <Clock size={28} color="#ed1c24" />
          <h3 style={{ color: '#fff', margin: '12px 0 6px' }}>Express Priority</h3>
          <p style={{ fontSize: '13px', color: '#aaa' }}>Immediate atomic dispatch with top-rated delivery partners for urgent deliveries.</p>
        </div>
        <div style={{ background: '#141414', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
          <ShieldCheck size={28} color="#ffd21f" />
          <h3 style={{ color: '#fff', margin: '12px 0 6px' }}>Van Cargo</h3>
          <p style={{ fontSize: '13px', color: '#aaa' }}>Heavy cargo and multi-box courier transit for parcels up to 50kg.</p>
        </div>
      </div>
    </PageContainer>
  );
}

export function HowItWorksPage() {
  return (
    <PageContainer title="How NORO Works" subtitle="Three Simple Steps to Parcel Delivery">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', gap: '16px' }}>
          <span style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#ffd21f', color: '#000', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>1</span>
          <div>
            <h4 style={{ margin: '0 0 6px', color: '#fff' }}>Book & Quote</h4>
            <p style={{ margin: 0, color: '#aaa' }}>Enter pickup and drop coordinates on our interactive Google Map and receive an instant, guaranteed fare estimate.</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <span style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#ed1c24', color: '#fff', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>2</span>
          <div>
            <h4 style={{ margin: '0 0 6px', color: '#fff' }}>Instant Match & Pickup</h4>
            <p style={{ margin: 0, color: '#aaa' }}>Our atomic dispatch engine assigns the nearest verified delivery partner who arrives at your doorstep for collection.</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <span style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#ffd21f', color: '#000', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>3</span>
          <div>
            <h4 style={{ margin: '0 0 6px', color: '#fff' }}>Live GPS Tracking & Delivery</h4>
            <p style={{ margin: 0, color: '#aaa' }}>Track your parcel in real-time over Socket.IO until verified proof-of-delivery is submitted.</p>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

export function ContactPage() {
  return (
    <PageContainer title="Contact NORO" subtitle="Support & Dispatch Inquiries">
      <p>Have questions, enterprise courier requirements, or need support with a delivery?</p>
      <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
        <div>
          <h4 style={{ color: '#ffd21f' }}>Customer Support</h4>
          <p>Email: support@noro.delivery</p>
          <p>Hotline: 1800-NORO-PDMS</p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("noro:open-help"))}
            style={{
              marginTop: '10px',
              padding: '6px 12px',
              borderRadius: '10px',
              border: 'none',
              background: '#ffd21f',
              color: '#111',
              fontWeight: '700',
              fontSize: '13px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}
          >
            <HelpCartoonIcon size={28} />
            Open Help Center
          </button>
        </div>
        <div>
          <h4 style={{ color: '#ed1c24' }}>Fleet Operations</h4>
          <p>Email: partners@noro.delivery</p>
          <p>Dispatch Desk: ops@noro.delivery</p>
        </div>
      </div>
    </PageContainer>
  );
}

export function FaqPage() {
  return (
    <PageContainer title="Frequently Asked Questions" subtitle="Common Delivery Queries">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div>
          <h4 style={{ color: '#ffd21f', margin: '0 0 4px' }}>How is delivery pricing calculated?</h4>
          <p style={{ margin: 0, color: '#aaa' }}>Fares are calculated strictly on the backend using road distance (Google Routes API / Haversine) and integer paise pricing rules based on vehicle type and package weight.</p>
        </div>
        <div>
          <h4 style={{ color: '#ffd21f', margin: '0 0 4px' }}>What payment methods are supported?</h4>
          <p style={{ margin: 0, color: '#aaa' }}>NORO supports UPI, Credit/Debit cards, Netbanking via Razorpay, as well as Cash-on-Delivery (COD).</p>
        </div>
        <div>
          <h4 style={{ color: '#ffd21f', margin: '0 0 4px' }}>Can multiple partners claim the same delivery?</h4>
          <p style={{ margin: 0, color: '#aaa' }}>No. NORO utilizes atomic conditional updates within database transactions, guaranteeing that exactly one verified partner is assigned.</p>
        </div>
      </div>
    </PageContainer>
  );
}

export function TermsPage() {
  return (
    <PageContainer title="Terms of Service" subtitle="Last Updated: November 2026">
      <p>By using the NORO Parcel Delivery Management System, you agree to comply with our delivery terms, prohibited item restrictions, and cancellation refund guidelines. Deliveries that have already reached 'Picked Up' or 'In Transit' status cannot be cancelled without operations dispatch approval.</p>
    </PageContainer>
  );
}

export function PrivacyPage() {
  return (
    <PageContainer title="Privacy Policy" subtitle="Last Updated: November 2026">
      <p>NORO is committed to securing personal data. GPS coordinates are collected strictly for active delivery routing and tracking. Sensitive payment card numbers or CVVs are never stored on NORO servers; all transactions are tokenized via Razorpay.</p>
    </PageContainer>
  );
}
