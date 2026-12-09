import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, User, LogOut, UserCircle, Settings, Plus, MapPin, ChevronDown, Shield, MessageCircle, ShoppingBag, Heart, LayoutDashboard, Search } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useAccount } from '../context/AccountContext';
import { useTheme } from '../context/ThemeContext';
import { getUnreadCountApi } from '../config/api';
import { FEATURE_TOURS_ENABLED, FEATURE_AGENCIES_ENABLED, FEATURE_ENQUIRIES_ENABLED, FEATURE_EVENTS_ENABLED } from '../config/features';
import { useCart } from '../context/CartContext';
import { useUnread } from '../context/UnreadContext';
import { TOUR_CATEGORIES, REGIONS } from '../data/destinations';

function CartButton({ className, onOpen }) {
  const { itemCount, openCart } = useCart();
  const label = itemCount > 0 ? `Shopping cart, ${itemCount} items` : 'Shopping cart';
  return (
    <button
      type="button"
      onClick={() => {
        if (onOpen) onOpen();
        openCart();
      }}
      className={`relative ${className}`}
      aria-label={label}
    >
      <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
      {itemCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">
          {itemCount > 99 ? '99+' : itemCount}
        </span>
      )}
    </button>
  );
}

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [thingsOpen, setThingsOpen] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const liveUnread = useUnread();
  const badgeCount = FEATURE_ENQUIRIES_ENABLED ? liveUnread.total : unreadMessages;
  const { isAuthenticated, user, token, logout } = useAuth();
  const { mode, can } = useAccount();
  const { theme } = useTheme();
  const location = useLocation();
  const profileDropdownRef = useRef(null);
  const exploreRef = useRef(null);
  const thingsRef = useRef(null);
  const exploreActive = location.pathname.startsWith('/tours')
    || location.pathname.startsWith('/tour')
    || location.pathname.startsWith('/destinations');

  useEffect(() => {
    if (FEATURE_ENQUIRIES_ENABLED || !isAuthenticated || !token) {
      if (!isAuthenticated) setUnreadMessages(0);
      return undefined;
    }
    getUnreadCountApi(token)
      .then((res) => setUnreadMessages(res.unreadCount ?? 0))
      .catch(() => setUnreadMessages(0));
    return undefined;
  }, [isAuthenticated, token]);

  const navigation = [
    ...(FEATURE_TOURS_ENABLED ? [{
      name: 'Regions',
      href: '/#regions',
      activePrefix: ['/destinations'],
      children: REGIONS.map((region) => ({ name: region.name, href: `/destinations/${region.slug}` })),
    }] : []),
    ...(FEATURE_EVENTS_ENABLED ? [{ name: 'Events', href: '/events' }] : []),
    { name: 'Journal', href: '/articles' },
    { name: 'Shop Tea', href: '/shop' },
    { name: 'Contact Us', href: '/contact' },
  ];

  const itemActive = (item) => {
    const prefixes = item.activePrefix || [item.href];
    return prefixes.some((prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`));
  };

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setIsProfileDropdownOpen(false);
      }
      if (exploreRef.current && !exploreRef.current.contains(event.target)) {
        setExploreOpen(false);
      }
      if (thingsRef.current && !thingsRef.current.contains(event.target)) {
        setThingsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setIsProfileDropdownOpen(false);
    setIsOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 bg-sand/95 px-3 py-3 backdrop-blur sm:px-6">
      <div className="mx-auto max-w-7xl rounded-full border border-gray-200 bg-white shadow-sm">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 px-3 py-1.5 sm:gap-x-3 sm:px-5">
          <Link to="/" className="flex shrink-0 items-center" aria-label="Sea & Tea home">
            <picture>
              <source
                srcSet={theme === 'dark' ? '/images/logo-on-dark.webp' : '/images/logo.webp'}
                type="image/webp"
              />
              <img
                src={theme === 'dark' ? '/images/logo-on-dark.png' : '/images/logo.png'}
                alt="Sea & Tea"
                width={650}
                height={240}
                decoding="async"
                className="h-10 w-auto sm:h-11"
              />
            </picture>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center justify-center lg:flex">
            <div className="flex items-center">
              {FEATURE_TOURS_ENABLED ? (
                <div className="relative" ref={exploreRef}>
                  <button
                    type="button"
                    onClick={() => setExploreOpen((open) => !open)}
                    className={`inline-flex min-h-12 items-center gap-1 whitespace-nowrap px-2 text-sm font-semibold xl:px-3 ${
                      exploreActive || exploreOpen ? 'text-primary-900' : 'text-primary-700 hover:text-primary-900'
                    }`}
                    aria-expanded={exploreOpen}
                    aria-haspopup="true"
                  >
                    Explore
                    <ChevronDown className={`h-4 w-4 transition-transform ${exploreOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {exploreOpen && (
                    <div className="absolute left-0 mt-2 w-56 rounded-2xl border border-gray-100 bg-white py-2 shadow-xl z-50">
                      <Link
                        to="/tours"
                        className="block min-h-12 px-4 py-3 text-sm font-semibold text-primary-900 hover:bg-sand"
                        onClick={() => setExploreOpen(false)}
                      >
                        All experiences
                      </Link>
                      {TOUR_CATEGORIES.map((category) => (
                        <Link
                          key={category.value}
                          to={`/tours?category=${category.value}`}
                          className="block min-h-12 px-4 py-3 text-sm text-primary-800 hover:bg-sand"
                          onClick={() => setExploreOpen(false)}
                        >
                          {category.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `inline-flex min-h-12 items-center whitespace-nowrap px-2 text-sm font-semibold xl:px-3 ${isActive ? 'text-primary-900' : 'text-primary-700 hover:text-primary-900'}`
                  }
                >
                  Home
                </NavLink>
              )}
              {navigation.map((item) => (
                item.children?.length ? (
                  <div key={item.name} className="relative flex items-center" ref={thingsRef}>
                    <NavLink
                      to={item.href}
                      className={`inline-flex min-h-12 items-center whitespace-nowrap px-2 text-sm font-semibold xl:px-3 ${
                        itemActive(item) || thingsOpen ? 'text-primary-900' : 'text-primary-700 hover:text-primary-900'
                      }`}
                      onClick={() => {
                        setThingsOpen(false);
                        if (location.pathname === '/' && item.href === '/#regions') {
                          document.getElementById('regions')?.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                    >
                      {item.name}
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => setThingsOpen((open) => !open)}
                      className={`inline-flex h-12 w-12 items-center justify-center ${
                        itemActive(item) || thingsOpen ? 'text-primary-900' : 'text-primary-700 hover:text-primary-900'
                      }`}
                      aria-expanded={thingsOpen}
                      aria-haspopup="true"
                      aria-label={`${item.name} menu`}
                    >
                      <ChevronDown className={`h-4 w-4 transition-transform ${thingsOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {thingsOpen && (
                      <div className="absolute left-0 top-full z-50 mt-2 max-h-80 w-64 overflow-y-auto rounded-2xl border border-gray-100 bg-white py-2 shadow-xl">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            to={child.href}
                            className="block min-h-12 px-4 py-3 text-sm text-primary-800 hover:bg-sand"
                            onClick={() => setThingsOpen(false)}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={({ isActive }) =>
                      `inline-flex min-h-12 items-center whitespace-nowrap px-2 text-sm font-semibold transition-colors duration-200 xl:px-3 ${
                        isActive
                          ? 'text-primary-900'
                          : 'text-primary-700 hover:text-primary-900'
                      }`
                    }
                  >
                    {item.name}
                  </NavLink>
                )
              ))}
            </div>
          </div>

          {/* Auth Buttons + Cart */}
          <div className="hidden shrink-0 items-center justify-end gap-2 lg:flex xl:gap-3">
            <ThemeToggle />
            <span className="hidden h-6 w-px bg-gray-200 xl:block" aria-hidden="true" />
            <Link
              to="/shop"
              className="hidden h-12 w-12 items-center justify-center text-primary-800 hover:text-primary-600 xl:flex"
              aria-label="Search the shop"
            >
              <Search className="h-5 w-5" strokeWidth={1.75} />
            </Link>
            {FEATURE_TOURS_ENABLED && (
              <Link
                to="/wishlist"
                className="flex h-12 w-12 items-center justify-center text-primary-800 hover:text-primary-600 transition-colors"
                aria-label="Wishlist"
              >
                <Heart className="h-5 w-5" strokeWidth={1.75} />
              </Link>
            )}
            <CartButton className="flex h-12 w-12 items-center justify-center text-primary-800 hover:text-primary-600" />
            {user?.role !== 'GUIDE' && user?.role !== 'ADMIN' && (
              <Link
                to={isAuthenticated ? '/guide-profile' : '/register?type=guide'}
                className="inline-flex min-h-12 items-center whitespace-nowrap px-2 text-sm font-semibold text-primary-800 hover:text-primary-600"
              >
                Become a guide
              </Link>
            )}
            {isAuthenticated ? (
              <div className="relative" ref={profileDropdownRef}>
                <button
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className="flex min-h-12 items-center space-x-2 rounded-xl px-4 text-sm font-semibold text-gray-800 transition-all duration-300 hover:bg-gray-100 hover:text-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                >
                  {user?.profilePictureUrl ? (
                    <img
                      src={user.profilePictureUrl}
                      alt="Profile"
                      className="h-8 w-8 rounded-full object-cover border-2 border-primary-200"
                    />
                  ) : (
                    <UserCircle className="h-5 w-5 text-primary-600" />
                  )}
                  <span>{user?.firstName || user?.email || 'User'}</span>
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isProfileDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Profile Dropdown Menu */}
                {isProfileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-72 glass rounded-2xl shadow-2xl py-2 z-50 border border-white/20 animate-fade-in animate-scale-in">
                    {/* User Info */}
                    <div className="px-5 py-4 border-b border-white/10 bg-gray-50 rounded-t-2xl">
                      <div className="flex items-center space-x-3">
                        {user?.profilePictureUrl ? (
                          <img
                            src={user.profilePictureUrl}
                            alt="Profile"
                            className="h-12 w-12 rounded-full object-cover border-2 border-primary-200"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                            <UserCircle className="h-6 w-6 text-primary-600" />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {user?.firstName} {user?.lastName}
                          </p>
                          <p className="text-sm text-gray-500">{user?.email}</p>
                          <p className="text-xs text-primary-600 font-medium capitalize mt-1">
                            {user?.role || 'User'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Profile Management */}
                    <div className="py-1">
                      {user?.role === 'GUIDE' ? (
                        <Link
                          to="/profile"
                          className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2"
                          onClick={() => setIsProfileDropdownOpen(false)}
                        >
                          <Settings className="h-4 w-4 mr-3" />
                          My Profile
                        </Link>
                      ) : (
                        <Link
                          to="/profile"
                          className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2"
                          onClick={() => setIsProfileDropdownOpen(false)}
                        >
                          <User className="h-4 w-4 mr-3" />
                          My Profile
                        </Link>
                      )}
                      <Link
                        to="/messages"
                        className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2"
                        onClick={() => setIsProfileDropdownOpen(false)}
                      >
                        <MessageCircle className="h-4 w-4 mr-3" />
                        Inbox
                        {badgeCount > 0 && (
                          <span className="ml-auto rounded-full bg-primary-600 text-white text-xs font-semibold min-w-[1.25rem] h-5 flex items-center justify-center px-1.5">
                            {badgeCount > 99 ? '99+' : badgeCount}
                          </span>
                        )}
                      </Link>
                      {user?.role === 'GUIDE' && (
                        <Link
                          to="/guide/dashboard"
                          className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2"
                          onClick={() => setIsProfileDropdownOpen(false)}
                        >
                          <LayoutDashboard className="h-4 w-4 mr-3" />
                          Guide Dashboard
                        </Link>
                      )}
                      {user?.role === 'GUIDE' && (
                        <Link to="/guide/bookings" className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2" onClick={() => setIsProfileDropdownOpen(false)}>Bookings</Link>
                      )}
                      {user?.role === 'GUIDE' && (
                        <Link to="/guide/calendar" className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2" onClick={() => setIsProfileDropdownOpen(false)}>Calendar</Link>
                      )}
                      {user?.role === 'GUIDE' && (
                        <Link to="/guide/earnings" className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2" onClick={() => setIsProfileDropdownOpen(false)}>Earnings</Link>
                      )}
                      {FEATURE_AGENCIES_ENABLED && can('agency.view') && (
                        <Link to="/agency" className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2" onClick={() => setIsProfileDropdownOpen(false)}>Agency</Link>
                      )}
                      {user?.role === 'GUIDE' && FEATURE_TOURS_ENABLED && (
                        <>
                          <Link
                            to="/guide/tours"
                            className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2"
                            onClick={() => setIsProfileDropdownOpen(false)}
                          >
                            <MapPin className="h-4 w-4 mr-3" />
                            My Tours
                          </Link>
                          <Link
                            to="/create-tour"
                            className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2"
                            onClick={() => setIsProfileDropdownOpen(false)}
                          >
                            <Plus className="h-4 w-4 mr-3" />
                            Create New Tour
                          </Link>
                        </>
                      )}

                      {user?.role === 'ADMIN' && (
                        <>
                          <div className="border-t border-gray-100 my-1"></div>
                          <Link
                            to="/admin"
                            className="flex items-center px-5 py-3 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-600 transition-all duration-200 rounded-lg mx-2"
                            onClick={() => setIsProfileDropdownOpen(false)}
                          >
                            <Shield className="h-4 w-4 mr-3" />
                            Admin Dashboard
                          </Link>
                        </>
                      )}
                    </div>

                    {/* Logout */}
                    <div className="border-t border-white/10 py-1 mt-1">
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-5 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 transition-all duration-200 rounded-lg mx-2 font-semibold"
                      >
                        <LogOut className="h-4 w-4 mr-3" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-12 shrink-0 items-center whitespace-nowrap px-2 text-sm font-semibold text-primary-800 hover:text-primary-600"
                >
                  <User className="h-4 w-4 mr-1.5" />
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn-primary inline-flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm"
                >
                  <User className="h-4 w-4" />
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile: cart + menu */}
          <div className="col-start-3 row-start-1 flex items-center space-x-3 lg:hidden">
            <ThemeToggle />
            <CartButton onOpen={() => setIsOpen(false)} className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-primary-800" />
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex h-12 w-12 items-center justify-center rounded-full text-gray-800 hover:text-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div id="mobile-navigation" className="animate-fade-in lg:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 glass border-t border-white/20 backdrop-blur-xl">
            {FEATURE_TOURS_ENABLED ? (
              <Link
                to="/tours"
                className="text-gray-700 hover:text-primary-600 block px-4 py-3 rounded-xl text-base font-semibold"
                onClick={() => setIsOpen(false)}
              >
                Explore
              </Link>
            ) : (
              <Link
                to="/"
                className="text-gray-700 hover:text-primary-600 block px-4 py-3 rounded-xl text-base font-semibold"
                onClick={() => setIsOpen(false)}
              >
                Home
              </Link>
            )}
            {navigation.map((item) => (
              <React.Fragment key={item.name}>
                <Link
                  to={item.href}
                  className="text-gray-700 hover:text-primary-600 block px-4 py-3 rounded-xl text-base font-semibold transition-all duration-300 hover:bg-gray-100"
                  onClick={() => setIsOpen(false)}
                >
                  {item.name}
                </Link>
                {item.children?.map((child) => (
                  <Link
                    key={child.href}
                    to={child.href}
                    className="text-gray-600 hover:text-primary-600 block px-8 py-2 rounded-xl text-sm font-semibold transition-all duration-300 hover:bg-gray-100"
                    onClick={() => setIsOpen(false)}
                  >
                    {child.name}
                  </Link>
                ))}
              </React.Fragment>
            ))}
            {FEATURE_TOURS_ENABLED && (
              <Link
                to="/wishlist"
                className="text-gray-700 hover:text-primary-600 block px-4 py-3 rounded-xl text-base font-semibold"
                onClick={() => setIsOpen(false)}
              >
                Wishlist
              </Link>
            )}
            <div className="pt-4 space-y-2">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center space-x-3 px-3 py-2">
                    {user?.profilePictureUrl ? (
                      <img
                        src={user.profilePictureUrl}
                        alt="Profile"
                        className="h-8 w-8 rounded-full object-cover border-2 border-primary-200"
                      />
                    ) : (
                      <UserCircle className="h-5 w-5 text-primary-600" />
                    )}
                    <span className="text-base font-medium text-gray-700">
                      {user?.firstName || user?.email || 'User'}
                    </span>
                  </div>
                  
                  {/* Profile Management */}
                  <Link
                    to="/profile"
                    className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                    onClick={() => setIsOpen(false)}
                  >
                    <User className="h-4 w-4 inline mr-2" />
                    My Profile
                  </Link>
                  {user?.role !== 'GUIDE' && user?.role !== 'ADMIN' && (
                    <Link
                      to="/guide-profile"
                      className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                      onClick={() => setIsOpen(false)}
                    >
                      Become a guide
                    </Link>
                  )}
                  <Link
                    to="/messages"
                    className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                    onClick={() => setIsOpen(false)}
                  >
                    <MessageCircle className="h-4 w-4 inline mr-2" />
                    Inbox
                    {badgeCount > 0 && (
                      <span className="ml-2 rounded-full bg-primary-600 text-white text-xs font-semibold px-1.5">
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </span>
                    )}
                  </Link>
                  {user?.role === 'GUIDE' && (
                    <>
                      <Link
                        to="/guide/dashboard"
                        className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                        onClick={() => setIsOpen(false)}
                      >
                        <LayoutDashboard className="h-4 w-4 inline mr-2" />
                        Guide Dashboard
                      </Link>
                      <Link to="/guide/bookings" className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium" onClick={() => setIsOpen(false)}>Bookings</Link>
                      <Link to="/guide/calendar" className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium" onClick={() => setIsOpen(false)}>Calendar</Link>
                      <Link to="/guide/earnings" className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium" onClick={() => setIsOpen(false)}>Earnings</Link>
                      {FEATURE_AGENCIES_ENABLED && (mode === 'AGENCY_OWNER' || mode === 'AGENCY_MANAGER' || mode === 'AGENCY_GUIDE') && (
                        <Link to="/agency" className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium" onClick={() => setIsOpen(false)}>Agency</Link>
                      )}
                      <Link
                        to="/guide-profile"
                        className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                        onClick={() => setIsOpen(false)}
                      >
                        <Settings className="h-4 w-4 inline mr-2" />
                        Guide Profile
                      </Link>
                      {FEATURE_TOURS_ENABLED && (
                        <>
                          <Link
                            to="/guide/tours"
                            className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                            onClick={() => setIsOpen(false)}
                          >
                            <MapPin className="h-4 w-4 inline mr-2" />
                            My Tours
                          </Link>
                          <Link
                            to="/create-tour"
                            className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                            onClick={() => setIsOpen(false)}
                          >
                            <Plus className="h-4 w-4 inline mr-2" />
                            Create New Tour
                          </Link>
                        </>
                      )}
                    </>
                  )}

                  {user?.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                      onClick={() => setIsOpen(false)}
                    >
                      <Shield className="h-4 w-4 inline mr-2" />
                      Admin Dashboard
                    </Link>
                  )}
                  
                  <button
                    onClick={handleLogout}
                    className="text-gray-700 hover:text-red-600 block w-full text-left px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                  >
                    <LogOut className="h-5 w-5 inline mr-2" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  {user?.role !== 'GUIDE' && user?.role !== 'ADMIN' && (
                    <Link
                      to={isAuthenticated ? '/guide-profile' : '/register?type=guide'}
                      className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                      onClick={() => setIsOpen(false)}
                    >
                      Become a guide
                    </Link>
                  )}
                  <Link
                    to="/login"
                    className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200"
                    onClick={() => setIsOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="btn-primary block text-center"
                    onClick={() => setIsOpen(false)}
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

