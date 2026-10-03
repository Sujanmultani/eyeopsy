import Link from "next/link";
import { Mail, Phone, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-[#0B2A5B]">
                eyeopsy<span className="text-[#F26A21]">.</span>
              </span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Care for Your Vision. Dedicated B2B optical supply chain platform connecting certified optical stores with quality eyewear and lens care products.
            </p>
            <div className="text-xs text-slate-400">
              Mandvi, Gujarat, India
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">
              Explore
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="#services" className="hover:text-[#0B2A5B] transition-colors">
                  Eye Care Solutions
                </Link>
              </li>
              <li>
                <Link href="#services" className="hover:text-[#0B2A5B] transition-colors">
                  Eyewear Collections
                </Link>
              </li>
              <li>
                <Link href="#services" className="hover:text-[#0B2A5B] transition-colors">
                  Contact Lenses
                </Link>
              </li>
              <li>
                <Link href="#lenzglow" className="hover:text-[#0B2A5B] transition-colors">
                  LENZGLOW Cleaner
                </Link>
              </li>
            </ul>
          </div>

          {/* For Merchants */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">
              For Retailers
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/merchant/signup" className="hover:text-[#F26A21] font-medium transition-colors">
                  Become an Approved Merchant
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#0B2A5B] transition-colors">
                  Merchant Portal Login
                </Link>
              </li>
              <li>
                <Link href="/merchant/application-status" className="hover:text-[#0B2A5B] transition-colors">
                  Track Application Status
                </Link>
              </li>
              <li>
                <span className="text-xs text-slate-400">
                  Bulk Pricing & GST Invoicing Available
                </span>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">
              Contact Us
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2.5 text-slate-600">
                <Phone className="w-4 h-4 text-[#F26A21] flex-shrink-0" />
                <span>+91 99099 34786</span>
              </li>
              <li className="flex items-center gap-2.5 text-slate-600">
                <Mail className="w-4 h-4 text-[#F26A21] flex-shrink-0" />
                <span>eye.opsycare@gmail.com</span>
              </li>
              <li className="flex items-start gap-2.5 text-slate-600">
                <MapPin className="w-4 h-4 text-[#F26A21] flex-shrink-0 mt-0.5" />
                <span>Mandvi, Kutch, Gujarat - 370465</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} EYEOPSY Optical Care Platform. All rights reserved.</p>
          <div className="flex space-x-6">
            <span>GST Registered B2B Platform</span>
            <span>Made with Care in Gujarat</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
