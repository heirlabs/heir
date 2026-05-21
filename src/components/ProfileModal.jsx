import React, { useState, useEffect } from 'react';
import { X, Save, User, MapPin, ChevronDown } from 'lucide-react';
import { VaultService } from '../services/vault';

// Comprehensive country list with display names
const COUNTRIES = [
  { value: '', label: 'Select your country...' },
  { value: 'united-states', label: '🇺🇸 United States' },
  { value: 'united-kingdom', label: '🇬🇧 United Kingdom' },
  { value: 'canada', label: '🇨🇦 Canada' },
  { value: 'australia', label: '🇦🇺 Australia' },
  { value: 'germany', label: '🇩🇪 Germany' },
  { value: 'france', label: '🇫🇷 France' },
  { value: 'italy', label: '🇮🇹 Italy' },
  { value: 'spain', label: '🇪🇸 Spain' },
  { value: 'netherlands', label: '🇳🇱 Netherlands' },
  { value: 'switzerland', label: '🇨🇭 Switzerland' },
  { value: 'uae', label: '🇦🇪 United Arab Emirates' },
  { value: 'saudi-arabia', label: '🇸🇦 Saudi Arabia' },
  { value: 'qatar', label: '🇶🇦 Qatar' },
  { value: 'singapore', label: '🇸🇬 Singapore' },
  { value: 'hong-kong', label: '🇭🇰 Hong Kong' },
  { value: 'japan', label: '🇯🇵 Japan' },
  { value: 'south-korea', label: '🇰🇷 South Korea' },
  { value: 'china', label: '🇨🇳 China' },
  { value: 'india', label: '🇮🇳 India' },
  { value: 'brazil', label: '🇧🇷 Brazil' },
  { value: 'mexico', label: '🇲🇽 Mexico' },
  { value: 'argentina', label: '🇦🇷 Argentina' },
  { value: 'south-africa', label: '🇿🇦 South Africa' },
  { value: 'nigeria', label: '🇳🇬 Nigeria' },
  { value: 'egypt', label: '🇪🇬 Egypt' },
  { value: 'israel', label: '🇮🇱 Israel' },
  { value: 'turkey', label: '🇹🇷 Turkey' },
  { value: 'russia', label: '🇷🇺 Russia' },
  { value: 'poland', label: '🇵🇱 Poland' },
  { value: 'sweden', label: '🇸🇪 Sweden' },
  { value: 'norway', label: '🇳🇴 Norway' },
  { value: 'denmark', label: '🇩🇰 Denmark' },
  { value: 'finland', label: '🇫🇮 Finland' },
  { value: 'austria', label: '🇦🇹 Austria' },
  { value: 'belgium', label: '🇧🇪 Belgium' },
  { value: 'portugal', label: '🇵🇹 Portugal' },
  { value: 'ireland', label: '🇮🇪 Ireland' },
  { value: 'new-zealand', label: '🇳🇿 New Zealand' },
  { value: 'malaysia', label: '🇲🇾 Malaysia' },
  { value: 'thailand', label: '🇹🇭 Thailand' },
  { value: 'indonesia', label: '🇮🇩 Indonesia' },
  { value: 'philippines', label: '🇵🇭 Philippines' },
  { value: 'vietnam', label: '🇻🇳 Vietnam' },
  { value: 'pakistan', label: '🇵🇰 Pakistan' },
  { value: 'bangladesh', label: '🇧🇩 Bangladesh' },
  { value: 'kuwait', label: '🇰🇼 Kuwait' },
  { value: 'bahrain', label: '🇧🇭 Bahrain' },
  { value: 'oman', label: '🇴🇲 Oman' },
  { value: 'morocco', label: '🇲🇦 Morocco' },
  { value: 'kenya', label: '🇰🇪 Kenya' },
  { value: 'ghana', label: '🇬🇭 Ghana' },
  { value: 'other', label: '🌍 Other' }
];

