'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { locales, localeNames, getLocaleDirection } from '@/i18n.config';
import { SupportedLocale } from '@/types';

interface LanguageSwitcherProps {
  className?: string;
  compact?: boolean;
  showFlags?: boolean;
}

// Flag emojis for each locale
const localeFlags: Record<SupportedLocale, string> = {
  en: '🇺🇸',
  es: '🇪🇸',
  de: '🇩🇪',
  fr: '🇫🇷',
  it: '🇮🇹',
  nl: '🇳🇱',
  pt: '🇧🇷',
  ja: '🇯🇵',
  ko: '🇰🇷',
  ar: '🇦🇪',
};

export function LanguageSwitcher({ 
  className = '', 
  compact = false,
  showFlags = true 
}: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentLocale = useLocale() as SupportedLocale;
  
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle locale change
  const handleLocaleChange = (newLocale: SupportedLocale) => {
    setIsOpen(false);
    
    // Create new path with the new locale
    const newPath = pathname.replace(`/${currentLocale}`, `/${newLocale}`);
    
    // Update the URL
    router.push(newPath);
  };

  // Get current locale display info
  const currentFlag = showFlags ? localeFlags[currentLocale] : '';
  const currentName = compact ? currentLocale.toUpperCase() : localeNames[currentLocale];
  const isRtl = getLocaleDirection(currentLocale) === 'rtl';

  if (compact) {
    return (
      <div className={`relative ${className}`} ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-md"
          aria-label="Select language"
          aria-expanded={isOpen}
        >
          {showFlags && <span className="text-lg">{currentFlag}</span>}
          <span>{currentName}</span>
          <svg
            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {isOpen && (
          <div 
            className={`absolute top-full mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50 ${
              isRtl ? 'right-0' : 'left-0'
            }`}
            role="menu"
          >
            {locales.map((locale) => (
              <button
                key={locale}
                onClick={() => handleLocaleChange(locale)}
                className={`flex items-center gap-3 w-full px-4 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none first:rounded-t-md last:rounded-b-md ${
                  locale === currentLocale ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'
                }`}
                role="menuitem"
                dir={getLocaleDirection(locale)}
              >
                {showFlags && (
                  <span className="text-lg" role="img" aria-label={`${localeNames[locale]} flag`}>
                    {localeFlags[locale]}
                  </span>
                )}
                <span>{localeNames[locale]}</span>
                {locale === currentLocale && (
                  <svg className="w-4 h-4 ml-auto text-blue-700" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Full language grid for larger displays
  return (
    <div className={`${className}`}>
      <div className="grid grid-cols-5 gap-2">
        {locales.map((locale) => {
          const isActive = locale === currentLocale;
          return (
            <button
              key={locale}
              onClick={() => handleLocaleChange(locale)}
              className={`flex flex-col items-center p-3 rounded-lg border transition-all duration-200 ${
                isActive
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
              }`}
              title={localeNames[locale]}
              dir={getLocaleDirection(locale)}
            >
              {showFlags && (
                <span className="text-2xl mb-1" role="img" aria-label={`${localeNames[locale]} flag`}>
                  {localeFlags[locale]}
                </span>
              )}
              <span className="text-xs font-medium">
                {locale.toUpperCase()}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default LanguageSwitcher;