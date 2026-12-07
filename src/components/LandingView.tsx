import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Dumbbell, Mail, MapPin, Phone } from 'lucide-react';
import { api } from '../api';
import type { LandingData } from '../types';

interface LandingViewProps {
  onOpenLogin: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({ onOpenLogin }) => {
  const [data, setData] = useState<LandingData | null>(null);
  const [contactSent, setContactSent] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');

  useEffect(() => {
    api.getLandingData().then(setData).catch(() => {});
  }, []);

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSent(true);
    setContactName('');
    setContactEmail('');
    setContactMsg('');
  };

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F8FAFC]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#232B3B] bg-[#0B0D12]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="font-display text-2xl font-bold tracking-[0.06em] whitespace-nowrap shrink-0">
            <span className="text-orange-500">FIT</span>ZONE
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#CBD5E1]">
            <a href="#about" className="hover:text-white transition-colors whitespace-nowrap shrink-0">About</a>
            <a href="#services" className="hover:text-white transition-colors whitespace-nowrap shrink-0">Services</a>
            <a href="#plans" className="hover:text-white transition-colors whitespace-nowrap shrink-0">Plans</a>
            <a href="#trainers" className="hover:text-white transition-colors whitespace-nowrap shrink-0">Trainers</a>
            <a href="#contact" className="hover:text-white transition-colors whitespace-nowrap shrink-0">Contact</a>
          </nav>

          <button
            onClick={onOpenLogin}
            className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 hover:opacity-95 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-orange-500/20"
          >
            Admin Login
          </button>
        </div>
      </header>

      {/* Hero Section with Full Gym Photography */}
      <section id="top" className="relative min-h-[84vh] flex items-center overflow-hidden border-b border-[#232B3B]">
        <img
          src="/src/assets/images/fitzone_hero_landing_1796663401328.jpg"
          alt="FITZONE strength and conditioning training floor"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12] via-[#0B0D12]/80 to-[#0B0D12]/35" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-20 w-full">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wider text-orange-400 uppercase mb-4">
              FITZONE – Smart Gym Management System
            </p>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08] mb-6"
              style={{ textWrap: 'balance' }}
            >
              TRANSFORM YOUR BODY, TRANSFORM YOUR LIFE.
            </h1>
            <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed mb-8 max-w-xl">
              Calibrated Olympic lifting platforms, turf conditioning lanes, certified coaching staff,
              and real-time membership tracking engineered for consistent athletic results.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#plans"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold text-sm shadow-lg shadow-orange-500/25 hover:opacity-95 transition-opacity"
              >
                Explore Membership Plans
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/25 bg-black/40 hover:bg-black/65 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Open Admin Portal
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 mt-12 pt-8 border-t border-white/15 max-w-lg">
              <div>
                <div className="font-display text-2xl font-bold text-white tabular-nums">14,000</div>
                <div className="text-xs text-[#94A3B8]">Sq Ft Training Floor</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-orange-400 tabular-nums">4 Coaches</div>
                <div className="text-xs text-[#94A3B8]">Certified Specialists</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-white tabular-nums">5 AM – 11 PM</div>
                <div className="text-xs text-[#94A3B8]">Daily Club Access</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Gym Section */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-2xl overflow-hidden border border-[#232B3B]">
              <img
                src="/src/assets/images/fitzone_dashboard_banner_1796663401250.jpg"
                alt="FITZONE calibrated dumbbell and kettlebell zone"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-2">
              About FITZONE
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mb-4">
              Commercial-Grade Training Backed by Smart Club Operations
            </h2>
            <p className="text-[15px] text-[#94A3B8] leading-relaxed mb-6">
              Every detail at FITZONE is built around measurable progression—from competition-grade
              power racks and turf sprint lanes to automated digital attendance, workout splits,
              nutrition logs, and transparent membership renewals.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#141821] border border-[#232B3B] p-4">
                <div className="font-display font-semibold text-white">Strength &amp; Conditioning</div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Calibrated Olympic barbells, squat stations, and metabolic sled turf.
                </p>
              </div>
              <div className="rounded-xl bg-[#141821] border border-[#232B3B] p-4">
                <div className="font-display font-semibold text-white">Structured Coaching</div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Weekly workout schedules, meal macros, and BMI progress checks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Services Section */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 border-t border-[#232B3B]">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-2">
            Our Services
          </p>
          <h2 className="font-display text-3xl font-bold text-white">
            Training Zones &amp; Coaching Programs
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-[#141821] border border-[#232B3B] overflow-hidden">
            <img
              src="/src/assets/images/fitzone_workout_strength_1796663403023.jpg"
              alt="Powerlifting and barbell strength training"
              referrerPolicy="no-referrer"
              className="w-full h-52 object-cover"
            />
            <div className="p-6">
              <h3 className="font-display text-xl font-semibold text-white">01. Barbell &amp; Strength</h3>
              <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                Dedicated deadlift platforms, competition benches, and progressive hypertrophy splits coached by CSCS specialists.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#141821] border border-[#232B3B] overflow-hidden">
            <img
              src="/src/assets/images/fitzone_workout_cardio_1796663402565.jpg"
              alt="HIIT battle ropes and conditioning turf"
              referrerPolicy="no-referrer"
              className="w-full h-52 object-cover"
            />
            <div className="p-6">
              <h3 className="font-display text-xl font-semibold text-white">02. HIIT &amp; Turf Conditioning</h3>
              <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                High-output battle ropes, prowler sled lanes, and interval conditioning designed to build anaerobic stamina.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#141821] border border-[#232B3B] overflow-hidden">
            <img
              src="/src/assets/images/fitzone_login_backdrop_1796662445691.jpg"
              alt="Personal coaching and nutrition programming"
              referrerPolicy="no-referrer"
              className="w-full h-52 object-cover"
            />
            <div className="p-6">
              <h3 className="font-display text-xl font-semibold text-white">03. Diet &amp; BMI Programming</h3>
              <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                Daily calorie and protein blueprints paired with weekly workout plans and regular body composition metrics.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Membership Plans Section */}
      <section id="plans" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 border-t border-[#232B3B]">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-2">
            Membership Plans
          </p>
          <h2 className="font-display text-3xl font-bold text-white">
            Transparent Plans Built for Commitment
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data?.plans || []).map((plan) => (
            <div
              key={plan.plan_id}
              className="rounded-2xl bg-[#141821] border border-[#232B3B] overflow-hidden flex flex-col justify-between"
            >
              <div>
                {plan.image_url && (
                  <img
                    src={plan.image_url}
                    alt={plan.plan_name}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover"
                  />
                )}
                <div className="p-5">
                  <div className="text-xs font-mono text-orange-400">{plan.duration_days} Days Access</div>
                  <h3 className="font-display text-xl font-semibold text-white mt-1">{plan.plan_name}</h3>
                  <div className="mt-3 font-display text-3xl font-bold text-white tabular-nums">
                    ₹{plan.price.toLocaleString('en-IN')}
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-2.5 leading-relaxed">{plan.description}</p>
                  <ul className="mt-4 space-y-2 text-xs text-[#CBD5E1]">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span>Full Floor &amp; Cardio Access</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span>{plan.includes_pt ? 'Includes Personal Coaching' : 'Group Mobility Clinic'}</span>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="p-5 pt-0">
                <button
                  onClick={onOpenLogin}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
                >
                  Enroll at Front Desk
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Professional Trainers Section */}
      <section id="trainers" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 border-t border-[#232B3B]">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-2">
            Professional Trainers
          </p>
          <h2 className="font-display text-3xl font-bold text-white">
            Meet Our Certified Coaching Team
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data?.trainers || []).map((t) => (
            <div key={t.trainer_id} className="rounded-2xl bg-[#141821] border border-[#232B3B] overflow-hidden">
              {t.avatar_url ? (
                <img
                  src={t.avatar_url}
                  alt={t.full_name}
                  referrerPolicy="no-referrer"
                  className="w-full h-60 object-cover"
                />
              ) : (
                <div className="w-full h-60 bg-[#1C222E] flex items-center justify-center">
                  <Dumbbell className="w-8 h-8 text-[#64748B]" />
                </div>
              )}
              <div className="p-5">
                <h3 className="font-display text-lg font-semibold text-white">{t.full_name}</h3>
                <div className="text-xs text-orange-400 font-medium mt-0.5">{t.specialty}</div>
                <div className="mt-2 text-xs text-[#94A3B8]">
                  {t.certification} · {t.experience_years}+ yrs experience
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 border-t border-[#232B3B]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">Contact Us</p>
            <h2 className="font-display text-3xl font-bold text-white">Visit the FITZONE Club</h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Schedule a facility tour, consult with a strength coach, or sign in to the administrator console.
            </p>
            <div className="space-y-3 pt-2 text-sm text-[#CBD5E1]">
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                <span>42 Performance Avenue, Indiranagar, Bengaluru 560038</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-orange-400 shrink-0" />
                <span className="font-mono">+91 98100 40000</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-orange-400 shrink-0" />
                <span>desk@fitzone.in</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#141821] border border-[#232B3B] p-6 sm:p-8">
            <h3 className="font-display text-xl font-semibold text-white mb-4">Request a Free Club Trial</h3>
            <form onSubmit={handleContact} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Your Full Name"
                className="rounded-lg bg-[#0B0D12] border border-[#232B3B] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
              />
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Email Address"
                className="rounded-lg bg-[#0B0D12] border border-[#232B3B] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
              />
              <textarea
                rows={3}
                required
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Fitness goals or preferred membership plan..."
                className="sm:col-span-2 rounded-lg bg-[#0B0D12] border border-[#232B3B] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
              />
              <div className="sm:col-span-2 flex items-center justify-between gap-4">
                {contactSent ? (
                  <span className="text-xs text-emerald-400">
                    Trial inquiry recorded. Our front desk will contact you shortly.
                  </span>
                ) : (
                  <span className="text-xs text-[#94A3B8]">Open daily 5:00 AM – 11:00 PM</span>
                )}
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Submit Inquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#232B3B] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <span className="font-display font-bold text-sm text-white">
            <span className="text-orange-500">FIT</span>ZONE
          </span>
          <span>FITZONE – Smart Gym Management System · PHP, MySQL &amp; Relational DBMS</span>
        </div>
      </footer>
    </div>
  );
};