const NATIONALITIES = [
  { value: '', label: 'Select your nationality...' },
  { value: 'American', label: '🇺🇸 American' },
  { value: 'British', label: '🇬🇧 British' },
  { value: 'Canadian', label: '🇨🇦 Canadian' },
  { value: 'Australian', label: '🇦🇺 Australian' },
  { value: 'German', label: '🇩🇪 German' },
  { value: 'French', label: '🇫🇷 French' },
  { value: 'Italian', label: '🇮🇹 Italian' },
  { value: 'Spanish', label: '🇪🇸 Spanish' },
  { value: 'Dutch', label: '🇳🇱 Dutch' },
  { value: 'Swiss', label: '🇨🇭 Swiss' },
  { value: 'Emirati', label: '🇦🇪 Emirati' },
  { value: 'Saudi', label: '🇸🇦 Saudi' },
  { value: 'Qatari', label: '🇶🇦 Qatari' },
  { value: 'Singaporean', label: '🇸🇬 Singaporean' },
  { value: 'Japanese', label: '🇯🇵 Japanese' },
  { value: 'Korean', label: '🇰🇷 Korean' },
  { value: 'Chinese', label: '🇨🇳 Chinese' },
  { value: 'Indian', label: '🇮🇳 Indian' },
  { value: 'Brazilian', label: '🇧🇷 Brazilian' },
  { value: 'Mexican', label: '🇲🇽 Mexican' },
  { value: 'Argentine', label: '🇦🇷 Argentine' },
  { value: 'South African', label: '🇿🇦 South African' },
  { value: 'Nigerian', label: '🇳🇬 Nigerian' },
  { value: 'Egyptian', label: '🇪🇬 Egyptian' },
  { value: 'Israeli', label: '🇮🇱 Israeli' },
  { value: 'Turkish', label: '🇹🇷 Turkish' },
  { value: 'Russian', label: '🇷🇺 Russian' },
  { value: 'Polish', label: '🇵🇱 Polish' },
  { value: 'Swedish', label: '🇸🇪 Swedish' },
  { value: 'Norwegian', label: '🇳🇴 Norwegian' },
  { value: 'Danish', label: '🇩🇰 Danish' },
  { value: 'Finnish', label: '🇫🇮 Finnish' },
  { value: 'Austrian', label: '🇦🇹 Austrian' },
  { value: 'Belgian', label: '🇧🇪 Belgian' },
  { value: 'Portuguese', label: '🇵🇹 Portuguese' },
  { value: 'Irish', label: '🇮🇪 Irish' },
  { value: 'Pakistani', label: '🇵🇰 Pakistani' },
  { value: 'Bangladeshi', label: '🇧🇩 Bangladeshi' },
  { value: 'Kuwaiti', label: '🇰🇼 Kuwaiti' },
  { value: 'Bahraini', label: '🇧🇭 Bahraini' },
  { value: 'Omani', label: '🇴🇲 Omani' },
  { value: 'Moroccan', label: '🇲🇦 Moroccan' },
  { value: 'Other', label: '🌍 Other' }
];

