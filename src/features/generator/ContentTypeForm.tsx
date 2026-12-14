import React, { useEffect, useState } from 'react';
import { useGeneratorStore } from '../../stores/useGeneratorStore';
import { GeneratorContentType } from '../../types/generator';
import { Globe, Wifi, User, Mail, MessageSquare, Phone, MapPin, Calendar, Coins, Barcode, AlignLeft, Sparkles, Code } from 'lucide-react';
import { PresetSelector } from './components/PresetSelector';

export const ContentTypeForm: React.FC = () => {
  const { contentType, rawContent, setContentType, setRawContent } = useGeneratorStore();
  const [showAdvancedPresets, setShowAdvancedPresets] = useState(false);

  const types: { id: GeneratorContentType; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'URL', label: 'URL Link', icon: Globe },
    { id: 'TEXT', label: 'Plain Text', icon: AlignLeft },
    { id: 'WIFI', label: 'Wi-Fi', icon: Wifi },
    { id: 'VCARD', label: 'vCard Contact', icon: User },
    { id: 'EMAIL', label: 'Email', icon: Mail },
    { id: 'SMS', label: 'SMS', icon: MessageSquare },
    { id: 'PHONE', label: 'Phone', icon: Phone },
    { id: 'GEO', label: 'Geo Location', icon: MapPin },
    { id: 'EVENT', label: 'Calendar Event', icon: Calendar },
    { id: 'CRYPTO', label: 'Crypto Payment', icon: Coins },
    { id: 'BARCODE', label: 'Barcode', icon: Barcode },
  ];

  // Specific state builders for complex types
  const [wifiSsid, setWifiSsid] = React.useState('');
  const [wifiPass, setWifiPass] = React.useState('');
  const [wifiEnc, setWifiEnc] = React.useState('WPA');

  const [vFirstName, setVFirstName] = React.useState('');
  const [vLastName, setVLastName] = React.useState('');
  const [vOrg, setVOrg] = React.useState('');
  const [vPhone, setVPhone] = React.useState('');
  const [vEmail, setVEmail] = React.useState('');

  useEffect(() => {
    if (contentType === 'WIFI') {
      setRawContent(wifiSsid ? `WIFI:S:${wifiSsid};T:${wifiEnc};P:${wifiPass};;` : '');
    } else if (contentType === 'VCARD') {
      const hasContactDetails = vFirstName || vLastName || vOrg || vPhone || vEmail;
      setRawContent(hasContactDetails
        ? `BEGIN:VCARD\nVERSION:3.0\nN:${vLastName};${vFirstName}\nFN:${vFirstName} ${vLastName}\nORG:${vOrg}\nTEL:${vPhone}\nEMAIL:${vEmail}\nEND:VCARD`
        : '');
    }
  }, [contentType, wifiSsid, wifiPass, wifiEnc, vFirstName, vLastName, vOrg, vPhone, vEmail, setRawContent]);

  return (
    <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Jenis Konten QR / Barcode
        </span>
        <button
          type="button"
          onClick={() => setShowAdvancedPresets(!showAdvancedPresets)}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1 transition-all ${
            showAdvancedPresets
              ? 'bg-cyan-500 text-slate-950 shadow-md'
              : 'bg-slate-800 text-cyan-400 hover:bg-slate-700'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          <span>{showAdvancedPresets ? 'Mode Manual' : 'Template Lanjutan'}</span>
        </button>
      </div>

      {showAdvancedPresets ? (
        <div className="pt-2 border-t border-slate-800">
          <PresetSelector />
        </div>
      ) : (
        <>
          {/* Category selector pills */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {types.map((t) => {
              const Icon = t.icon;
              const isActive = contentType === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setContentType(t.id)}
                  className={`px-3 py-1.5 rounded-xl font-medium text-xs flex items-center gap-1.5 shrink-0 transition-all ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Inputs according to content type */}
          {contentType === 'WIFI' && (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="SSID / Network Name"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              />
              <input
                type="password"
                placeholder="Password"
                value={wifiPass}
                onChange={(e) => setWifiPass(e.target.value)}
                autoComplete="new-password"
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              />
              <select
                value={wifiEnc}
                onChange={(e) => setWifiEnc(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </div>
          )}

          {contentType === 'VCARD' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="First Name"
                value={vFirstName}
                onChange={(e) => setVFirstName(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Last Name"
                value={vLastName}
                onChange={(e) => setVLastName(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Organization / Company"
                value={vOrg}
                onChange={(e) => setVOrg(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Phone Number"
                value={vPhone}
                onChange={(e) => setVPhone(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              />
              <input
                type="email"
                placeholder="Email Address"
                value={vEmail}
                onChange={(e) => setVEmail(e.target.value)}
                className="col-span-2 bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              />
            </div>
          )}

          {(contentType === 'URL' || contentType === 'TEXT' || contentType === 'BARCODE' || contentType === 'EMAIL' || contentType === 'SMS' || contentType === 'PHONE' || contentType === 'GEO' || contentType === 'EVENT' || contentType === 'CRYPTO') && (
            <textarea
              rows={3}
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              placeholder={`Masukkan konten ${contentType}...`}
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl p-3 focus:outline-none focus:border-cyan-500 font-mono resize-none"
            />
          )}
        </>
      )}
    </div>
  );
};

