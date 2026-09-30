import React, { useState } from 'react';
import { useGeneratorStore } from '../../../stores/useGeneratorStore';
import { AdvancedTemplatesService } from '../../../services/parser/advancedTemplates';
import { User, Wifi, CreditCard, Calendar, MapPin, Sparkles } from 'lucide-react';

type PresetType = 'VCARD' | 'WIFI' | 'SEPA' | 'EVENT' | 'GEO';

export const PresetSelector: React.FC = () => {
  const { setRawContent, setContentType } = useGeneratorStore();
  const [activeTab, setActiveTab] = useState<PresetType>('VCARD');

  // Form states for vCard
  const [vCard, setVCard] = useState({
    firstName: '',
    lastName: '',
    organization: '',
    title: '',
    phoneMobile: '',
    phoneWork: '',
    email: '',
    url: '',
    city: '',
    country: '',
  });

  // Form states for WiFi
  const [wifi, setWifi] = useState({
    ssid: '',
    password: '',
    encryption: 'WPA' as 'WPA' | 'WEP' | 'nopass',
    hidden: false,
  });

  // Form states for SEPA
  const [sepa, setSepa] = useState({
    name: '',
    iban: '',
    bic: '',
    amount: '',
    reference: '',
    remittanceText: '',
  });

  // Form states for Event
  const [eventData, setEventData] = useState({
    title: '',
    location: '',
    description: '',
    startDate: '',
    endDate: '',
  });

  // Form states for Geo
  const [geo, setGeo] = useState({
    latitude: '',
    longitude: '',
    label: '',
  });

  const handleApplyVCard = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = AdvancedTemplatesService.buildVCard(vCard);
    setContentType('VCARD');
    setRawContent(payload);
  };

  const handleApplyWifi = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = AdvancedTemplatesService.buildWifi(wifi);
    setContentType('WIFI');
    setRawContent(payload);
  };

  const handleApplySepa = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = AdvancedTemplatesService.buildSepa({
      ...sepa,
      amount: sepa.amount ? parseFloat(sepa.amount) : undefined,
    });
    setContentType('TEXT');
    setRawContent(payload);
  };

  const handleApplyEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = AdvancedTemplatesService.buildEvent(eventData);
    setContentType('EVENT');
    setRawContent(payload);
  };

  const handleApplyGeo = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = AdvancedTemplatesService.buildGeo({
      latitude: parseFloat(geo.latitude || '0'),
      longitude: parseFloat(geo.longitude || '0'),
      label: geo.label,
    });
    setContentType('GEO');
    setRawContent(payload);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('VCARD')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'VCARD' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <User className="w-3.5 h-3.5" /> vCard Kontak
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('WIFI')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'WIFI' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Wifi className="w-3.5 h-3.5" /> Wi-Fi
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('SEPA')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'SEPA' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" /> Transfer SEPA
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('EVENT')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'EVENT' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" /> Acara iCal
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('GEO')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === 'GEO' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" /> Lokasi Geo
        </button>
      </div>

      {/* vCard Form */}
      {activeTab === 'VCARD' && (
        <form onSubmit={handleApplyVCard} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Nama Depan *"
              value={vCard.firstName}
              onChange={(e) => setVCard({ ...vCard, firstName: e.target.value })}
              required
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            <input
              type="text"
              placeholder="Nama Belakang"
              value={vCard.lastName}
              onChange={(e) => setVCard({ ...vCard, lastName: e.target.value })}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Organisasi / Perusahaan"
              value={vCard.organization}
              onChange={(e) => setVCard({ ...vCard, organization: e.target.value })}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            <input
              type="text"
              placeholder="Jabatan Pekerjaan"
              value={vCard.title}
              onChange={(e) => setVCard({ ...vCard, title: e.target.value })}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="tel"
              placeholder="Telepon Seluler"
              value={vCard.phoneMobile}
              onChange={(e) => setVCard({ ...vCard, phoneMobile: e.target.value })}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            <input
              type="email"
              placeholder="Email"
              value={vCard.email}
              onChange={(e) => setVCard({ ...vCard, email: e.target.value })}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Terapkan Preset vCard
          </button>
        </form>
      )}

      {/* WiFi Form */}
      {activeTab === 'WIFI' && (
        <form onSubmit={handleApplyWifi} className="space-y-3">
          <input
            type="text"
            placeholder="Nama SSID Wi-Fi *"
            value={wifi.ssid}
            onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
          <input
            type="text"
            placeholder="Kata Sandi / Password"
            value={wifi.password}
            onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={wifi.encryption}
              onChange={(e) => setWifi({ ...wifi, encryption: e.target.value as 'WPA' | 'WEP' | 'nopass' })}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="WPA">WPA/WPA2/WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">Tanpa Password (Open)</option>
            </select>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={wifi.hidden}
                onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })}
                className="accent-cyan-500 rounded"
              />
              <span>Jaringan Tersembunyi (Hidden)</span>
            </label>
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Terapkan Preset Wi-Fi
          </button>
        </form>
      )}

      {/* SEPA Form */}
      {activeTab === 'SEPA' && (
        <form onSubmit={handleApplySepa} className="space-y-3">
          <input
            type="text"
            placeholder="Nama Penerima (Beneficiary Name) *"
            value={sepa.name}
            onChange={(e) => setSepa({ ...sepa, name: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="IBAN *"
              value={sepa.iban}
              onChange={(e) => setSepa({ ...sepa, iban: e.target.value })}
              required
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Jumlah Euro (EUR)"
              value={sepa.amount}
              onChange={(e) => setSepa({ ...sepa, amount: e.target.value })}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Terapkan Preset Transfer SEPA
          </button>
        </form>
      )}

      {/* Event Form */}
      {activeTab === 'EVENT' && (
        <form onSubmit={handleApplyEvent} className="space-y-3">
          <input
            type="text"
            placeholder="Judul Acara *"
            value={eventData.title}
            onChange={(e) => setEventData({ ...eventData, title: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
          <input
            type="text"
            placeholder="Lokasi Acara"
            value={eventData.location}
            onChange={(e) => setEventData({ ...eventData, location: e.target.value })}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Terapkan Preset Acara iCal
          </button>
        </form>
      )}

      {/* Geo Form */}
      {activeTab === 'GEO' && (
        <form onSubmit={handleApplyGeo} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="any"
              placeholder="Latitude (-90 s/d 90) *"
              value={geo.latitude}
              onChange={(e) => setGeo({ ...geo, latitude: e.target.value })}
              required
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            <input
              type="number"
              step="any"
              placeholder="Longitude (-180 s/d 180) *"
              value={geo.longitude}
              onChange={(e) => setGeo({ ...geo, longitude: e.target.value })}
              required
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <input
            type="text"
            placeholder="Label / Nama Tempat (Opsional)"
            value={geo.label}
            onChange={(e) => setGeo({ ...geo, label: e.target.value })}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Terapkan Preset Lokasi Geo
          </button>
        </form>
      )}
    </div>
  );
};