function ProfileModal({ isOpen, onClose, pin, initialProfile, onSave }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    nationality: '',
    jurisdiction: '',
    dateOfBirth: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  useEffect(() => {
    if (initialProfile) {
      setFormData({
        firstName: initialProfile.firstName || '',
        lastName: initialProfile.lastName || '',
        nationality: initialProfile.nationality || '',
        jurisdiction: initialProfile.jurisdiction || '',
        dateOfBirth: initialProfile.dateOfBirth ? new Date(initialProfile.dateOfBirth).toISOString().split('T')[0] : ''
      });
    }
  }, [initialProfile]);

  // Geo-location detection function
  const detectLocation = async () => {
    setIsDetectingLocation(true);
    try {
      // Use a free IP geolocation API
      const response = await fetch('https://ipapi.co/json/');
      if (response.ok) {
        const data = await response.json();
        // Map country code to our country list
        const countryMap = {
          'US': 'united-states',
          'GB': 'united-kingdom',
          'CA': 'canada',
          'AU': 'australia',
          'DE': 'germany',
          'FR': 'france',
          'IT': 'italy',
          'ES': 'spain',
          'NL': 'netherlands',
          'CH': 'switzerland',
          'AE': 'uae',
          'SA': 'saudi-arabia',
          'QA': 'qatar',
          'SG': 'singapore',
          'HK': 'hong-kong',
          'JP': 'japan',
          'KR': 'south-korea',
          'CN': 'china',
          'IN': 'india',
          'BR': 'brazil',
          'MX': 'mexico',
          'AR': 'argentina',
          'ZA': 'south-africa',
          'NG': 'nigeria',
          'EG': 'egypt',
          'IL': 'israel',
          'TR': 'turkey',
          'RU': 'russia',
          'PL': 'poland',
          'SE': 'sweden',
          'NO': 'norway',
          'DK': 'denmark',
          'FI': 'finland',
          'AT': 'austria',
          'BE': 'belgium',
          'PT': 'portugal',
          'IE': 'ireland',
          'NZ': 'new-zealand',
          'MY': 'malaysia',
          'TH': 'thailand',
          'ID': 'indonesia',
          'PH': 'philippines',
          'VN': 'vietnam',
          'PK': 'pakistan',
          'BD': 'bangladesh',
          'KW': 'kuwait',
          'BH': 'bahrain',
          'OM': 'oman',
          'MA': 'morocco',
          'KE': 'kenya',
          'GH': 'ghana'
        };
        
        const detectedCountry = countryMap[data.country_code] || 'other';
        setFormData(prev => ({
          ...prev,
          jurisdiction: detectedCountry
        }));
      }
    } catch (err) {
      console.error('Failed to detect location:', err);
    } finally {
      setIsDetectingLocation(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const result = await VaultService.updateProfile(formData);
      if (result.success && result.profile) {
        onSave(result.profile);
        onClose();
      } else {
        setError(result.error || "Failed to save profile. Please try again.");
      }
    } catch (err) {
      console.error("Failed to update profile:", err);
      setError(err.message || "Failed to save profile. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200
    }} onClick={(e) => {
       if (e.target === e.currentTarget) onClose();
    }}>
      <div style={{ 
        textAlign: 'left', 
        padding: '2.5rem', 
        background: 'linear-gradient(135deg, #1a1a2e 0%, #0a0a0a 100%)', 
        borderRadius: '24px', 
        border: '1px solid rgba(255, 255, 255, 0.2)',
        maxWidth: '500px',
        width: '90%',
        boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
        position: 'relative'
      }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'transparent', border: 'none', color: '#ffffff', cursor: 'pointer' }}>
          <X size={24} />
        </button>

        <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: 'rgba(207, 181, 59, 0.1)', padding: '0.8rem', borderRadius: '50%' }}>
                <User size={24} color="#cfb53b" />
            </div>
            <h2 style={{ fontSize: '1.5rem', color: '#ffffff' }}>Profile Settings</h2>
        </div>
        
        <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)' }}>First Name</label>
                    <input 
                        type="text" 
                        required
                        value={formData.firstName}
                        onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                        style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)', color: '#ffffff' }}
                    />
                </div>
                <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)' }}>Last Name</label>
                    <input 
                        type="text" 
                        required
                        value={formData.lastName}
                        onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                        style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)', color: '#ffffff' }}
                    />
                </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)' }}>Nationality</label>
                <div style={{ position: 'relative' }}>
                    <select 
                        value={formData.nationality}
                        onChange={(e) => setFormData({...formData, nationality: e.target.value})}
                        style={{ 
                            width: '100%', 
                            padding: '0.8rem', 
                            paddingRight: '2.5rem',
                            borderRadius: '8px', 
                            background: 'rgba(255, 255, 255, 0.1)', 
                            border: '1px solid rgba(255, 255, 255, 0.2)', 
                            color: '#ffffff',
                            appearance: 'none',
                            cursor: 'pointer',
                            fontSize: '1rem'
                        }}
                    >
                        {NATIONALITIES.map(nat => (
                            <option key={nat.value} value={nat.value} style={{ background: '#1a1a2e', color: '#ffffff' }}>
                                {nat.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown 
                        size={18} 
                        style={{ 
                            position: 'absolute', 
                            right: '0.8rem', 
                            top: '50%', 
                            transform: 'translateY(-50%)', 
                            pointerEvents: 'none',
                            color: 'rgba(255, 255, 255, 0.6)'
                        }} 
                    />
                </div>
            </div>

            <div style={{ marginBottom: '2rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)' }}>Primary Jurisdiction (Residency)</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <select 
                            value={formData.jurisdiction}
                            onChange={(e) => setFormData({...formData, jurisdiction: e.target.value})}
                            style={{ 
                                width: '100%', 
                                padding: '0.8rem', 
                                paddingRight: '2.5rem',
                                borderRadius: '8px', 
                                background: 'rgba(255, 255, 255, 0.1)', 
                                border: '1px solid rgba(255, 255, 255, 0.2)', 
                                color: '#ffffff',
                                appearance: 'none',
                                cursor: 'pointer',
                                fontSize: '1rem'
                            }}
                        >
                            {COUNTRIES.map(country => (
                                <option key={country.value} value={country.value} style={{ background: '#1a1a2e', color: '#ffffff' }}>
                                    {country.label}
                                </option>
                            ))}
                        </select>
                        <ChevronDown 
                            size={18} 
                            style={{ 
                                position: 'absolute', 
                                right: '0.8rem', 
                                top: '50%', 
                                transform: 'translateY(-50%)', 
                                pointerEvents: 'none',
                                opacity: 0.6
                            }} 
                        />
                    </div>
                    <button
                        type="button"
                        onClick={detectLocation}
                        disabled={isDetectingLocation}
                        style={{
                            padding: '0.8rem',
                            borderRadius: '8px',
                            background: 'rgba(207, 181, 59, 0.1)',
                            border: '1px solid rgba(207, 181, 59, 0.3)',
                            color: '#cfb53b',
                            cursor: isDetectingLocation ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            whiteSpace: 'nowrap',
                            opacity: isDetectingLocation ? 0.6 : 1,
                            transition: 'all 0.2s'
                        }}
                        title="Detect my location"
                    >
                        <MapPin size={16} />
                        {isDetectingLocation ? 'Detecting...' : 'Detect'}
                    </button>
                </div>
            </div>

            {error && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '8px',
                padding: '0.75rem',
                marginBottom: '1rem',
                color: '#ef4444',
                fontSize: '0.9rem'
              }}>
                {error}
              </div>
            )}

            <button 
                type="submit" 
                disabled={isLoading}
                style={{ 
                    width: '100%', padding: '1rem', borderRadius: '12px', 
                    background: '#cfb53b', color: 'black', border: 'none', fontWeight: 'bold', 
                    cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'
                }}
            >
                {isLoading ? 'Saving...' : <><Save size={18} /> Save Profile</>}
            </button>
        </form>
      </div>
    </div>
  );
}

export default ProfileModal;
