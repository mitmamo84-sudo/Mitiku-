import React, { useState } from 'react';
import { CheckCircle2, Landmark, Lock } from 'lucide-react';
import { apiRequest } from '../utils/api';
import {
  SERVICE_FEES,
  type AppSettings,
  type PaymentServiceKey,
  type UserBalanceStatus,
} from '../types';

interface BalanceGateCardProps {
  settings: AppSettings;
  balanceStatus?: UserBalanceStatus;
  onUnlocked: () => Promise<void>;
}

export const BalanceGateCard: React.FC<BalanceGateCardProps> = ({
  settings,
  balanceStatus,
  onUnlocked,
}) => {
  const [selectedService, setSelectedService] = useState<PaymentServiceKey>('assessment');
  const [channel, setChannel] = useState('TeleBirr');
  const [senderAccount, setSenderAccount] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fee = SERVICE_FEES[selectedService];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiRequest('/api/payments/submit', {
        method: 'POST',
        body: JSON.stringify({
          services: [selectedService],
          amountEtb: fee.amountEtb,
          method: channel,
          accountUsed:
            channel === 'TeleBirr'
              ? settings.paymentConfig.telebirrNumber
              : settings.paymentConfig.bankAccounts[0]?.accountNumber || channel,
          senderAccount: senderAccount.trim(),
          referenceCode: referenceCode.trim(),
          country: 'Ethiopia',
        }),
      });
      await onUnlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaffaltii mirkaneessuun hin milkoofne.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-amber-300 rounded-xl p-6 lg:p-8 max-w-2xl mx-auto my-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <div className="text-xs font-bold text-amber-800 uppercase tracking-wide">
            Balance Barbaachisa ({balanceStatus?.balanceEtb ?? 0} ETB)
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Winner Country Bani — Balance Qabaachuun Dirqama
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Abbaan Appilikeeshinii (<strong>Mitiku Mamo</strong>) qofatu zero balance (0 ETB) dhaan bilisaan hojjeta. Fayyadamtoonni biroon ayyama argachuuf TeleBirr ({settings.paymentConfig.telebirrNumber}) ykn Bank Account irratti galchanii asitti mirkaneessuu ykn Bulchaa irraa balance argachuu qabu.
          </p>
        </div>
      </div>

      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-slate-700">
          <Landmark className="w-4 h-4 text-emerald-700" />
          <span>
            TeleBirr: <strong className="font-mono-nums">{settings.paymentConfig.telebirrNumber}</strong> ({settings.paymentConfig.telebirrName})
          </span>
        </span>
        {settings.paymentConfig.bankAccounts[0] && (
          <span className="font-mono-nums text-slate-600">
            {settings.paymentConfig.bankAccounts[0].bankName}: {settings.paymentConfig.bankAccounts[0].accountNumber}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Tajaajila Filadhu</label>
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value as PaymentServiceKey)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(Object.keys(SERVICE_FEES) as PaymentServiceKey[]).map((k) => (
                <option key={k} value={k}>
                  {SERVICE_FEES[k].labelOm} — {SERVICE_FEES[k].amountEtb} ETB
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Karaa Kaffaltii</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="TeleBirr">TeleBirr</option>
              {settings.paymentConfig.bankAccounts.map((b) => (
                <option key={b.id} value={b.bankName}>
                  {b.bankName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Lakk. Bilbila / Bank Account Kee *
            </label>
            <input
              type="text"
              value={senderAccount}
              onChange={(e) => setSenderAccount(e.target.value)}
              placeholder="09... ykn 1000..."
              className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Transaction Reference / Receipt ID *
            </label>
            <input
              type="text"
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              placeholder="Fkn: TB-994821"
              className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
              required
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {submitting ? 'Mirkaneeffamaa jira...' : `Kaffaltii ${fee.amountEtb} ETB Galchiitii Bani`}
          </span>
        </button>
      </form>
    </div>
  );
};
